import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { ProfilePage } from '../../../pages/account/profile.page.js';
import { PaymentResultPage } from '../../../pages/checkout/payment-result.page.js';
import { PAYMENT, PAYMENT_START, replyWith } from '../../../services/fakeReplies.js';
import { requireStripe } from '../../../services/paymentsApi.js';
import { startCheckout } from './start.js';

/** The tab a page shows as chosen. */
const CHOSEN_TAB = /(^|\s)border-b-2(\s|$)/;

// ── Part F — After paying ───────────────────────────────────────────────────

test('TRV-10-CHK25 The success page leads on', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { booking, settings } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { open: false },
  );
  // Paying sends a confirmation email (TRV-10-CHK24), so the payment here is faked.
  const paymentId = 900000001;
  await replyWith(page, PAYMENT(paymentId), {
    id: paymentId,
    booking_id: booking.id,
    gateway: 'stripe',
    gateway_label: 'Stripe',
    amount: booking.total_price,
    currency: settings.currency_code,
    status: 'completed',
    refunds: [],
  });
  const result = new PaymentResultPage(page);
  await result.openSuccess(paymentId);
  await expect(result.bookingNumber).toHaveText(String(booking.id));

  await result.viewMyBookings.click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(new ProfilePage(page).bookingsTab).toHaveClass(CHOSEN_TAB);
  await page.goBack();
  await result.exploreMore.click();
  await expect(page).toHaveURL(/\/destinations$/);
});

test('TRV-10-CHK26 The success page without payment details', async ({ page, signedIn }) => {
  await signedIn('/payment/success');
  const result = new PaymentResultPage(page);
  await expect(result.heading).toHaveText('Payment successful!');
  await expect(result.text).toHaveText(
    'Your booking is confirmed and our team will be in touch soon.',
  );
  await expect(page.getByText('Amount paid', { exact: true })).toHaveCount(0);
});

test('TRV-10-CHK27 The failure page offers to try again', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { booking } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { open: false },
  );
  const result = new PaymentResultPage(page);
  await result.openFailed({ booking_id: booking.id });
  await expect(result.heading).toHaveText('Payment failed');
  await expect(result.text).toHaveText(
    'Something went wrong during payment. Your booking is still saved — you can try again.',
  );
  await expect(result.goToMyBookings).toBeVisible();
  await expect(result.help).toHaveText('Need help? Contact us');
  await result.tryAgain.click();
  await expect(page).toHaveURL(new RegExp(`/checkout/${booking.id}$`));
  await page.goBack();
  await result.contactUs.click();
  await expect(page).toHaveURL(/\/contact$/);
});

test('TRV-10-CHK28 The failure page finds the booking from the payment', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const { checkout, booking } = await startCheckout({ page, request, signedIn, madeBookings });
  // Choosing card makes the booking's payment, without charging anything.
  const [started] = await Promise.all([
    page.waitForResponse((r) => PAYMENT_START(new URL(r.url())) && r.request().method() === 'POST'),
    checkout.chooseCard(),
  ]);
  const { payment_id: paymentId } = await started.json();

  const result = new PaymentResultPage(page);
  await result.openFailed({ payment_id: paymentId });
  await result.tryAgain.click();
  await expect(page).toHaveURL(new RegExp(`/checkout/${booking.id}$`));
});

test('TRV-10-CHK29 The failure page without a booking', async ({ page }) => {
  const result = new PaymentResultPage(page);
  await result.openFailed();
  await expect(result.heading).toHaveText('Payment failed');
  await expect(result.goToMyBookings).toBeVisible();
  await expect(result.backToDestinations).toBeVisible();
  await expect(result.tryAgain).toHaveCount(0);
});
