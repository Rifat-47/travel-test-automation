import { test, expect } from '../../../fixtures/test.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { changeReply, RELATED, replyWith, SETTINGS } from '../../../services/fakeReplies.js';
import {
  allDestinations,
  destinationWhere,
  relatedDestinations,
  siteSettings,
} from '../../../services/siteApi.js';

/** A destination that shares its category or country with another one. */
async function relatedDestination(request) {
  const all = await allDestinations(request);
  return destinationWhere(request, 'that shares its category or country', (d) =>
    all.some(
      (x) =>
        x.slug !== d.slug &&
        ((d.category && x.category?.slug === d.category.slug) || x.country === d.country),
    ),
  );
}

const hrefs = (cards) => cards.evaluateAll((links) => links.map((a) => a.getAttribute('href')));

test('TRV-7-DET62 Related destinations show at the bottom', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const destination = await relatedDestination(request);
  const related = await relatedDestinations(request, destination.slug);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.relatedHeading).toBeVisible();
  await expect(details.relatedGridCards).toHaveCount(related.length);
  expect(related.length).toBeGreaterThan(0);
  expect(related.length).toBeLessThanOrEqual(settings.related_destinations_count);
});

test('TRV-7-DET63 Same category first, then same country', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const all = await allDestinations(request);
  const destination = await relatedDestination(request);
  const others = all.filter((d) => d.slug !== destination.slug);
  const rating = (d) => d.average_rating ?? 0;
  const sameCategory = others.filter(
    (d) => destination.category && d.category?.slug === destination.category.slug,
  );
  const sameCountry = others.filter(
    (d) => !sameCategory.includes(d) && d.country === destination.country,
  );
  const count = settings.related_destinations_count;
  const fromCategory = Math.min(count, sameCategory.length);
  const fromCountry = Math.min(count - fromCategory, sameCountry.length);

  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.relatedGridCards).toHaveCount(fromCategory + fromCountry);
  const shown = (await hrefs(details.relatedGridCards)).map((h) =>
    others.find((d) => `/destinations/${d.slug}` === h),
  );
  expect(shown).not.toContain(undefined);
  const [categoryPart, countryPart] = [shown.slice(0, fromCategory), shown.slice(fromCategory)];
  categoryPart.forEach((d) => expect(sameCategory).toContain(d));
  countryPart.forEach((d) => expect(sameCountry).toContain(d));
  // Highest rated first, within each part; the best of each part are the ones shown.
  for (const [part, pool] of [
    [categoryPart, sameCategory],
    [countryPart, sameCountry],
  ]) {
    expect(part.map(rating)).toEqual(part.map(rating).toSorted((a, b) => b - a));
    const left = pool.filter((d) => !part.includes(d)).map(rating);
    expect(Math.min(Infinity, ...part.map(rating))).toBeGreaterThanOrEqual(Math.max(0, ...left));
  }
});

test('TRV-7-DET64 A related card opens its destination', async ({ page, request }) => {
  const destination = await relatedDestination(request);
  const [first] = await relatedDestinations(request, destination.slug);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.relatedGridCards.first().click();
  await expect(page).toHaveURL(`/destinations/${first.slug}`);
  await expect(details.heading).toHaveText(first.name);
  const theirRelated = await relatedDestinations(request, first.slug);
  await expect
    .poll(() => hrefs(details.relatedGridCards))
    .toEqual(theirRelated.map((d) => `/destinations/${d.slug}`));
});

test('TRV-7-DET65 Nothing related hides the section', async ({ page, request }) => {
  const destination = await relatedDestination(request);
  await replyWith(page, RELATED(destination.slug), []);
  const asked = page.waitForRequest((r) => r.url().includes(`/${destination.slug}/related/`));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await asked;
  await expect(details.description).toBeVisible();
  await expect(details.relatedHeading).toHaveCount(0);
});

test('TRV-7-DET66 The section can be turned off', async ({ page, request }) => {
  const destination = await relatedDestination(request);
  await changeReply(page, SETTINGS, (settings) => ({ ...settings, related_destinations_count: 0 }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.description).toBeVisible();
  await expect(details.relatedHeading).toHaveCount(0);
});
