import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { testConfig } from '../../../config/test.config.js';
import { percentOf } from '../../../data/prices.js';
import { PAYMENT_CANCEL, failPost } from '../../../services/fakeReplies.js';
import { waitForEmails } from '../../../services/mailbox.js';
import { payment } from '../../../services/paymentsApi.js';
import { departures as departuresOf } from '../../../services/siteApi.js';
import { daysAway, refundPercent, startMyBookings } from './start.js';

// Cancelling a paid booking asks Stripe for the refund, which can take a while.
const REFUNDING = { timeout: 30_000 };
test.describe.configure({ timeout: 90_000 });

/** The policy lines the cancel window shows for the site's refund rules. */
const policyLines = (rules, applying) =>
  rules.map(
    (r) =>
      `${r.days}+ days before departure → ${r.percent}% refunded${r.percent === applying ? ' ← applies to you' : ''}`,
  );

// ── Part C — Cancelling a paid booking ──────────────────────────────────────

test('TRV-11-MBK14 The cancel window explains the refund', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made, settings, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 20 }],
  );
  const [{ booking, destination }] = made;
  const rules = settings.refund_tiers;
  const percent = refundPercent(rules, 20);
  await myBookings.card().cancel.click();
  const window = myBookings.cancelWindow;
  await expect(window.subtitle).toHaveText(destination.name);
  await expect(window.outcome).toHaveText('Partial refund will be issued');
  // The number of days is checked in TRV-11-MBK19.
  await expect(window.outcomeText).toHaveText(
    new RegExp(
      `^Your departure is \\d+ days away — ${percent}% of your booking total will be refunded\\.$`,
    ),
  );
  await expect(window.total).toHaveText(`${symbol}${booking.total_price}`);
  await expect(window.refundLabel).toHaveText(`Refund (${percent}%)`);
  await expect(window.refund).toHaveText(`${symbol}${percentOf(booking.total_price, percent)}`);
  await expect(window.forfeited).toHaveText(
    `${symbol}${(Number(booking.total_price) - Number(percentOf(booking.total_price, percent))).toFixed(2)}`,
  );
  await expect(window.policyLines).toHaveText(policyLines(rules, percent));
  await expect(window.confirm).toHaveText('Confirm Cancellation');
  await expect(window.keep).toBeVisible();
});

test('TRV-11-MBK15 Keep Booking leaves the booking as it was', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
  );
  const card = myBookings.card();
  await card.cancel.click();
  const window = myBookings.cancelWindow;
  await expect(window.confirm).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(window.confirm).toBeVisible();
  await window.keep.click();
  await expect(window.root).toHaveCount(0);
  await expect(card.status).toHaveText('Confirmed');
});

test('TRV-11-MBK16 Cancelling early refunds it all', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  test.setTimeout(testConfig.timeouts.emailTest);
  const since = new Date();
  const { myBookings, customer, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, guests: 2, daysAway: 20 }],
  );
  const [{ booking, paymentId, destination, plan, departure }] = made;
  const card = myBookings.card();
  await card.cancel.click();
  // The cancellation is held back for a moment, so the button can be seen while it works.
  await page.route(PAYMENT_CANCEL(booking.id), async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return route.continue();
  });
  const window = myBookings.cancelWindow;
  await window.confirm.click();
  await expect(window.confirm).toHaveText('Cancelling…');
  await expect(window.confirm).toBeDisabled();

  const message = `Booking cancelled. 100% refund (${booking.total_price}) will be processed.`;
  await expect(myBookings.notice(message)).toBeVisible(REFUNDING);
  await expect(card.doneBanner).toHaveText(message);
  await expect(card.status).toHaveText('Cancelled');

  const paid = await payment(request, customer.access, paymentId);
  expect(paid.status).toBe('refunded');
  expect(paid.refunds).toMatchObject([
    { amount: booking.total_price, refund_percent: 100, status: 'completed' },
  ]);
  const after = (await departuresOf(request, destination.slug, plan.id)).find(
    (d) => d.id === departure.id,
  );
  expect(after.available_slots).toBe(departure.available_slots);

  // The confirmation of the payment, then the cancellation and the refund.
  const subjects = (await waitForEmails(customer.email, { since, count: 3 })).map((e) => e.subject);
  expect(subjects).toEqual(
    expect.arrayContaining([
      expect.stringContaining(`Booking Confirmed — ${destination.name}`),
      expect.stringContaining(`Booking Cancelled — ${destination.name}`),
      expect.stringContaining('Refund Initiated'),
    ]),
  );
});

