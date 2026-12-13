import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { plusSaving } from '../../../data/prices.js';
import { BOOKING, SETTINGS, changeReply } from '../../../services/fakeReplies.js';
import { startCheckout, summaryDate } from './start.js';

const PERCENT_10 = { type: 'percent', value: 10 };

// ── Part B — The page and the summary ───────────────────────────────────────

test('TRV-10-CHK06 The page explains what to do', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await expect(checkout.backToDestination).toBeVisible();
  await expect(checkout.heading).toBeVisible();
  await expect(checkout.intro).toBeVisible();
});

test('TRV-10-CHK07 Back to destination', async ({ page, request, signedIn, madeBookings }) => {
  const { checkout, destination } = await startCheckout({ page, request, signedIn, madeBookings });
  await checkout.backToDestination.click();
  await expect(page).toHaveURL(new RegExp(`/destinations/${destination.slug}$`));
});

test('TRV-10-CHK08 The summary shows the booking', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { checkout, booking, destination, plan, settings } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { guests: 2 },
  );
  const { summary } = checkout;
  await expect(checkout.photo).toHaveAttribute('alt', destination.name);
  await expect(checkout.photo).toHaveAttribute('src', booking.destination_img);
  await expect(summary.getByText(destination.name, { exact: true })).toBeVisible();
  await expect(summary.getByText(plan.name, { exact: true })).toBeVisible();
  await expect(
    summary.getByText(`${summaryDate(booking.check_in)} → ${summaryDate(booking.check_out)}`, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    summary.getByText(`${booking.nights} days · 2 guests`, { exact: true }),
  ).toBeVisible();
  await expect(checkout.totalDue).toHaveText(`${settings.currency_symbol}${booking.total_price}`);
  await expect(checkout.subtotal).toHaveCount(0);
});

test('TRV-10-CHK09 A coupon shows in the summary', async ({
  page,
  request,
  signedIn,
  madeBookings,
  coupons,
}) => {
  const coupon = await coupons.create(PERCENT_10);
  const { checkout, booking, settings } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { coupon },
  );
  const symbol = settings.currency_symbol;
  expect(booking.applied_coupon_code).toBe(coupon.code);
  await expect(checkout.subtotal).toHaveText(
    `${symbol}${plusSaving(booking.total_price, booking.discount_amount)}`,
  );
  await expect(checkout.promo).toHaveText(`Promo code ${coupon.code}`);
  await expect(checkout.promoSaving).toHaveText(`−${symbol}${booking.discount_amount}`);
  await expect(checkout.totalDue).toHaveText(`${symbol}${booking.total_price}`);
});

test('TRV-10-CHK10 One day and one guest are written in the singular', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { checkout, booking } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { open: false },
  );
  // The site may have no one-day plan, so the booking for one guest reads as one day long.
  await changeReply(page, BOOKING(booking.id), (b) => ({ ...b, nights: 1 }));
  await checkout.open(booking.id);
  await expect(checkout.summary.getByText('1 day · 1 guest', { exact: true })).toBeVisible();
});

// The refund rules are faked, so the cases do not depend on the rules the site has.
const RULES = [
  { days: 15, percent: 100 },
  { days: 10, percent: 70 },
  { days: 5, percent: 40 },
];

// Bug 1 in the test case file: each refund is shown against the next rule's days.
test('TRV-10-CHK11 The refund policy is shown', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await changeReply(page, SETTINGS, (s) => ({ ...s, refund_tiers: RULES }));
  const { checkout, settings } = await startCheckout({ page, request, signedIn, madeBookings });
  await expect(checkout.refundLabel).toBeVisible();
  await expect(checkout.refundRanges).toHaveText([
    '15+ days before check-in',
    '10–14 days before check-in',
    '5–9 days before check-in',
    'Less than 5 days before check-in',
  ]);
  await expect(checkout.refundAmounts).toHaveText([
    '100% refund',
    '70% refund',
    '40% refund',
    'No refund',
  ]);
  await expect(checkout.refundNote).toHaveText(
    `Refunds are processed back to your original payment method within ${settings.refund_processing_days} business days.`,
  );
});

test('TRV-10-CHK12 No refund rules means no refunds', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await changeReply(page, SETTINGS, (s) => ({ ...s, refund_tiers: [] }));
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await expect(checkout.refundRanges).toHaveText(['All cancellations']);
  await expect(checkout.refundAmounts).toHaveText(['No refund']);
});
