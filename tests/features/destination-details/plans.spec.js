import { test, expect } from '../../../fixtures/test.js';
import {
  CHOSEN,
  DestinationDetailsPage,
  heightOf,
} from '../../../pages/destinations/destination-details.page.js';
import { changeReply, DESTINATION } from '../../../services/fakeReplies.js';
import { destinationWhere, siteSettings } from '../../../services/siteApi.js';

const MEALS = ['breakfast', 'lunch', 'dinner'];
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** A destination with two or more plans, each with an itinerary. */
const twoPlans = (request) =>
  destinationWhere(
    request,
    'with two plans that have itineraries',
    (d) => d.tour_plans.filter((p) => p.itinerary.length >= 2).length >= 2,
  );

/** Opens a destination whose first plan is changed by change(plan); returns the page and plan. */
async function openWithFirstPlan(page, request, change) {
  const destination = await twoPlans(request);
  const plan = { ...destination.tour_plans[0], ...change(destination.tour_plans[0]) };
  await changeReply(page, DESTINATION(destination.slug), (d) => ({
    ...d,
    tour_plans: [plan, ...d.tour_plans.slice(1)],
  }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  return { details, destination, plan };
}

async function openPlans(page, request) {
  const destination = await twoPlans(request);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  return { details, destination };
}

/** Waits until a day's details have finished folding open, or shut. */
const expectOpen = (details, day) =>
  expect.poll(() => heightOf(details.dayBody(day))).toBeGreaterThan(0);
const expectFolded = (details, day) => expect.poll(() => heightOf(details.dayBody(day))).toBe(0);

test('TRV-7-DET32 Each active plan has a tab, shortest first', async ({ page, request }) => {
  const { details, destination } = await openPlans(page, request);
  const expected = destination.tour_plans
    .filter((p) => p.is_active)
    .toSorted((a, b) => a.duration_days - b.duration_days)
    .map((p) => p.name);
  await expect(details.plansHeading).toBeVisible();
  await expect(details.planTabs).toHaveText(expected);
  await expect(details.planTabs.first()).toHaveClass(CHOSEN.tab);
});

test("TRV-7-DET33 The chosen plan's details show", async ({ page, request }) => {
  const settings = await siteSettings(request);
  const { details, destination } = await openPlans(page, request);
  const [plan] = destination.tour_plans;
  await expect(
    details.plans.getByText(plural(plan.duration_days, 'day'), { exact: true }).first(),
  ).toBeVisible();
  await expect(
    details.plans.getByText(`Max ${plural(plan.capacity, 'guest')}`, { exact: true }),
  ).toBeVisible();
  await expect(
    details.plans.getByText(`${settings.currency_symbol}${plan.price} / guest`, { exact: true }),
  ).toBeVisible();
});

test('TRV-7-DET34 Another tab shows its plan', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const { details, destination } = await openPlans(page, request);
  const second = destination.tour_plans[1];
  await details.planTab(second.name).click();
  await expect(details.planTab(second.name)).toHaveClass(CHOSEN.tab);
  await expect(details.planTabs.first()).not.toHaveClass(CHOSEN.tab);
  await expect(
    details.plans.getByText(`Max ${plural(second.capacity, 'guest')}`, { exact: true }),
  ).toBeVisible();
  await expect(
    details.plans.getByText(`${settings.currency_symbol}${second.price} / guest`, { exact: true }),
  ).toBeVisible();
  await expect(details.days).toHaveCount(second.itinerary.length);
  await expect(details.days.first()).toContainText(second.itinerary[0].title);
});

test('TRV-7-DET35 One day and one guest are written in the singular', async ({ page, request }) => {
  const { details } = await openWithFirstPlan(page, request, (plan) => ({
    duration_days: 1,
    capacity: 1,
    itinerary: plan.itinerary.slice(0, 1),
  }));
  await expect(details.plans.getByText('1 day', { exact: true }).first()).toBeVisible();
  await expect(details.plans.getByText('Max 1 guest', { exact: true })).toBeVisible();
});

// Bug 2 in the test case file. The reply is the one the site sends for a destination
// with a plan turned off: the plan is still in it, marked inactive.
test('TRV-7-DET36 A plan turned off is not shown', async ({ page, request }) => {
  const { details, plan } = await openWithFirstPlan(page, request, () => ({ is_active: false }));
  await expect(details.planTabs.first()).toBeVisible();
  await expect(details.planTab(plan.name)).toHaveCount(0);
});

test('TRV-7-DET37 A plan without an itinerary says so', async ({ page, request }) => {
  const { details } = await openWithFirstPlan(page, request, () => ({ itinerary: [] }));
  await expect(details.noItinerary).toBeVisible();
  await expect(details.days).toHaveCount(0);
});

test('TRV-7-DET38 No plans section without plans', async ({ page, request }) => {
  const destination = await destinationWhere(request, 'at all');
  await changeReply(page, DESTINATION(destination.slug), (d) => ({
    ...d,
    tour_plans: [],
    starting_price: null,
  }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.description).toBeVisible();
  await expect(details.plansHeading).toHaveCount(0);
  await expect(details.planTabs).toHaveCount(0);
});

test('TRV-7-DET39 The itinerary lists every day, folded', async ({ page, request }) => {
  const { details, destination } = await openPlans(page, request);
  const { itinerary } = destination.tour_plans[0];
  await expect(details.itineraryHeading).toHaveText(`Itinerary${plural(itinerary.length, 'day')}`, {
    useInnerText: false,
  });
  await expect(details.days).toHaveCount(itinerary.length);
  for (const [i, day] of itinerary.entries()) {
    const row = details.days.nth(i);
    await expect(row).toContainText(`Day${day.day_number}`, { useInnerText: false });
    await expect(row).toContainText(day.title);
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await expectFolded(details, row);
  }
});

test('TRV-7-DET40 The number of meals shows on a folded day', async ({ page, request }) => {
  const meals = (breakfast, lunch, dinner) => ({ breakfast, lunch, dinner });
  const { details } = await openWithFirstPlan(page, request, (plan) => ({
    itinerary: plan.itinerary.slice(0, 3).map((day, i) => ({
      ...day,
      ...[meals(true, false, true), meals(false, true, false), meals(false, false, false)][i],
    })),
  }));
  await expect(details.days.nth(0)).toContainText('2 meals included');
  await expect(details.days.nth(1)).toContainText('1 meal included');
  await expect(details.days.nth(2)).not.toContainText('included');
});

test('TRV-7-DET41 Opening a day shows its details', async ({ page, request }) => {
  const destination = await destinationWhere(request, 'with a day that has accommodation', (d) =>
    d.tour_plans[0]?.itinerary.some((day) => day.accommodation),
  );
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  const index = destination.tour_plans[0].itinerary.findIndex((day) => day.accommodation);
  const day = destination.tour_plans[0].itinerary[index];
  const row = details.days.nth(index);
  await row.click();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  await expectOpen(details, row);
  const body = details.dayBody(row);
  await expect(body.locator('p').first()).toHaveText(day.description);
  const struckThrough = [];
  for (const meal of MEALS) {
    const label = meal[0].toUpperCase() + meal.slice(1);
    // The meal's badge: an emoji and its name.
    const badge = body.locator('span').filter({ hasText: label }).last();
    await expect(badge).toBeVisible();
    struckThrough.push(/line-through/.test(await badge.getAttribute('class')));
  }
  // Meals not included are struck through.
  expect(struckThrough).toEqual(MEALS.map((meal) => !day[meal]));
  await expect(body.getByText('Accommodation', { exact: true })).toBeVisible();
  await expect(body.getByText(day.accommodation, { exact: true })).toBeVisible();
});

test('TRV-7-DET42 Only one day is open at a time', async ({ page, request }) => {
  const { details } = await openPlans(page, request);
  const [first, second] = [details.days.nth(0), details.days.nth(1)];
  await first.click();
  await expectOpen(details, first);
  await second.click();
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expectOpen(details, second);
  await expectFolded(details, first);
});

test('TRV-7-DET43 A day folds again', async ({ page, request }) => {
  const { details } = await openPlans(page, request);
  const day = details.days.first();
  await day.click();
  await expectOpen(details, day);
  await day.click();
  await expect(day).toHaveAttribute('aria-expanded', 'false');
  await expectFolded(details, day);
});

// Bug 5 in the test case file.
test("TRV-7-DET44 A long day's description shows in full", async ({ page, request }) => {
  const long = Array.from(
    { length: 40 },
    (_, i) => `Line ${i + 1} of a long day of sightseeing.`,
  ).join('\n');
  const { details } = await openWithFirstPlan(page, request, (plan) => ({
    itinerary: plan.itinerary.map((day, i) =>
      i === 0 ? { ...day, description: long, accommodation: 'A long-named mountain lodge' } : day,
    ),
  }));
  const day = details.days.first();
  await day.click();
  const body = details.dayBody(day);
  await expectOpen(details, day);
  // Once open, everything inside fits: nothing is hidden below the bottom edge.
  await expect
    .poll(() => body.evaluate((e) => e.scrollHeight - e.clientHeight))
    .toBeLessThanOrEqual(0);
  await expect(body.getByText('A long-named mountain lodge')).toBeVisible();
});

test('TRV-7-DET45 Days can be opened by keyboard and announced', async ({ page, request }) => {
  const { details } = await openPlans(page, request);
  const day = details.days.first();
  await day.focus();
  await page.keyboard.press('Enter');
  await expect(day).toHaveAttribute('aria-expanded', 'true');
  await expectOpen(details, day);
  await page.keyboard.press('Enter');
  await expect(day).toHaveAttribute('aria-expanded', 'false');
});

// Bug 6 in the test case file.
test("TRV-7-DET46 Another plan's itinerary starts folded", async ({ page, request }) => {
  const { details, destination } = await openPlans(page, request);
  await details.days.first().click();
  await expect(details.days.first()).toHaveAttribute('aria-expanded', 'true');
  await details.planTab(destination.tour_plans[1].name).click();
  await expect(details.days).toHaveCount(destination.tour_plans[1].itinerary.length);
  for (const day of await details.days.all()) {
    await expect(day).toHaveAttribute('aria-expanded', 'false');
  }
});
