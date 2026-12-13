import { baseUrl } from '../config/env.js';

const api = (slug, path = '') => `${baseUrl()}/api/v1/destinations/${slug}/reviews/${path}`;

/** A destination's reviews, newest first: the first page of twelve and the count of all. */
export async function reviews(request, slug) {
  const response = await request.get(api(slug));
  if (!response.ok()) throw new Error(`GET ${slug} reviews failed: HTTP ${response.status()}`);
  return response.json();
}

/** Whether the customer may review the destination: { can_review, reason }. */
export async function canReview(request, access, slug) {
  const response = await request.get(api(slug, 'can-review/'), {
    headers: { Authorization: `Bearer ${access}` },
  });
  if (!response.ok()) throw new Error(`GET ${slug} can-review failed: HTTP ${response.status()}`);
  return response.json();
}

/** Posts the customer's review of the destination: { rating, title, body }. Returns it. */
export async function createReview(request, access, slug, review) {
  const response = await request.post(api(slug), {
    headers: { Authorization: `Bearer ${access}` },
    data: review,
  });
  if (!response.ok()) {
    throw new Error(`Reviewing ${slug} failed: HTTP ${response.status()} ${await response.text()}`);
  }
  return response.json();
}
