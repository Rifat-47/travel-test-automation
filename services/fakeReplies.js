// Fakes the site's replies in one page, for states the site does not have
// (no posts, a destination with reviews, a server failure). Nothing is changed on the server.

const API = '/api/v1/';

const isApi =
  (path, params = {}) =>
  (url) =>
    url.pathname === `${API}${path}` &&
    Object.entries(params).every(([key, value]) => url.searchParams.get(key) === value);

/** The request Home makes for its featured destinations. */
export const FEATURED = isApi('destinations/', { featured: 'true' });
export const SETTINGS = isApi('core/settings/');
export const HOME_FEATURES = isApi('core/home-features/');
export const POSTS = isApi('blog/posts/');

/** Lets the real reply through, after passing its JSON body through change(). */
export function changeReply(page, request, change) {
  return page.route(request, async (route) => {
    try {
      const response = await route.fetch();
      await route.fulfill({ response, json: change(await response.json()) });
    } catch (error) {
      // A reply still on its way when the test ends is dropped with the page.
      if (!page.isClosed()) throw error;
    }
  });
}

/** Answers with this JSON body instead of asking the server. */
export function replyWith(page, request, json) {
  return page.route(request, (route) => route.fulfill({ json }));
}

/** Answers as a failing server would. */
export function failReply(page, request) {
  return page.route(request, (route) =>
    route.fulfill({ status: 500, contentType: 'text/html', body: '<h1>Server Error (500)</h1>' }),
  );
}

/** An empty page of results. */
export const NO_RESULTS = { count: 0, next: null, previous: null, results: [] };

/** The request Destinations makes for its list (any filters). */
export const DESTINATION_LIST = isApi('destinations/');

/** Answers the list request with these destinations, twelve to a page, as the server pages them. */
export function replyWithPages(page, request, destinations, pageSize = 12) {
  return page.route(request, (route) => {
    const number = Number(new URL(route.request().url()).searchParams.get('page') || '1');
    const results = destinations.slice((number - 1) * pageSize, number * pageSize);
    return route.fulfill({
      json: { count: destinations.length, next: null, previous: null, results },
    });
  });
}

/** The request a destination's page makes for its details. */
export const DESTINATION = (slug) => isApi(`destinations/${slug}/`);

/** The request for a destination's "You might also like" cards. */
export const RELATED = (slug) => isApi(`destinations/${slug}/related/`);

/** The request the booking panel makes for a plan's departures. */
export const DEPARTURES = (slug, planId) =>
  isApi(`destinations/${slug}/plans/${planId}/departures/`);

/** The request for the signed-in customer's wishlist. */
export const WISHLIST = isApi('wishlist/');

/** The request that saves or removes one destination in the wishlist. */
export const WISHLIST_ITEM = (slug) => isApi(`wishlist/${slug}/`);

/** The request that makes a booking (and lists the customer's bookings). */
export const BOOKINGS = isApi('bookings/');

/** Answers only the requests with this method that match, with this status and JSON body. */
export function replyToMethod(page, request, method, status, json) {
  return page.route(request, (route) =>
    route.request().method() === method ? route.fulfill({ status, json }) : route.fallback(),
  );
}

/** Fails only the requests with this method that match, as a failing server would. */
export function failMethod(page, request, method) {
  return page.route(request, (route) =>
    route.request().method() === method
      ? route.fulfill({
          status: 500,
          contentType: 'text/html',
          body: '<h1>Server Error (500)</h1>',
        })
      : route.fallback(),
  );
}

/** Answers only the POST requests that match with this status and JSON body; others go through. */
export const replyToPost = (page, request, status, json) =>
  replyToMethod(page, request, 'POST', status, json);

/** Fails only the POST requests that match, as a failing server would. */
export const failPost = (page, request) => failMethod(page, request, 'POST');

/** The request the payment page makes for one booking. */
export const BOOKING = (id) => isApi(`bookings/${id}/`);

/** The request for the payment methods the site offers. */
export const PAYMENT_CONFIG = isApi('payments/config/');

/** The request that starts a payment for a booking. */
export const PAYMENT_START = isApi('payments/initiate/');

/** Drops the first matching request as a lost connection would; later ones go through. */
export function dropOnce(page, request) {
  return page.route(request, (route) => route.abort('internetdisconnected'), { times: 1 });
}

/** The request a payment result page makes for one payment. */
export const PAYMENT = (id) => isApi(`payments/${id}/`);

/** The request that cancels a paid booking and refunds it. */
export const PAYMENT_CANCEL = (bookingId) => isApi(`payments/cancel/${bookingId}/`);

/** The request that changes a booking's date, plan or guests. */
export const BOOKING_MODIFY = (id) => isApi(`bookings/${id}/modify/`);

/** The request for a destination's reviews (the list, and posting one). */
export const REVIEWS = (slug) => isApi(`destinations/${slug}/reviews/`);

/** The request asking whether the signed-in customer may review a destination. */
export const CAN_REVIEW = (slug) => isApi(`destinations/${slug}/reviews/can-review/`);

/** The request that reads and saves the customer's profile (details and picture). */
export const PROFILE = isApi('auth/profile/');

/** The request that changes the customer's password. */
export const PASSWORD_CHANGE = isApi('auth/password/change/');
