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
