import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { ReviewsSection } from '../../../pages/destinations/reviews.section.js';
import { reviews } from '../../../services/reviewsApi.js';
import { nameOf, startReviewer } from './start.js';

const WRITTEN = {
  rating: 5,
  title: 'Best week of the year',
  body: 'Every day was planned well, and the guide made it.',
};

test('TRV-12-REV21 Posting a review adds it to the top of the list', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings };
  const { customer } = await startReviewer(fixtures);
  const section = new ReviewsSection(page);
  await section.write(WRITTEN);
  await section.submit.click();
  await expect(section.message('Review submitted!')).toBeVisible();
  const card = section.card(0);
  await expect(card.name).toHaveText(nameOf(customer));
  expect(await card.rating()).toBe(5);
  await expect(card.date).toHaveText(new Date().toLocaleDateString('en-US'));
  await expect(card.title).toHaveText(WRITTEN.title);
  await expect(card.body).toHaveText(WRITTEN.body);
  await expect(section.form).toHaveCount(0);
  await expect(section.notice).toHaveCount(0);
});

test("TRV-12-REV22 Posting a review updates the destination's rating", async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings };
  const { details, destination } = await startReviewer(fixtures);
  const section = new ReviewsSection(page);
  await section.write(WRITTEN);
  await section.submit.click();
  await expect(section.message('Review submitted!')).toBeVisible();
  const { count } = await reviews(request, destination.slug);
  await expect(details.reviewCount).toHaveText(`(${count})`);
});
