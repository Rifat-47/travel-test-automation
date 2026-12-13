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
