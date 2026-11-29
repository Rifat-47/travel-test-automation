import { test, expect } from '../../../fixtures/test.js';
import { PHONE } from '../../../data/viewports.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import {
  allDestinations,
  destinationWhere,
  relatedDestinations,
} from '../../../services/siteApi.js';

test.use({ viewport: PHONE, hasTouch: true });

/** Opens a destination with gallery photos and related destinations. */
async function openOnPhone(page, request) {
  const destination = await destinationWhere(
    request,
    'with three or more gallery photos',
    (d) => d.gallery.length >= 3,
  );
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  return { details, destination, photos: destination.gallery };
}

/** The first destination with two or more related destinations, and those destinations. */
async function withTwoRelated(request) {
  for (const { slug } of await allDestinations(request)) {
    const related = await relatedDestinations(request, slug);
    if (related.length >= 2) return { destination: { slug }, related };
  }
  throw new Error('No destination has two or more related destinations');
}

const topOf = async (locator) => (await locator.boundingBox()).y;

test('TRV-7-DET67 The page fits a phone', async ({ page, request }) => {
  const { details } = await openOnPhone(page, request);
  const order = [
    details.photo,
    details.heading,
    details.description,
    details.plansHeading,
    details.signInPrompt,
  ];
  const tops = [];
  for (const part of order) {
    tops.push(await part.evaluate((e) => e.getBoundingClientRect().top + globalThis.scrollY));
  }
  expect(tops).toEqual(tops.toSorted((a, b) => a - b));
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(PHONE.width);
});

test('TRV-7-DET68 Photos change with a swipe', async ({ page, request }) => {
  const { details, photos } = await openOnPhone(page, request);
  await details.swipe(details.photo, -120);
  await expect(details.photo).toHaveAttribute('src', photos[1].image);
  await details.swipe(details.photo, 120);
  await expect(details.photo).toHaveAttribute('src', photos[0].image);
});

test('TRV-7-DET69 The full-screen view works by swiping', async ({ page, request }) => {
  const { details, photos } = await openOnPhone(page, request);
  await details.photo.tap();
  await expect(details.fullscreenCount).toHaveText(`1 / ${photos.length}`);
  await details.swipe(details.fullscreenPhoto, -120);
  await expect(details.fullscreenCount).toHaveText(`2 / ${photos.length}`);
  await expect(details.swipeHint).toBeVisible();
  await expect(details.fullscreenPrevious).toBeHidden();
  await expect(details.fullscreenNext).toBeHidden();
});

test('TRV-7-DET70 Related destinations scroll sideways', async ({ page, request }) => {
  const { destination, related } = await withTwoRelated(request);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await details.relatedRow.scrollIntoViewIfNeeded();
  await expect(details.relatedRowCards).toHaveCount(related.length);
  await expect(details.relatedGridCards.first()).toBeHidden();
  const [a, b] = [details.relatedRowCards.nth(0), details.relatedRowCards.nth(1)];
  expect(await topOf(b)).toBeCloseTo(await topOf(a), 0);
  await details.relatedRow.evaluate((row) => row.scrollBy({ left: 300, behavior: 'instant' }));
  await expect.poll(() => details.relatedRow.evaluate((row) => row.scrollLeft)).toBeGreaterThan(0);
});
