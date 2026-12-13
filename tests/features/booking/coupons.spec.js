import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { couponSaving, orderTotal } from '../../../data/prices.js';
import { BookingPanel } from '../../../pages/destinations/booking-panel.page.js';
import { newCouponCode } from '../../../services/djangoAdmin.js';
import { bookablePlans } from '../../../services/siteApi.js';
import { startBooking } from './start.js';

const DAY = 24 * 60 * 60 * 1000;
const PERCENT_10 = { type: 'percent', value: 10 };

/** The saving as the panel shows it. */
const savingText = (symbol, amount) => `−${symbol}${amount} saved`;

test('TRV-9-BKG12 The promo code box shows once a date is picked', async ({
  page,
  request,
  signedIn,
}) => {
  const { panel, departure } = await startBooking(page, request, signedIn, { pick: false });
  await expect(panel.bookNow).toBeVisible();
  await expect(panel.promoLabel).toHaveCount(0);
  await panel.pick(departure);
  await expect(panel.promoLabel).toBeVisible();
  await expect(panel.promoBox).toHaveValue('');
  await expect(panel.apply).toBeDisabled();
  await panel.promoBox.fill('X');
  await expect(panel.apply).toBeEnabled();
});

test('TRV-9-BKG13 A percentage coupon is applied', async ({ page, request, signedIn, coupons }) => {
  const coupon = await coupons.create(PERCENT_10);
  const { panel, plan, fee, settings } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.appliedCode).toHaveText(coupon.code);
  await expect(panel.saving).toHaveText(
    savingText(settings.currency_symbol, couponSaving(coupon, plan.price, 1, fee)),
  );
  await expect(panel.removeCoupon).toBeVisible();
  await expect(panel.promoBox).toHaveCount(0);
});

test('TRV-9-BKG14 A flat coupon is applied', async ({ page, request, signedIn, coupons }) => {
  const coupon = await coupons.create({ type: 'flat', value: 25 });
  const { panel, settings } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.saving).toHaveText(savingText(settings.currency_symbol, '25.00'));
});

test('TRV-9-BKG15 The cap limits a percentage coupon', async ({
  page,
  request,
  signedIn,
  coupons,
}) => {
  const coupon = await coupons.create({ type: 'percent', value: 50, cap: 10 });
  const { panel, settings } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.saving).toHaveText(savingText(settings.currency_symbol, '10.00'));
});

test('TRV-9-BKG16 A flat coupon above the price saves the whole price', async ({
  page,
  request,
  signedIn,
  coupons,
}) => {
  const coupon = await coupons.create({ type: 'flat', value: 1_000_000 });
  const { panel, plan, fee, settings } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.saving).toHaveText(
    savingText(settings.currency_symbol, orderTotal(plan.price, 1, fee)),
  );
});

test('TRV-9-BKG17 Codes are made capitals and spaces dropped', async ({
  page,
  request,
  signedIn,
  coupons,
}) => {
  const coupon = await coupons.create(PERCENT_10);
  const { panel } = await startBooking(page, request, signedIn);
  await panel.promoBox.pressSequentially(`  ${coupon.code.toLowerCase()}  `);
  await expect(panel.promoBox).toHaveValue(`  ${coupon.code}  `);
  await panel.promoBox.press('Enter');
  await expect(panel.appliedCode).toHaveText(coupon.code);
});

test('TRV-9-BKG18 An unknown code is refused', async ({ page, request, signedIn }) => {
  const { panel } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(newCouponCode());
  await expect(panel.promoError).toHaveText('Invalid coupon code.');
  await expect(panel.promoBox).toHaveClass(/border-red-400/);
  await panel.promoBox.press('X');
  await expect(panel.promoError).toHaveCount(0);
});

/** Makes a coupon with these details, applies it and expects this refusal. */
async function expectRefused({ page, request, signedIn, coupons }, details, message) {
  const coupon = await coupons.create(details);
  const { panel } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.promoError).toHaveText(message);
  await expect(panel.removeCoupon).toHaveCount(0);
}

test('TRV-9-BKG19 A turned-off coupon is refused', ({ page, request, signedIn, coupons }) =>
  expectRefused(
    { page, request, signedIn, coupons },
    { ...PERCENT_10, active: false },
    'Coupon is inactive.',
  ));

