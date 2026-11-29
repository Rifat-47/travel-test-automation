import { customerTest, test, expect } from '../../../fixtures/test.js';
import { newCustomer } from '../../../data/customers.js';
import {
  dayOf,
  daysFromToday,
  departure,
  isoDate,
  laterMonth,
  returnDate,
  shownDate,
  shownMonth,
} from '../../../data/departures.js';
import { LoginPage } from '../../../pages/auth/login.page.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { registerByApi } from '../../../services/authApi.js';
import {
  changeReply,
  DEPARTURES,
  DESTINATION,
  failReply,
  replyWith,
} from '../../../services/fakeReplies.js';
import {
  allDestinations,
  departures,
  destination as destinationDetails,
  destinationWhere,
  siteSettings,
} from '../../../services/siteApi.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** A destination with two or more plans. */
const twoPlans = (request) =>
  destinationWhere(request, 'with two plans', (d) => d.tour_plans.length >= 2);

/** The first plan on the site that has upcoming departures with places; with its destination. */
async function planWithDepartures(request) {
  for (const { slug } of await allDestinations(request)) {
    const destination = await destinationDetails(request, slug);
    for (const plan of destination.tour_plans) {
      const open = (await departures(request, slug, plan.id)).filter((d) => d.available_slots > 0);
      if (open.length) return { destination, plan, open };
    }
  }
  throw new Error('No plan has upcoming departures with places left');
}

/** Opens a destination, with these departures for its first plan; returns the page and the plan. */
async function openWithDepartures(page, destination, list) {
  const [plan] = destination.tour_plans;
  await replyWith(page, DEPARTURES(destination.slug, plan.id), list(plan));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.departuresLoaded();
  return { details, plan };
}

/** The numbers of the calendar's days that can be picked in the shown month. */
const pickableDays = (details) =>
  details.calendarDays.evaluateAll((days) =>
    days.filter((d) => !d.disabled).map((d) => d.textContent),
  );

// ── Part G — guests ────────────────────────────────────────────────────────

test('TRV-7-DET47 Guests are asked to sign in', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const destination = await destinationWhere(request, 'with a plan', (d) => d.starting_price);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.guestPrice).toHaveText(
    `From ${settings.currency_symbol}${destination.starting_price} /guest`,
  );
  await expect(details.signInPrompt).toBeVisible();
  await expect(details.loginToBook).toBeVisible();
  await expect(details.register).toBeVisible();
  await expect(details.calendar).toHaveCount(0);
  await expect(details.panel).toHaveCount(0);
});

// Bug 4 in the test case file.
test('TRV-7-DET48 Login to Book returns to the destination', async ({ page, request }) => {
  const customer = newCustomer();
  await registerByApi(request, customer);
  const destination = await destinationWhere(request, 'with a plan', (d) => d.tour_plans.length);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.loginToBook.click();
  await expect(page).toHaveURL('/login');
  await new LoginPage(page).signIn(customer);
  await expect(page).toHaveURL(`/destinations/${destination.slug}`);
  await expect(details.pickDeparture).toBeVisible();
});

test('TRV-7-DET49 Register opens registration', async ({ page, request }) => {
  const destination = await destinationWhere(request, 'at all');
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.register.click();
  await expect(page).toHaveURL('/register');
});

// ── Part H — departures, signed in ─────────────────────────────────────────

customerTest('TRV-7-DET50 The panel shows the chosen plan', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const destination = await twoPlans(request);
  const { details, plan } = await openWithDepartures(page, destination, (p) => [
    departure(daysFromToday(10), p.duration_days),
  ]);
  await expect(details.panelPlan).toContainText(plan.name);
  await expect(details.panelPlan).toContainText(
    `${plural(plan.duration_days, 'day')}·${settings.currency_symbol}${plan.price} /guest`,
    { useInnerText: false },
  );
  await expect(details.pickDeparture).toBeVisible();
  await expect(details.selectDate).toBeVisible();
});

customerTest('TRV-7-DET51 The calendar opens on the first departure', async ({ page, request }) => {
  const destination = await twoPlans(request);
  const first = laterMonth(2, 15);
  const { details } = await openWithDepartures(page, destination, (p) => [
    departure(first, p.duration_days),
    departure(laterMonth(3, 10), p.duration_days),
  ]);
  await expect(details.calendarMonth).toHaveText(shownMonth(isoDate(first)));
  await expect(details.calendarDay(15)).toBeEnabled();
});

customerTest('TRV-7-DET52 Only departures with places can be picked', async ({ page, request }) => {
  const { destination, plan, open } = await planWithDepartures(request);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.planTab(plan.name).click();
  await details.departuresLoaded();
  const month = open[0].date.slice(0, 7);
  await expect(details.calendarMonth).toHaveText(shownMonth(open[0].date));
  const expected = open.filter((d) => d.date.startsWith(month)).map((d) => dayOf(d.date));
  await expect.poll(() => pickableDays(details)).toEqual(expected);

  const shown = await details.calendarDays.evaluateAll((days) => days.map((d) => d.textContent));
  const other = shown.find((n) => !expected.includes(n));
  expect(other, 'a date in the month with no departure').toBeDefined();
  // A disabled date cannot be clicked normally, so the click is sent to it directly.
  await details.calendarDay(other).dispatchEvent('click');
  await expect(details.departureDate).toHaveCount(0);
});

