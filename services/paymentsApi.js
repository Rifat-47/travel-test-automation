import { baseUrl } from '../config/env.js';

const api = (path) => `${baseUrl()}/api/v1/payments/${path}`;

/** The payment methods the site offers: { enabled_gateways, stripe_enabled, ... }. */
export async function paymentConfig(request) {
  const response = await request.get(api('config/'));
  if (!response.ok()) throw new Error(`GET payments/config failed: HTTP ${response.status()}`);
  return response.json();
}

/** Fails with the reason when the site does not offer card payment through Stripe. */
export async function requireStripe(request) {
  const { enabled_gateways: gateways } = await paymentConfig(request);
  if (!gateways.includes('stripe')) {
    throw new Error(
      'Stripe is not turned on: set its test keys in the Django admin, Payment Settings',
    );
  }
}

/** One of the customer's payments: amount, currency, status, booking_id. */
export async function payment(request, access, id) {
  const response = await request.get(api(`${id}/`), {
    headers: { Authorization: `Bearer ${access}` },
  });
  if (!response.ok()) throw new Error(`GET payments/${id} failed: HTTP ${response.status()}`);
  return response.json();
}

/**
 * Pays for a booking as the payment page does, without the page: starts the payment, pays it
 * with Stripe's test Visa card and has the site check it. The booking is then confirmed and the
 * customer is sent the confirmation email. Returns the payment's number.
 */
export async function payByApi(request, access, bookingId) {
  const headers = { Authorization: `Bearer ${access}` };
  const started = await request.post(api('initiate/'), {
    headers,
    data: { booking_id: bookingId, gateway: 'stripe' },
  });
  if (!started.ok()) throw new Error(`Starting the payment failed: HTTP ${started.status()}`);
  const {
    client_secret: secret,
    publishable_key: key,
    payment_id: paymentId,
  } = await started.json();
  const intent = secret.split('_secret_')[0];
  const paid = await request.post(`https://api.stripe.com/v1/payment_intents/${intent}/confirm`, {
    form: { payment_method: 'pm_card_visa', client_secret: secret, key },
  });
  if ((await paid.json()).status !== 'succeeded') {
    throw new Error(`Stripe did not take the test payment: HTTP ${paid.status()}`);
  }
  const checked = await request.post(api('verify/'), { headers, data: { payment_id: paymentId } });
  if ((await checked.json()).status !== 'completed') {
    throw new Error(`The site did not confirm the payment: HTTP ${checked.status()}`);
  }
  return paymentId;
}
