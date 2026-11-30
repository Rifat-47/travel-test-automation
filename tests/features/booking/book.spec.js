import { bookingTest as test, expect, storeTokens } from '../../../fixtures/test.js';
import { newCustomer } from '../../../data/customers.js';
import { lessSaving, orderTotal } from '../../../data/prices.js';
import { PHONE } from '../../../data/viewports.js';
import { registerByApi } from '../../../services/authApi.js';
import { booking } from '../../../services/bookingsApi.js';
import { BOOKINGS, failPost, replyToPost } from '../../../services/fakeReplies.js';
import { slotsText, startBooking } from './start.js';

const CHECKOUT = /\/checkout\/(\d+)$/;
const PERCENT_10 = { type: 'percent', value: 10 };

/** Clicks Book Now and waits for the payment page; returns the new booking's number. */
async function bookNow(page, panel) {
  await panel.bookNow.click();
  await expect(page).toHaveURL(CHECKOUT);
  return Number(page.url().match(CHECKOUT)[1]);
}

// ── Part D — Book Now ───────────────────────────────────────────────────────

test('TRV-9-BKG27 Book Now makes the booking and opens payment', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { panel, customer, destination, plan, departure, fee } = await startBooking(
    page,
    request,
    signedIn,
    { places: 2 },
  );
  const message = `Window seats please ${Date.now()}`;
  await panel.guests.fill('2');
  await panel.message.fill(message);
  await panel.bookNow.click();
  await expect(panel.notice('Booking created! Complete your payment to confirm.')).toBeVisible();
  await expect(page).toHaveURL(CHECKOUT);
  const id = Number(page.url().match(CHECKOUT)[1]);
  expect(madeBookings).toEqual([id]);

  const made = await booking(request, customer.access, id);
  expect(made).toMatchObject({
    departure: departure.id,
    destination_slug: destination.slug,
    plan_name: plan.name,
    check_in: departure.date,
    guests: 2,
    message,
    status: 'payment_pending',
    total_price: orderTotal(plan.price, 2, fee),
    applied_coupon_code: null,
  });
});

test('TRV-9-BKG28 The coupon goes into the booking', async ({
  page,
  request,
  signedIn,
  coupons,
}) => {
  const coupon = await coupons.create(PERCENT_10);
  const { panel, customer, plan, fee } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.appliedCode).toHaveText(coupon.code);
  const saving = (await panel.saving.innerText()).match(/([\d.]+) saved$/)[1];
  const id = await bookNow(page, panel);

  const made = await booking(request, customer.access, id);
  expect(made.applied_coupon_code).toBe(coupon.code);
  expect(made.discount_amount).toBe(saving);
  expect(made.total_price).toBe(lessSaving(orderTotal(plan.price, 1, fee), saving));
});

test('TRV-9-BKG29 A booking holds its places', async ({ page, request, signedIn }) => {
  const { panel, destination, plan, departure } = await startBooking(page, request, signedIn, {
    places: 2,
  });
  const places = departure.available_slots;
  await panel.guests.fill('2');
  await bookNow(page, panel);
  // The places are held only for the site's reservation time, so this follows at once.
  await panel.open(destination.slug, plan);
  await panel.pick(departure);
  await expect(panel.guestsSlots).toHaveText(slotsText(places - 2));
});

test("TRV-9-BKG30 Booking uses up a coupon's last use", async ({
  page,
  request,
  signedIn,
  coupons,
}) => {
  const coupon = await coupons.create({ ...PERCENT_10, maxUses: 1 });
  const { panel, customer, destination, plan, departure } = await startBooking(
    page,
    request,
    signedIn,
  );
  await panel.applyCoupon(coupon.code);
  await expect(panel.appliedCode).toHaveText(coupon.code);
  const id = await bookNow(page, panel);
  expect((await booking(request, customer.access, id)).applied_coupon_code).toBe(coupon.code);

  const other = await registerByApi(request, newCustomer());
  await storeTokens(page, other);
  await panel.open(destination.slug, plan);
  await panel.pick(departure);
  await panel.applyCoupon(coupon.code);
  await expect(panel.promoError).toHaveText('Coupon usage limit reached.');
});

// Bug 3 in the test case file: the message at the top is only the first letter.
test('TRV-9-BKG31 A coupon that stops working before Book Now is refused', async ({
  page,
  request,
  signedIn,
  coupons,
  madeBookings,
}) => {
  const coupon = await coupons.create(PERCENT_10);
  const { panel } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.appliedCode).toHaveText(coupon.code);
  await coupons.update(coupon, { active: false });
  await panel.bookNow.click();
  await expect(panel.promoError).toHaveText('Coupon is inactive.');
  await expect(panel.notice('Coupon is inactive.')).toBeVisible();
  await expect(page).toHaveURL(/\/destinations\//);
  expect(madeBookings).toHaveLength(0);
});

test('TRV-9-BKG32 Places taken at the last moment are reported', async ({
  page,
  request,
  signedIn,
}) => {
  const refusal = 'Only 1 slot(s) available for this departure.';
  const { panel } = await startBooking(page, request, signedIn);
  await replyToPost(page, BOOKINGS, 400, { guests: [refusal] });
  await panel.bookNow.click();
  await expect(panel.guestsError).toHaveText(refusal);
  await expect(panel.notice(refusal)).toBeVisible();
  await expect(page).toHaveURL(/\/destinations\//);
});

test('TRV-9-BKG33 A departure no longer offered is reported', async ({
  page,
  request,
  signedIn,
}) => {
  const refusal = 'This departure is not available.';
  const { panel } = await startBooking(page, request, signedIn);
  await replyToPost(page, BOOKINGS, 400, { departure: [refusal] });
  await panel.bookNow.click();
  await expect(panel.departureError).toHaveText(refusal);
  await expect(panel.notice(refusal)).toBeVisible();
  await expect(page).toHaveURL(/\/destinations\//);
});

test('TRV-9-BKG34 Book Now cannot be sent twice', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { panel } = await startBooking(page, request, signedIn);
  // The booking is held back for a moment, so the button can be seen while it is made.
  await page.route(BOOKINGS, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return route.continue();
  });
  let sent = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/v1/bookings/') sent++;
  });
  await panel.bookNow.dblclick();
  await expect(panel.bookNow).toHaveText('Booking…');
  await expect(panel.bookNow).toBeDisabled();
  await expect(page).toHaveURL(CHECKOUT);
  expect(sent).toBe(1);
  expect(madeBookings).toHaveLength(1);
});

// Bug 2 in the test case file: the message is only the first character of the error page.
test('TRV-9-BKG35 A failure to book is reported', async ({ page, request, signedIn }) => {
  const { panel } = await startBooking(page, request, signedIn);
  await panel.guests.fill('1');
  await failPost(page, BOOKINGS);
  await panel.bookNow.click();
  await expect(
    page.getByRole('status').filter({ hasText: /Booking failed|could not be (made|created)/i }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/destinations\//);
  await expect(panel.guests).toHaveValue('1');
  await expect(panel.details.departureDate).toBeVisible();
});

// ── Part E — Phone ──────────────────────────────────────────────────────────

test('TRV-9-BKG36 Booking works on a phone', async ({ page, request, signedIn }) => {
  await page.setViewportSize(PHONE);
  const { panel } = await startBooking(page, request, signedIn);
  await panel.guests.fill('1');
  await panel.bookNow.scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(PHONE.width);
  const box = await panel.panel.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(PHONE.width);
  await bookNow(page, panel);
});