test('TRV-9-BKG20 A coupon not yet started is refused', ({ page, request, signedIn, coupons }) =>
  expectRefused(
    { page, request, signedIn, coupons },
    { ...PERCENT_10, validFrom: new Date(Date.now() + DAY) },
    'Coupon is not yet valid.',
  ));

test('TRV-9-BKG21 An expired coupon is refused', ({ page, request, signedIn, coupons }) =>
  expectRefused(
    { page, request, signedIn, coupons },
    {
      ...PERCENT_10,
      validFrom: new Date(Date.now() - 2 * DAY),
      validUntil: new Date(Date.now() - DAY),
    },
    'Coupon has expired.',
  ));

test('TRV-9-BKG22 A used-up coupon is refused', ({ page, request, signedIn, coupons }) =>
  expectRefused(
    { page, request, signedIn, coupons },
    { ...PERCENT_10, maxUses: 0 },
    'Coupon usage limit reached.',
  ));

test('TRV-9-BKG23 A coupon below its minimum is refused', async ({
  page,
  request,
  signedIn,
  coupons,
}) => {
  const { panel, plan, fee } = await startBooking(page, request, signedIn, { places: 2 });
  // Halfway between one guest's total and two guests'.
  const minimum = (
    (Number(orderTotal(plan.price, 1, fee)) + Number(orderTotal(plan.price, 2, fee))) /
    2
  ).toFixed(2);
  const coupon = await coupons.create({ ...PERCENT_10, minimum });
  await panel.applyCoupon(coupon.code);
  await expect(panel.promoError).toHaveText(
    `Minimum booking amount of ${minimum} required for this coupon.`,
  );
  await panel.guests.fill('2');
  await panel.apply.click();
  await expect(panel.appliedCode).toHaveText(coupon.code);
});

test('TRV-9-BKG24 A coupon can be removed', async ({ page, request, signedIn, coupons }) => {
  const coupon = await coupons.create(PERCENT_10);
  const { panel } = await startBooking(page, request, signedIn);
  await panel.applyCoupon(coupon.code);
  await expect(panel.appliedCode).toHaveText(coupon.code);
  await panel.removeCoupon.click();
  await expect(panel.appliedCode).toHaveCount(0);
  await expect(panel.saving).toHaveCount(0);
  await expect(panel.promoBox).toHaveValue('');
  await expect(panel.apply).toBeVisible();
});

// Bug 1 in the test case file: the saving stays at one guest's.
test('TRV-9-BKG25 The saving follows the number of guests', async ({
  page,
  request,
  signedIn,
  coupons,
}) => {
  const coupon = await coupons.create(PERCENT_10);
  const { panel, plan, fee, settings } = await startBooking(page, request, signedIn, {
    places: 2,
  });
  await panel.applyCoupon(coupon.code);
  await expect(panel.saving).toHaveText(
    savingText(settings.currency_symbol, couponSaving(coupon, plan.price, 1, fee)),
  );
  await panel.guests.fill('2');
  await expect(panel.saving).toHaveText(
    savingText(settings.currency_symbol, couponSaving(coupon, plan.price, 2, fee)),
  );
});

test('TRV-9-BKG26 Another plan drops the coupon', async ({ page, request, signedIn, coupons }) => {
  const plans = await bookablePlans(request);
  // Two plans of the same destination: the destination's plans, grouped.
  const bySlug = Object.groupBy(plans, (p) => p.destination.slug);
  const [first, second] = Object.values(bySlug).find((group) => group.length > 1) ?? [];
  expect(second, 'a destination with two plans that can be booked').toBeDefined();
  const coupon = await coupons.create(PERCENT_10);
  await signedIn('/');
  const panel = new BookingPanel(page);
  await panel.open(first.destination.slug, first.plan);
  await panel.pick(first.departure);
  await panel.applyCoupon(coupon.code);
  await expect(panel.appliedCode).toHaveText(coupon.code);

  await panel.details.planTab(second.plan.name).click();
  await panel.details.departuresLoaded();
  await panel.pick(second.departure);
  await expect(panel.removeCoupon).toHaveCount(0);
  await expect(panel.promoBox).toHaveValue('');
});
