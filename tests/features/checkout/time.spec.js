import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { secondsOf, startCheckout } from './start.js';

// ── Part C — Time left to pay ───────────────────────────────────────────────

test('TRV-10-CHK13 The time left is shown and counts down', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { checkout, booking, settings } = await startCheckout({
    page,
    request,
    signedIn,
    madeBookings,
  });
  await expect(checkout.timeLeftLabel).toBeVisible();
  await expect(checkout.timeLeft).toHaveText(/^\d+:\d{2}$/);
  const shown = secondsOf(await checkout.timeLeft.innerText());
  const deadline =
    new Date(booking.created_at).getTime() + settings.slot_reservation_minutes * 60_000;
  // A second or two passes between reading the page and reading the clock here.
  expect(Math.abs(shown - Math.floor((deadline - Date.now()) / 1000))).toBeLessThanOrEqual(3);

  await expect
    .poll(async () => secondsOf(await checkout.timeLeft.innerText()), { timeout: 5_000 })
    .toBeLessThanOrEqual(shown - 3);
});

test('TRV-10-CHK14 Running out of time is explained', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  // Only the page's clock moves: the server's booking still holds its places, so it is removed
  // after the test without the email an expired booking sends.
  await page.clock.install();
  const { checkout, settings } = await startCheckout({ page, request, signedIn, madeBookings });
  await expect(checkout.timeLeftLabel).toBeVisible();
  await page.clock.fastForward(settings.slot_reservation_minutes * 60_000);
  await expect(checkout.expired).toBeVisible();
  await expect(checkout.expiredText).toBeVisible();
  await expect(checkout.timeLeftLabel).toHaveCount(0);
});
