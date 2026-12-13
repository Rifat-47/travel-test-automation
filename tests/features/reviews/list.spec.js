import { test, expect } from '../../../fixtures/test.js';
import { review, reviewPage, reviewsOf, shownDate } from '../../../data/reviews.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { ReviewsSection } from '../../../pages/destinations/reviews.section.js';
import { REVIEWS, replyWith } from '../../../services/fakeReplies.js';
import { allDestinations } from '../../../services/siteApi.js';

/** Opens a destination's page as a guest, with its reviews replaced by these. */
async function openWithReviews(page, request, reviews) {
  const [{ slug }] = await allDestinations(request);
  await replyWith(page, REVIEWS(slug), reviewPage(reviews));
  await new DestinationDetailsPage(page).open(slug);
  const section = new ReviewsSection(page);
  await section.heading.waitFor();
  return section;
}

test('TRV-12-REV01 No reviews is explained', async ({ page, request }) => {
  const section = await openWithReviews(page, request, []);
  await expect(section.heading).toHaveText('Reviews');
  await expect(section.empty).toBeVisible();
  await expect(section.cards).toHaveCount(0);
});

test('TRV-12-REV02 A review shows who wrote it, the rating and what they wrote', async ({
  page,
  request,
}) => {
  const shown = review({ rating: 4 });
  const section = await openWithReviews(page, request, [shown]);
  const card = section.card(0);
  await expect(card.name).toHaveText(shown.user_name);
  await expect(card.stars).toHaveCount(5);
  expect(await card.rating()).toBe(4);
  await expect(card.date).toHaveText(shownDate(shown.created_at));
  await expect(card.title).toHaveText(shown.title);
  await expect(card.body).toHaveText(shown.body);
  await expect(section.empty).toBeHidden();
});

test('TRV-12-REV03 The heading counts the reviews', async ({ page, request }) => {
  const reviews = reviewsOf(3);
  const section = await openWithReviews(page, request, reviews);
  await expect(section.heading).toHaveText('Reviews (3)');
  await expect(section.cards).toHaveCount(3);
  for (const [i, r] of reviews.entries()) {
    await expect(section.card(i).title).toHaveText(r.title);
  }
});

// Bug 1 in the test case file: only the first twelve reviews show, and the heading counts those.
test('TRV-12-REV04 More than twelve reviews are all counted and shown', async ({
  page,
  request,
}) => {
  const reviews = reviewsOf(13);
  const section = await openWithReviews(page, request, reviews);
  await expect(section.heading).toHaveText('Reviews (13)');
  await expect(section.root.getByText(reviews[12].title, { exact: true })).toBeVisible();
});

test('TRV-12-REV05 A guest is not asked to write a review', async ({ page, request }) => {
  const section = await openWithReviews(page, request, [review()]);
  await expect(section.card(0).title).toBeVisible();
  await expect(section.form).toHaveCount(0);
  await expect(section.notice).toHaveCount(0);
});

test('TRV-12-REV06 A guest cannot change or delete a review', async ({ page, request }) => {
  const section = await openWithReviews(page, request, [review()]);
  const card = section.card(0);
  await expect(card.title).toBeVisible();
  await expect(card.edit).toHaveCount(0);
  await expect(card.delete).toHaveCount(0);
  await expect(card.stars.first()).toBeDisabled();
});
