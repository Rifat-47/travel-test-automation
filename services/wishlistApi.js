import { baseUrl } from '../config/env.js';

const api = (path) => `${baseUrl()}/api/v1/wishlist/${path}`;

/** Saves these destinations to the customer's wishlist, one after another, in this order. */
export async function saveByApi(request, access, slugs) {
  for (const slug of slugs) {
    const response = await request.post(api(`${slug}/`), {
      headers: { Authorization: `Bearer ${access}` },
    });
    if (!response.ok()) throw new Error(`Saving ${slug} failed: HTTP ${response.status()}`);
  }
}