// Bug 2 in the test case file: the message shows the refund to a tenth of a cent.
test('TRV-11-MBK17 Cancelling later refunds part', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, customer, made, settings, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 12 }],
  );
  const [{ booking, paymentId }] = made;
  const percent = refundPercent(settings.refund_tiers, 12);
  const refund = percentOf(booking.total_price, percent);
  await myBookings.card().cancel.click();
  const window = myBookings.cancelWindow;
  await expect(window.outcomeText).toContainText(`${percent}%`);
  await expect(window.refundLabel).toHaveText(`Refund (${percent}%)`);
  await expect(window.refund).toHaveText(`${symbol}${refund}`);
  await window.confirm.click();
  const notice = myBookings.notice(/^Booking cancelled\./);
  await expect(notice).toBeVisible(REFUNDING);
  await expect(notice).toHaveText(
    `Booking cancelled. ${percent}% refund (${refund}) will be processed.`,
  );
  const paid = await payment(request, customer.access, paymentId);
  expect(paid.status).toBe('partially_refunded');
  expect(paid.refunds).toMatchObject([
    { amount: refund, refund_percent: percent, status: 'completed' },
  ]);
});

test('TRV-11-MBK18 Cancelling close to departure refunds nothing', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, customer, made, settings, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 3 }],
  );
  const [{ booking, paymentId }] = made;
  const rules = settings.refund_tiers;
  const fewest = rules.at(-1).days;
  await myBookings.card().cancel.click();
  const window = myBookings.cancelWindow;
  await expect(window.outcome).toHaveText('No refund applies');
  await expect(window.outcomeText).toHaveText(
    /^Your departure is \d+ days? away — no refund tier applies for this cancellation window\.$/,
  );
  await expect(window.refundLabel).toHaveText('Refund (0%)');
  await expect(window.refund).toHaveText('None');
  await expect(window.forfeited).toHaveText(`${symbol}${booking.total_price}`);
  await expect(window.policyLines.last()).toHaveText(
    `Less than ${fewest} days before departure → 0% refunded ← applies to you`,
  );
  await window.confirm.click();
  await expect(
    myBookings.notice('Booking cancelled. No refund applies based on the cancellation policy.'),
  ).toBeVisible(REFUNDING);
  const paid = await payment(request, customer.access, paymentId);
  expect(paid.refunds).toEqual([]);
  expect(paid.status).toBe('completed');
});

// Bug 1 in the test case file: the window counts the days one short.
test("TRV-11-MBK19 The refund shown is the refund given on a rule's first day", async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, customer, made, settings } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 15 }],
  );
  const [{ booking, paymentId }] = made;
  const days = daysAway(booking.check_in);
  const percent = refundPercent(settings.refund_tiers, days);
  await myBookings.card().cancel.click();
  const window = myBookings.cancelWindow;
  await expect(window.outcomeText).toHaveText(
    `Your departure is ${days} days away — ${percent}% of your booking total will be refunded.`,
  );
  await window.confirm.click();
  await expect(myBookings.notice(/^Booking cancelled\./)).toBeVisible(REFUNDING);
  expect((await payment(request, customer.access, paymentId)).refunds).toMatchObject([
    { refund_percent: percent },
  ]);
});

test('TRV-11-MBK20 A failure to cancel is reported', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
  );
  await failPost(page, PAYMENT_CANCEL(made[0].booking.id));
  const card = myBookings.card();
  await card.cancel.click();
  const window = myBookings.cancelWindow;
  await window.confirm.click();
  await expect(myBookings.notice('Cancel failed')).toBeVisible();
  await expect(window.confirm).toBeVisible();
  await expect(card.status).toHaveText('Confirmed');
});