customerTest('TRV-7-DET53 Past dates cannot be picked', async ({ page, request }) => {
  const destination = await twoPlans(request);
  const yesterday = daysFromToday(-1);
  const { details } = await openWithDepartures(page, destination, (p) => [
    departure(yesterday, p.duration_days),
    departure(daysFromToday(1), p.duration_days),
  ]);
  // The calendar opens on the month of the earliest date it was sent: yesterday's.
  await expect(details.calendarMonth).toHaveText(shownMonth(isoDate(yesterday)));
  await expect(details.calendarDay(yesterday.getDate())).toBeDisabled();
  await expect(details.previousMonth).toBeDisabled();
});

customerTest('TRV-7-DET54 Picking a date shows the trip', async ({ page, request }) => {
  const { destination, plan, open } = await planWithDepartures(request);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.planTab(plan.name).click();
  await details.departuresLoaded();
  const [chosen] = open;
  await details.calendarDay(dayOf(chosen.date)).click();
  await expect(details.departureDate).toHaveText(shownDate(chosen.date));
  await expect(details.returnDate).toHaveText(
    shownDate(returnDate(chosen.date, plan.duration_days)),
  );
  await expect(details.slotsLeft).toHaveText(`${plural(chosen.available_slots, 'slot')} available`);
});

customerTest('TRV-7-DET55 One place left is written in the singular', async ({ page, request }) => {
  const destination = await twoPlans(request);
  const date = daysFromToday(3);
  const { details } = await openWithDepartures(page, destination, (p) => [
    departure(date, p.duration_days, 1),
  ]);
  await details.showMonth(shownMonth(isoDate(date)));
  await details.calendarDay(date.getDate()).click();
  await expect(details.slotsLeft).toHaveText('1 slot available');
});

customerTest('TRV-7-DET56 A full departure is not offered', async ({ page, request }) => {
  const destination = await twoPlans(request);
  const open = daysFromToday(3);
  const full = laterMonth(1, 20);
  const { details } = await openWithDepartures(page, destination, (p) => [
    departure(open, p.duration_days),
    departure(full, p.duration_days, 0),
  ]);
  await details.showMonth(shownMonth(isoDate(full)));
  await expect(details.calendarDay(20)).toBeDisabled();
  await details.calendarDay(20).dispatchEvent('click');
  await expect(details.departureDate).toHaveCount(0);
});

customerTest('TRV-7-DET57 Clear removes the picked date', async ({ page, request }) => {
  const destination = await twoPlans(request);
  const date = daysFromToday(3);
  const { details } = await openWithDepartures(page, destination, (p) => [
    departure(date, p.duration_days),
  ]);
  await details.showMonth(shownMonth(isoDate(date)));
  await details.calendarDay(date.getDate()).click();
  await expect(details.departureDate).toBeVisible();
  await details.clearDeparture.click();
  await expect(details.departureDate).toHaveCount(0);
  await expect(details.returnDate).toHaveCount(0);
  await expect(details.selectDate).toBeVisible();
});

customerTest('TRV-7-DET58 Another plan has its own departures', async ({ page, request }) => {
  const destination = await twoPlans(request);
  const [first, second] = destination.tour_plans;
  const firstDate = laterMonth(1, 10);
  const secondDate = laterMonth(2, 20);
  await replyWith(page, DEPARTURES(destination.slug, first.id), [
    departure(firstDate, first.duration_days),
  ]);
  await replyWith(page, DEPARTURES(destination.slug, second.id), [
    departure(secondDate, second.duration_days),
  ]);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.departuresLoaded();
  await details.calendarDay(10).click();
  await expect(details.departureDate).toHaveText(shownDate(isoDate(firstDate)));

  await details.planTab(second.name).click();
  await expect(details.panelPlan).toContainText(second.name);
  await expect(details.departureDate).toHaveCount(0);
  await expect(details.calendarMonth).toHaveText(shownMonth(isoDate(secondDate)));
  await expect.poll(() => pickableDays(details)).toEqual(['20']);
});

customerTest('TRV-7-DET59 A plan without departures says so', async ({ page, request }) => {
  const destination = await twoPlans(request);
  const { details } = await openWithDepartures(page, destination, () => []);
  await expect(details.noDepartures).toBeVisible();
  await expect(details.calendar).toHaveCount(0);
});

customerTest('TRV-7-DET60 A destination without plans says so', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const destination = await destinationWhere(request, 'at all');
  await changeReply(page, DESTINATION(destination.slug), (d) => ({
    ...d,
    tour_plans: [],
    starting_price: null,
  }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.noTours).toBeVisible();
  await expect(details.panel).toContainText('Please check back soon');
  await expect(details.contactUs).toHaveAttribute('href', `mailto:${settings.contact_email}`);
  await expect(details.bookNow).toBeDisabled();
});

// Bug 3 in the test case file.
customerTest('TRV-7-DET61 A failure to load departures is reported', async ({ page, request }) => {
  customerTest.slow();
  const destination = await twoPlans(request);
  await failReply(page, DEPARTURES(destination.slug, destination.tour_plans[0].id));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  const failure = details.panel.getByText(/could not be loaded|failed to load/i);
  // The site tries again three times before giving up.
  await expect(failure.or(details.noDepartures)).toBeVisible({ timeout: 25_000 });
  await expect(details.noDepartures).toBeHidden();
  await expect(failure).toBeVisible();
});
