// Shared start for the review tests: a new customer, with a finished trip where the test needs one.
import { randomInt, randomUUID } from 'node:crypto';
import { daysFromToday, isoDate } from '../../../data/departures.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { createBooking } from '../../../services/bookingsApi.js';
import { createReview } from '../../../services/reviewsApi.js';
import { bookablePlans, departures as departuresOf } from '../../../services/siteApi.js';

/** A name no other customer has, so the customer's review can be found in the list. */
export const reviewerName = () => ({
  firstName: 'Reviewer',
  lastName: randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase(),
});

/** The name a review shows for this customer. */
export const nameOf = (customer) => `${customer.firstName} ${customer.lastName}`;

/** A bookable plan of another destination than this one, for a trip elsewhere. */
async function planElsewhere(request, slug) {
  const plans = await bookablePlans(request);
  const found = plans.find((p) => p.destination.slug !== slug);
  if (!found) throw new Error('No other destination can be booked');
  return found;
}

/**
 * Gives the customer a finished trip: books a departure made for it far ahead, moves that
 * departure into the past and marks the booking completed in the admin, which emails the
 * customer "Booking Completed". Returns { destination, plan, departure, booking }.
 */
export async function finishTrip(
  { request, djangoAdmin, departures, madeBookings },
  access,
  { destination: chosen, notAt } = {},
) {
  const { destination, plan } = chosen
    ? { destination: chosen, plan: chosen.tour_plans[0] }
    : notAt
      ? await planElsewhere(request, notAt)
      : (await bookablePlans(request))[0];
  // Dates no other test is likely to take for the same plan, which allows only one a day.
  const id = await departures.create(plan, isoDate(daysFromToday(700 + randomInt(300))));
  const departure = (await departuresOf(request, destination.slug, plan.id)).find(
    (d) => d.id === id,
  );
  const booking = await createBooking(request, access, { departure });
  madeBookings.push(booking.id);
  const admin = await djangoAdmin();
  await admin.moveDeparture(id, isoDate(daysFromToday(-(60 + randomInt(300)))));
  await admin.setBookingStatus(booking.id, 'completed');
  return { destination, plan, departure, booking };
}

/**
 * Signs in a new customer with a unique name and opens the page of a destination they can
 * review: their trip there has ended. Returns { details, customer, destination }.
 */
export async function startReviewer(fixtures) {
  const { page, signedIn } = fixtures;
  let trip;
  const customer = await signedIn('/', reviewerName(), async ({ access }) => {
    trip = await finishTrip(fixtures, access);
  });
  const details = new DestinationDetailsPage(page);
  await details.open(trip.destination.slug);
  return { details, customer, destination: trip.destination };
}

/**
 * As startReviewer, with the customer's review of the destination already posted:
 * { rating, title, body }. Returns { details, customer, destination, review }.
 */
export async function startWithReview(fixtures, wanted = {}) {
  const { page, request, signedIn, madeReviews } = fixtures;
  let trip;
  let review;
  const customer = await signedIn('/', reviewerName(), async ({ access }) => {
    trip = await finishTrip(fixtures, access);
    review = await createReview(request, access, trip.destination.slug, {
      rating: 4,
      title: 'A trip worth taking',
      body: 'Well planned days and a friendly guide.',
      ...wanted,
    });
    madeReviews.push(review.id);
  });
  const details = new DestinationDetailsPage(page);
  await details.open(trip.destination.slug);
  return { details, customer, destination: trip.destination, review };
}
