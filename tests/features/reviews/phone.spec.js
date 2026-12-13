import { test, expect } from '../../../fixtures/test.js';
import { review, reviewPage } from '../../../data/reviews.js';
import { PHONE } from '../../../data/viewports.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { ReviewsSection } from '../../../pages/destinations/reviews.section.js';
import { CAN_REVIEW, REVIEWS, replyWith } from '../../../services/fakeReplies.js';
import { allDestinations } from '../../../services/siteApi.js';

test.use({ viewport: PHONE, hasTouch: true });

const sides = (locator) =>
  locator.evaluate((e) => {
    const { left, right } = e.getBoundingClientRect();
    return { left, right };
  });

test('TRV-12-REV29 The reviews and the form fit a phone', async ({ page, request, signedIn }) => {
  const [{ slug }] = await allDestinations(request);
  await replyWith(page, CAN_REVIEW(slug), { can_review: true, reason: null });
  await replyWith(page, REVIEWS(slug), reviewPage([review({ body: 'Lovely. '.repeat(60) })]));
  await signedIn(`/destinations/${slug}`);
  await new DestinationDetailsPage(page).heading.waitFor();
  const section = new ReviewsSection(page);
  await section.form.scrollIntoViewIfNeeded();
  for (const part of [section.form, section.card(0).root]) {
    const { left, right } = await sides(part);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(PHONE.width);
  }
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(PHONE.width);
});
