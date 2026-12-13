import { baseUrl } from '../config/env.js';

const api = (path) => `${baseUrl()}/api/v1/bookings/${path}`;

// Read a booking only while it still holds its places: reading one whose time is up expires it,
// and an expired booking emails the customer.

async function getJson(request, access, path) {
  const response = await request.get(api(path), {
    headers: { Authorization: `Bearer ${access}` },
  });
  if (!response.ok()) throw new Error(`GET bookings/${path} failed: HTTP ${response.status()}`);
  return response.json();
}

/** One of the customer's bookings. */
export function booking(request, access, id) {
  return getJson(request, access, `${id}/`);
}

/** The customer's bookings, newest first. */
export async function bookings(request, access) {
  return (await getJson(request, access, '')).results;
}

/**
 * Makes a booking for the customer, as Book Now does: { departure, guests, couponCode, message }.
 * Returns the new booking, waiting for payment. The caller has it removed after the test.
 */
export async function createBooking(
  request,
  access,
  { departure, guests = 1, couponCode, message },
) {
  const response = await request.post(api(''), {
    headers: { Authorization: `Bearer ${access}` },
    data: {
      departure: departure.id,
      guests,
      ...(couponCode && { coupon_code: couponCode }),
      ...(message && { message }),
    },
  });
  if (response.status() !== 201) {
    throw new Error(`Making a booking failed: HTTP ${response.status()} ${await response.text()}`);
  }
  return response.json();
}
