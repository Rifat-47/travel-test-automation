import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { review, reviewPage } from '../../../data/reviews.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { ReviewsSection } from '../../../pages/destinations/reviews.section.js';
import { REVIEWS, replyWith } from '../../../services/fakeReplies.js';
import { allDestinations } from '../../../services/siteApi.js';
import { nameOf, startWithReview } from './start.js';

/** Starts with the customer's own review posted; returns its card too. */
async function startOwn({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
  madeReviews,
}) {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings, madeReviews };
  const started = await startWithReview(fixtures);
  const section = new ReviewsSection(page);
  await section.cardBy(nameOf(started.customer)).title.waitFor();
  // By its place in the list: the name is not shown while the review is being changed.
  const names = await section.cards.locator('p.font-semibold').allTextContents();
  const card = section.card(names.indexOf(nameOf(started.customer)));
  return { ...started, section, card };
}

test('TRV-12-REV23 A customer can change or delete their own review', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
  madeReviews,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings, madeReviews };
  const { section, card, review: posted } = await startOwn(fixtures);
  await expect(card.title).toHaveText(posted.title);
  await expect(card.edit).toBeVisible();
  await expect(card.delete).toBeVisible();
  await expect(section.form).toHaveCount(0);
  await expect(section.notice).toHaveCount(0);
});

test('TRV-12-REV24 Changing a review saves the new rating and words', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
  madeReviews,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings, madeReviews };
  const { section, card, review: posted } = await startOwn(fixtures);
  await card.edit.click();
  expect(await card.rating()).toBe(posted.rating);
  await expect(card.titleBox).toHaveValue(posted.title);
  await expect(card.bodyBox).toHaveValue(posted.body);
  await card.rate(2);
  await card.titleBox.fill('Not as good the second time');
  await card.bodyBox.fill('The hotel had changed hands.');
  await card.save.click();
  await expect(section.message('Review updated!')).toBeVisible();
  await expect(card.titleBox).toHaveCount(0);
  await expect(card.title).toHaveText('Not as good the second time');
  await expect.poll(() => card.rating()).toBe(2);
  await expect(card.body).toHaveText('The hotel had changed hands.');
  await page.reload();
  await expect(card.title).toHaveText('Not as good the second time');
});

// Bug 3 in the test case file: the changes given up come back when Edit is clicked again.
test('TRV-12-REV25 Cancel gives up the changes', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
  madeReviews,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings, madeReviews };
  const { card, review: posted } = await startOwn(fixtures);
  await card.edit.click();
  await card.rate(1);
  await card.titleBox.fill('Changed my mind');
  await card.cancel.click();
  await expect(card.title).toHaveText(posted.title);
  expect(await card.rating()).toBe(posted.rating);
  await card.edit.click();
  await expect(card.titleBox).toHaveValue(posted.title);
  expect(await card.rating()).toBe(posted.rating);
});

test('TRV-12-REV26 A changed review needs a title', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
  madeReviews,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings, madeReviews };
  const { section, card, review: posted } = await startOwn(fixtures);
  await card.edit.click();
  await card.titleBox.fill('');
  await card.save.click();
  await expect(section.message('Update failed')).toBeVisible();
  await page.reload();
  await expect(card.title).toHaveText(posted.title);
});

test('TRV-12-REV27 Deleting a review removes it and brings back the form', async ({
  page,
  request,
  signedIn,
  djangoAdmin,
  departures,
  madeBookings,
  madeReviews,
}) => {
  const fixtures = { page, request, signedIn, djangoAdmin, departures, madeBookings, madeReviews };
  const { section, card } = await startOwn(fixtures);
  await card.delete.click();
  await expect(section.message('Review deleted')).toBeVisible();
  await expect(card.root).toHaveCount(0);
  await expect(section.formHeading).toBeVisible();
  await page.reload();
  await section.formHeading.waitFor();
  await expect(card.root).toHaveCount(0);
});

test("TRV-12-REV28 A customer cannot change another customer's review", async ({
  page,
  request,
  signedIn,
}) => {
  const [{ slug }] = await allDestinations(request);
  await replyWith(page, REVIEWS(slug), reviewPage([review()]));
  await signedIn(`/destinations/${slug}`);
  await new DestinationDetailsPage(page).heading.waitFor();
  const card = new ReviewsSection(page).card(0);
  await expect(card.title).toBeVisible();
  await expect(card.edit).toHaveCount(0);
  await expect(card.delete).toHaveCount(0);
});
