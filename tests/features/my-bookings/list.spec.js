import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { MyBookingsPage } from '../../../pages/account/my-bookings.page.js';
import { PaymentResultPage } from '../../../pages/checkout/payment-result.page.js';
import { BOOKINGS, changeReply } from '../../../services/fakeReplies.js';
import { cardDate, startMyBookings } from './start.js';

// ── Part A — The list ───────────────────────────────────────────────────────

test('TRV-11-MBK01 No bookings is explained', async ({ page, signedIn }) => {
  await signedIn('/');
  const myBookings = new MyBookingsPage(page);
  await myBookings.open();
  await expect(myBookings.empty).toBeVisible();
  await expect(myBookings.cards).toHaveCount(0);
});

test("TRV-11-MBK02 A booking's card shows the booking", async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const message = `Ground floor please ${Date.now()}`;
  const { myBookings, made, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ guests: 2, message }],
  );
  const [{ booking, destination, plan }] = made;
  const card = myBookings.card();
  await expect(card.photo).toHaveAttribute('alt', destination.name);
  await expect(card.name).toHaveText(destination.name);
  await expect(card.plan).toHaveText(plan.name);
  await expect(card.status).toHaveText('Awaiting Payment');
  await expect(card.dates).toHaveText(
    `${cardDate(booking.check_in)} → ${cardDate(booking.check_out)}`,
  );
  await expect(card.daysAndGuests).toHaveText(`${booking.nights} days · 2 guests`);
  await expect(card.total).toHaveText(`${symbol}${booking.total_price}`);
  await expect(card.message).toHaveText(`"${message}"`);
});

test("TRV-11-MBK03 The destination's name opens it", async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made } = await startMyBookings({
    page,
    request,
    signedIn,
    madeBookings,
    departures,
  });
  await myBookings.card().name.click();
  await expect(page).toHaveURL(new RegExp(`/destinations/${made[0].destination.slug}$`));
});

test('TRV-11-MBK04 The newest booking is first', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ guests: 1 }, { guests: 2 }],
  );
  await expect(myBookings.cards).toHaveCount(2);
  await expect(myBookings.card(0).daysAndGuests).toHaveText(/· 2 guests$/);
  await expect(myBookings.card(1).daysAndGuests).toHaveText(/· 1 guest$/);
});

/** Shows the customer's one booking as several, one per status, newest first. */
function asStatuses(page, statuses) {
  return changeReply(page, BOOKINGS, (list) => {
    const [first] = list.results;
    const results = statuses.map((status, i) => ({ ...first, id: first.id + 1000 + i, status }));
    return { ...list, count: results.length, results };
  });
}

test('TRV-11-MBK05 Each status has its label', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{}],
    { open: false },
  );
  // A trip under way or finished cannot be made safely, so the statuses are faked.
  await asStatuses(page, ['confirmed', 'travelling', 'completed', 'cancelled']);
  await myBookings.open();
  await expect(myBookings.cards.locator('span.rounded-full.text-xs')).toHaveText([
    'Confirmed',
    'Travelling',
    'Completed',
    'Cancelled',
  ]);
});

test('TRV-11-MBK06 The steps show how far a booking has got', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{}],
    { open: false },
  );
  await asStatuses(page, ['confirmed', 'cancelled']);
  await myBookings.open();
  const confirmed = myBookings.card(0);
  await expect(confirmed.stepLabels).toHaveText([
    'Payment',
    'Confirmed',
    'Travelling',
    'Completed',
  ]);
  // A ticked step shows a tick instead of its number; the current one has a ring.
  await expect(confirmed.stepCircle('Payment').locator('svg')).toHaveCount(1);
  await expect(confirmed.stepCircle('Confirmed')).toHaveText('2');
  await expect(confirmed.stepCircle('Confirmed')).toHaveClass(/(^|\s)ring-2(\s|$)/);
  await expect(confirmed.stepCircle('Travelling')).not.toHaveClass(/(^|\s)ring-2(\s|$)/);
  await expect(myBookings.card(1).steps).toHaveCount(0);
});

test('TRV-11-MBK07 A booking just paid is marked', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
    { open: false },
  );
  const result = new PaymentResultPage(page);
  await result.openSuccess(made[0].paymentId);
  await result.viewMyBookings.click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(myBookings.card().paidBanner).toBeVisible();
});
