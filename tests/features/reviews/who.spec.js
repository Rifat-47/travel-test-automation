import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { ReviewsSection } from '../../../pages/destinations/reviews.section.js';
import { createBooking } from '../../../services/bookingsApi.js';
import { bookable } from '../../../services/siteApi.js';
import { finishTrip, startReviewer } from './start.js';

/** A date as the notice shows it: December 20, 2026. */
const noticeDate = (date) =>
  date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

test('TRV-12-REV07 A customer without a trip there is told who can review', async ({
  page,
  request,
  signedIn,
}) => {
  const { destination } = await bookable(request);
  await signedIn(`/destinations/${destination.slug}`);
  const section = new ReviewsSection(page);
  await expect(section.verifiedNotice).toBeVisible();
  await expect(section.verifiedNotice).toContainText(
    'Book this destination and complete your trip to share your experience.',
  );
  await expect(section.viewTourPlans).toBeVisible();
  await expect(section.form).toHaveCount(0);
});

test('TRV-12-REV08 View tour plans goes to the plans', async ({ page, request, signedIn }) => {
  const { destination } = await bookable(request);
  await signedIn(`/destinations/${destination.slug}`);
  const section = new ReviewsSection(page);
  const details = new DestinationDetailsPage(page);
  await section.viewTourPlans.click();
  await expect(page).toHaveURL(/#tour-plans$/);
  await expect(details.plansHeading).toBeInViewport();
});

test('TRV-12-REV09 A customer whose trip is still ahead is told when they can review', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { destination, plan, departure } = await bookable(request);
  await signedIn(`/destinations/${destination.slug}`, {}, async ({ access }) => {
    madeBookings.push((await createBooking(request, access, { departure })).id);
  });
  const tripEnds = new Date(`${departure.date}T00:00:00`);
  tripEnds.setDate(tripEnds.getDate() + plan.duration_days);
  const section = new ReviewsSection(page);
  await expect(section.bookedNotice).toBeVisible();
  await expect(section.bookedNotice).toContainText(
    `You can leave a review after your trip ends on ${noticeDate(tripEnds)}.`,
  );
  await expect(section.form).toHaveCount(0);
});

test('TRV-12-REV10 A customer whose trip there has ended can write a review', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings };
  await startReviewer(fixtures);
  const section = new ReviewsSection(page);
  await expect(section.formHeading).toBeVisible();
  await expect(section.stars).toHaveCount(5);
  expect(await section.rating()).toBe(0);
  await expect(section.title).toBeEmpty();
  await expect(section.body).toBeEmpty();
  await expect(section.titleCount).toHaveText('0/100');
  await expect(section.bodyCount).toHaveText('0/2000');
  await expect(section.submit).toHaveText('Submit Review');
  await expect(section.notice).toHaveCount(0);
});

test('TRV-12-REV11 A trip to another destination does not count', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
}) => {
  const { destination } = await bookable(request);
  await signedIn('/', {}, async ({ access }) => {
    await finishTrip({ request, djangoAdmin, departures, madeBookings }, access, {
      notAt: destination.slug,
    });
  });
  await new DestinationDetailsPage(page).open(destination.slug);
  const section = new ReviewsSection(page);
  await expect(section.verifiedNotice).toBeVisible();
  await expect(section.form).toHaveCount(0);
});
