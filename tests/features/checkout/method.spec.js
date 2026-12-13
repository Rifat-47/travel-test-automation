import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { CHOSEN } from '../../../pages/checkout/checkout.page.js';
import {
  PAYMENT_CONFIG,
  PAYMENT_START,
  dropOnce,
  failPost,
  replyToPost,
  replyWith,
} from '../../../services/fakeReplies.js';
import { payment, requireStripe } from '../../../services/paymentsApi.js';
import { startCheckout } from './start.js';

// ── Part D — Choosing how to pay ────────────────────────────────────────────

test('TRV-10-CHK15 The payment methods are offered', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await expect(checkout.methodsLabel).toBeVisible();
  await expect(checkout.card).toBeVisible();
  await expect(checkout.cardDescription).toBeVisible();
  await expect(checkout.card).not.toHaveClass(CHOSEN);
  await expect(checkout.payNow).toHaveCount(0);
});

test('TRV-10-CHK16 Choosing card shows the card form', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await checkout.chooseCard();
  await expect(checkout.card).toHaveClass(CHOSEN);
  await expect(checkout.cardBox).toBeVisible();
  await expect(checkout.payNow).toHaveText('Pay Now');
  await expect(checkout.secureNote).toBeVisible();
});

test('TRV-10-CHK17 The payment is prepared for the total due', async ({
  page,
  request,
  signedIn,
  madeBookings,
  coupons,
}) => {
  await requireStripe(request);
  const coupon = await coupons.create({ type: 'percent', value: 10 });
  const { checkout, customer, booking, settings } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { coupon },
  );
  const [started] = await Promise.all([
    page.waitForResponse((r) => PAYMENT_START(new URL(r.url())) && r.request().method() === 'POST'),
    checkout.chooseCard(),
  ]);
  const { payment_id: paymentId } = await started.json();
  expect(await payment(request, customer.access, paymentId)).toMatchObject({
    booking_id: booking.id,
    amount: booking.total_price,
    currency: settings.currency_code,
  });
});

test('TRV-10-CHK18 No payment methods is explained', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await replyWith(page, PAYMENT_CONFIG, {
    enabled_gateways: [],
    stripe_enabled: false,
    stripe_publishable_key: '',
  });
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await expect(checkout.noMethods).toBeVisible();
  await expect(checkout.card).toHaveCount(0);
});

test('TRV-10-CHK19 A failure to start the payment is reported', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await failPost(page, PAYMENT_START);
  await checkout.card.click();
  await expect(checkout.notice('Failed to initiate payment')).toBeVisible();
  await expect(checkout.card).not.toHaveClass(CHOSEN);
  await expect(checkout.cardBox).toHaveCount(0);
});

test('TRV-10-CHK20 A lost connection can be retried', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await dropOnce(page, PAYMENT_START);
  await checkout.card.click();
  await expect(checkout.networkError).toBeVisible();
  await expect(checkout.cardBox).toHaveCount(0);
  await checkout.tryAgain.click();
  await expect(checkout.cardBox).toBeVisible();
  await expect(checkout.networkError).toHaveCount(0);
});

test('TRV-10-CHK21 A reservation that ran out cannot be paid', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const refusal =
    'Your slot reservation expired and the booking was cancelled. Please make a new booking.';
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  // The real expiry would email the customer, so the server's refusal is faked.
  await replyToPost(page, PAYMENT_START, 409, { detail: refusal });
  await checkout.card.click();
  await expect(checkout.notice(refusal)).toBeVisible();
  await expect(checkout.cardBox).toHaveCount(0);
});
