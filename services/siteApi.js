import { baseUrl } from '../config/env.js';

const api = (path) => `${baseUrl()}/api/v1/${path}`;

async function getJson(request, path, params) {
  const response = await request.get(api(path), { params });
  if (!response.ok()) throw new Error(`GET ${path} failed: HTTP ${response.status()}`);
  return response.json();
}

/** The site settings the pages show: site name, headings, contact details and so on. */
export function siteSettings(request) {
  return getJson(request, 'core/settings/');
}

/** The first page of published destinations. */
export async function destinations(request) {
  return (await getJson(request, 'destinations/')).results;
}

/** Every featured destination, in the site's order. */
export async function featuredDestinations(request) {
  return (await getJson(request, 'destinations/', { featured: 'true', page_size: 500 })).results;
}

/** The "Why Travel With Us?" items, in the site's order. */
export async function homeFeatures(request) {
  const items = await getJson(request, 'core/home-features/');
  return items.toSorted((a, b) => a.order - b.order);
}

/** Every published blog post, newest first. */
export async function posts(request) {
  const { results } = await getJson(request, 'blog/posts/', { page_size: 100 });
  return results.toSorted((a, b) => new Date(b.published_at) - new Date(a.published_at));
}

/** Every published destination as the list shows them, newest first unless params say otherwise. */
export async function allDestinations(request, params = {}) {
  return (await getJson(request, 'destinations/', { page_size: 500, ...params })).results;
}

/** Every published destination with its full details (description, creation time), newest first. */
export async function destinationDetails(request) {
  const list = await allDestinations(request);
  // One at a time: the local server fails when asked for all of them at once.
  const details = [];
  for (const d of list) details.push(await getJson(request, `destinations/${d.slug}/`));
  return details;
}

/** The destination categories, in the site's order. */
export function destinationCategories(request) {
  return getJson(request, 'core/categories/');
}

/** The countries that have a destination, A to Z. */
export function destinationCountries(request) {
  return getJson(request, 'core/countries/');
}

/** One destination with its full details: gallery, plans and itineraries. */
export function destination(request, slug) {
  return getJson(request, `destinations/${slug}/`);
}

/**
 * The first published destination, newest first, whose full details pass the check.
 * Fails with the reason when none does, since the case then cannot run on this site.
 */
export async function destinationWhere(request, reason, check = () => true) {
  for (const { slug } of await allDestinations(request)) {
    const details = await destination(request, slug);
    if (check(details)) return details;
  }
  throw new Error(`No destination ${reason}`);
}

/** The destinations the page suggests under "You might also like". */
export function relatedDestinations(request, slug) {
  return getJson(request, `destinations/${slug}/related/`);
}

/** A plan's upcoming departures, with the places left on each. */
export function departures(request, slug, planId) {
  return getJson(request, `destinations/${slug}/plans/${planId}/departures/`);
}

/**
 * Plans the server will take a booking for now: active, with a departure at least the site's
 * minimum days away and at least `places` places left. Each comes with its destination and the
 * departure with the most places (earliest on a tie), most places first.
 */
export async function bookablePlans(request, places = 1) {
  const { min_booking_days: minDays } = await siteSettings(request);
  const earliest = new Date();
  earliest.setDate(earliest.getDate() + minDays);
  const earliestIso = earliest.toLocaleDateString('en-CA');
  const found = [];
  for (const { slug } of await allDestinations(request)) {
    const details = await destination(request, slug);
    for (const plan of details.tour_plans) {
      const open = (await departures(request, slug, plan.id))
        .filter((d) => d.date >= earliestIso && d.available_slots >= places)
        .toSorted((a, b) => b.available_slots - a.available_slots || a.date.localeCompare(b.date));
      if (open.length) found.push({ destination: details, plan, departure: open[0] });
    }
  }
  return found.toSorted((a, b) => b.departure.available_slots - a.departure.available_slots);
}

/** The plan and departure with the most places the server will take a booking for. */
export async function bookable(request, places = 1) {
  const [best] = await bookablePlans(request, places);
  if (!best) throw new Error(`No departure can be booked for ${places} guests`);
  return best;
}
