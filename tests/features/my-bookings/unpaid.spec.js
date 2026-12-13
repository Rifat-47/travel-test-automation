import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { testConfig } from '../../../config/test.config.js';
import { waitForEmail } from '../../../services/mailbox.js';
import { BOOKING, failMethod } from '../../../services/fakeReplies.js';
import { departures as departuresOf } from '../../../services/siteApi.js';
import { startMyBookings } from './start.js';

const CHECKOUT = (id) => new RegExp(`/checkout/${id}$`);

/** "m:ss" read back as seconds. */
const secondsOf = (shown) => {
  const [minutes, seconds] = shown.split(':').map(Number);
  return minutes * 60 + seconds;
};

// ── Part B — A booking waiting for payment ──────────────────────────────────

test('TRV-11-MBK08 The time left to pay is shown', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made, settings } = await startMyBookings({
    page,
    request,
    signedIn,
    madeBookings,
    departures,
  });
  const { booking } = made[0];
  const card = myBookings.card();
  const pattern = /^Slot reserved · (\d+:\d{2}) left to complete payment$/;
  await expect(card.timeLeft).toHaveText(pattern);
  const shown = secondsOf((await card.timeLeft.innerText()).match(pattern)[1]);
  const deadline =
    new Date(booking.created_at).getTime() + settings.slot_reservation_minutes * 60_000;
  expect(Math.abs(shown - Math.floor((deadline - Date.now()) / 1000))).toBeLessThanOrEqual(3);
  await card.payNowLink.click();
  await expect(page).toHaveURL(CHECKOUT(booking.id));
});

test('TRV-11-MBK09 The last two minutes are marked', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  // Only the page's clock moves; the booking is removed while it still holds its places.
  await page.clock.install();
  const { myBookings, settings } = await startMyBookings({
    page,
    request,
    signedIn,
    madeBookings,
    departures,
  });
  const card = myBookings.card();
  await expect(card.timeLeft).toBeVisible();
  await page.clock.fastForward(settings.slot_reservation_minutes * 60_000 - 100_000);
  await expect(card.timeLeft).toHaveText(/^Hurry! Slot expires in [01]:\d{2}$/);
});

test('TRV-11-MBK10 Running out of time is explained', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  await page.clock.install();
  const { myBookings, made, settings } = await startMyBookings({
    page,
    request,
    signedIn,
    madeBookings,
    departures,
  });
  const card = myBookings.card();
  await expect(card.timeLeft).toBeVisible();
  await page.clock.fastForward(settings.slot_reservation_minutes * 60_000);
  await expect(card.expired).toBeVisible();
  await card.tryPaying.click();
  await expect(page).toHaveURL(CHECKOUT(made[0].booking.id));
});

test('TRV-11-MBK11 Complete Payment opens the payment page', async ({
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
  await myBookings.card().completePayment.click();
  await expect(page).toHaveURL(CHECKOUT(made[0].booking.id));
});

test('TRV-11-MBK12 An unpaid booking can be cancelled', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  test.setTimeout(testConfig.timeouts.emailTest);
  const { myBookings, customer, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ guests: 2 }],
  );
  const { destination, plan, departure } = made[0];
  const placesLeft = async () =>
    (await departuresOf(request, destination.slug, plan.id)).find((d) => d.id === departure.id)
      .available_slots;
  const held = await placesLeft();
  const since = new Date();
  const card = myBookings.card();
  await card.cancel.click();
  await expect(myBookings.notice('Booking cancelled')).toBeVisible();
  await expect(card.status).toHaveText('Cancelled');
  await expect(card.completePayment).toHaveCount(0);
  await expect(card.cancel).toHaveCount(0);
  expect(await placesLeft()).toBe(held + 2);
  const email = await waitForEmail(customer.email, { since });
  expect(email.subject).toContain(`Booking Cancelled — ${destination.name}`);
});

test('TRV-11-MBK13 A failure to cancel is reported', async ({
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
  await failMethod(page, BOOKING(made[0].booking.id), 'PATCH');
  const card = myBookings.card();
  await card.cancel.click();
  await expect(myBookings.notice('Cancel failed')).toBeVisible();
  await expect(card.status).toHaveText('Awaiting Payment');
});
