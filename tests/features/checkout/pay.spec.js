import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { testConfig } from '../../../config/test.config.js';
import { DECLINED_CARD, PAID_CARD } from '../../../pages/checkout/checkout.page.js';
import { PaymentResultPage } from '../../../pages/checkout/payment-result.page.js';
import { booking } from '../../../services/bookingsApi.js';
import { waitForEmail } from '../../../services/mailbox.js';
import { requireStripe } from '../../../services/paymentsApi.js';
import { departures } from '../../../services/siteApi.js';
import { startCheckout } from './start.js';

const SUCCESS = /\/payment\/success\?payment_id=\d+$/;
// Stripe's test servers can take well over the usual wait to answer a payment.
const PAYING = { timeout: 30_000 };

// Paying goes out to Stripe's test servers, which take a few seconds.
test.describe.configure({ timeout: 60_000 });

// ── Part E — Paying ─────────────────────────────────────────────────────────

test('TRV-10-CHK22 An incomplete card is refused', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const {
    checkout,
    customer,
    booking: made,
  } = await startCheckout({
    page,
    request,
    signedIn,
    madeBookings,
  });
  await checkout.chooseCard();
  await checkout.pay('4242 4242');
  await expect(checkout.cardError).toHaveText('Your card number is incomplete.');
  await expect(page).toHaveURL(new RegExp(`/checkout/${made.id}$`));
  expect((await booking(request, customer.access, made.id)).status).toBe('payment_pending');
});

test('TRV-10-CHK23 A declined card is reported and another can be used', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  const { checkout, booking: made } = await startCheckout({
    page,
    request,
    signedIn,
    madeBookings,
  });
  await checkout.chooseCard();
  await checkout.pay(DECLINED_CARD);
  await expect(checkout.cardError).toHaveText('Your card has been declined.', PAYING);
  await expect(checkout.notice('Your card has been declined.')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/checkout/${made.id}$`));

  await checkout.clearCard();
  await checkout.pay(PAID_CARD);
  await expect(page).toHaveURL(SUCCESS, PAYING);
  await expect(new PaymentResultPage(page).heading).toHaveText('Payment successful!');
});

test('TRV-10-CHK24 Paying confirms the booking', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  test.setTimeout(testConfig.timeouts.emailTest);
  await requireStripe(request);
  const {
    checkout,
    customer,
    booking: made,
    destination,
    plan,
    departure,
    settings,
  } = await startCheckout({ page, request, signedIn, madeBookings }, { guests: 2 });
  // The places left before this booking took its two.
  const places = departure.available_slots;
  await checkout.chooseCard();
  // Stripe's answer is held back for a moment, so the button can be seen while it pays.
  await page.route('https://api.stripe.com/v1/payment_intents/*/confirm', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return route.continue();
  });
  const since = new Date();
  await checkout.pay(PAID_CARD);
  await expect(checkout.payNow).toHaveText('Processing…');
  await expect(checkout.payNow).toBeDisabled();

  await expect(page).toHaveURL(SUCCESS, PAYING);
  const result = new PaymentResultPage(page);
  await expect(result.heading).toHaveText('Payment successful!');
  await expect(result.text).toHaveText(
    'Your booking is confirmed and our team will be in touch soon.',
  );
  await expect(result.amountPaid).toHaveText(`${made.total_price} ${settings.currency_code}`);
  await expect(result.gateway).toHaveText('Stripe');
  await expect(result.bookingNumber).toHaveText(String(made.id));

  // A confirmed booking no longer runs out, so its places stay taken after the reservation time.
  expect((await booking(request, customer.access, made.id)).status).toBe('confirmed');
  const after = (await departures(request, destination.slug, plan.id)).find(
    (d) => d.id === departure.id,
  );
  expect(after.available_slots).toBe(places - 2);

  const email = await waitForEmail(customer.email, { since });
  expect(email.subject).toContain(`Booking Confirmed — ${destination.name}`);
});
