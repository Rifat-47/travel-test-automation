import { test, expect } from '../../../fixtures/test.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { ReviewsSection } from '../../../pages/destinations/reviews.section.js';
import { CAN_REVIEW, REVIEWS, failPost, replyWith } from '../../../services/fakeReplies.js';
import { allDestinations } from '../../../services/siteApi.js';

/**
 * Signs in a new customer without a trip and opens a destination with the form showing:
 * the server's answer to "may they review?" is faked to yes. Posting still goes to the server,
 * which refuses the review. Returns { section, posts }: posts counts the reviews sent.
 */
async function openForm({ page, request, signedIn }) {
  const [{ slug }] = await allDestinations(request);
  await replyWith(page, CAN_REVIEW(slug), { can_review: true, reason: null });
  const posts = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && REVIEWS(slug)(new URL(r.url()))) posts.push(r);
  });
  await signedIn(`/destinations/${slug}`);
  await new DestinationDetailsPage(page).heading.waitFor();
  const section = new ReviewsSection(page);
  await section.formHeading.waitFor();
  return { section, posts, slug };
}

test('TRV-12-REV12 Clicking a star lights it and those before it', async ({
  page,
  request,
  signedIn,
}) => {
  const { section } = await openForm({ page, request, signedIn });
  await section.stars.nth(3).click();
  expect(await section.rating()).toBe(4);
  await section.stars.nth(1).click();
  expect(await section.rating()).toBe(2);
});

test('TRV-12-REV13 A review needs a rating', async ({ page, request, signedIn }) => {
  const { section, posts } = await openForm({ page, request, signedIn });
  await section.write({ title: 'Lovely place', body: 'Would go again.' });
  await section.submit.click();
  await expect(section.message('Please select a rating')).toBeVisible();
  await expect(section.title).toHaveValue('Lovely place');
  expect(posts).toHaveLength(0);
});

test('TRV-12-REV14 A review needs a title and some words', async ({ page, request, signedIn }) => {
  const { section, posts } = await openForm({ page, request, signedIn });
  await section.write({ rating: 5 });
  await section.submit.click();
  await expect(section.formError('Title is required')).toBeVisible();
  await expect(section.formError('Review body is required')).toBeVisible();
  expect(posts).toHaveLength(0);
});

test('TRV-12-REV15 The counters follow what is typed', async ({ page, request, signedIn }) => {
  const { section } = await openForm({ page, request, signedIn });
  await section.title.pressSequentially('Sunny');
  await expect(section.titleCount).toHaveText('5/100');
  await section.body.pressSequentially('Great food');
  await expect(section.bodyCount).toHaveText('10/2000');
  await section.title.press('End');
  await section.title.press('Backspace');
  await expect(section.titleCount).toHaveText('4/100');
});

test('TRV-12-REV16 The title stops at 100 characters', async ({ page, request, signedIn }) => {
  const { section } = await openForm({ page, request, signedIn });
  await section.title.fill('t'.repeat(99));
  await expect(section.formError('Maximum 100 characters reached')).toBeHidden();
  await section.title.press('End');
  await section.title.pressSequentially('xyz');
  await expect(section.title).toHaveValue(`${'t'.repeat(99)}x`);
  await expect(section.titleCount).toHaveText('100/100');
  await expect(section.formError('Maximum 100 characters reached')).toBeVisible();
});

test('TRV-12-REV17 The review stops at 2000 characters', async ({ page, request, signedIn }) => {
  const { section } = await openForm({ page, request, signedIn });
  await section.body.fill('b'.repeat(1999));
  await expect(section.formError('Maximum 2000 characters reached')).toBeHidden();
  await section.body.press('End');
  await section.body.pressSequentially('xyz');
  await expect(section.body).toHaveValue(`${'b'.repeat(1999)}x`);
  await expect(section.bodyCount).toHaveText('2000/2000');
  await expect(section.formError('Maximum 2000 characters reached')).toBeVisible();
});

// Bug 2 in the test case file: spaces pass the form, and the server's refusal shows as
// "Failed to submit review".
test('TRV-12-REV18 A title of only spaces is not a title', async ({ page, request, signedIn }) => {
  const { section } = await openForm({ page, request, signedIn });
  await section.write({ rating: 3, title: '   ', body: 'Nice beaches.' });
  await section.submit.click();
  await expect(section.formError('Title is required')).toBeVisible();
});

test("TRV-12-REV19 The server's reason for refusing a review is shown", async ({
  page,
  request,
  signedIn,
}) => {
  const { section, posts } = await openForm({ page, request, signedIn });
  await section.write({ rating: 5, title: 'Lovely place', body: 'Would go again.' });
  await section.submit.click();
  await expect(
    section.message('You can only review a destination after completing a booking there.'),
  ).toBeVisible();
  expect(posts).toHaveLength(1);
  await expect(section.title).toHaveValue('Lovely place');
});

test('TRV-12-REV20 A failure to post keeps what was written', async ({
  page,
  request,
  signedIn,
}) => {
  const [{ slug }] = await allDestinations(request);
  await failPost(page, REVIEWS(slug));
  const { section } = await openForm({ page, request, signedIn });
  await section.write({ rating: 4, title: 'Lovely place', body: 'Would go again.' });
  await section.submit.click();
  await expect(section.message('Failed to submit review')).toBeVisible();
  expect(await section.rating()).toBe(4);
  await expect(section.title).toHaveValue('Lovely place');
  await expect(section.body).toHaveValue('Would go again.');
  await expect(section.submit).toBeEnabled();
});
