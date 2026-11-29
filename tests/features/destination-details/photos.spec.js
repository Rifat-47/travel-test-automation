import { test, expect } from '../../../fixtures/test.js';
import {
  CHOSEN,
  DestinationDetailsPage,
} from '../../../pages/destinations/destination-details.page.js';
import { changeReply, DESTINATION } from '../../../services/fakeReplies.js';
import { destinationWhere } from '../../../services/siteApi.js';

/** Opens a destination with at least three gallery photos; returns the page and its photos. */
async function openGallery(page, request) {
  const destination = await destinationWhere(
    request,
    'with three or more gallery photos',
    (d) => d.gallery.length >= 3,
  );
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  return { details, destination, photos: destination.gallery };
}

/** The caption the photo shows: its own, or none (an empty list of texts). */
const captionOf = (photo) => [photo.caption].filter(Boolean);

test('TRV-7-DET15 A destination without gallery photos shows its main photo', async ({
  page,
  request,
}) => {
  const destination = await destinationWhere(request, 'at all');
  await changeReply(page, DESTINATION(destination.slug), (d) => ({ ...d, gallery: [] }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.photo).toHaveAttribute('src', destination.img);
  await expect(details.thumbnails).toHaveCount(0);
  await expect(details.dots).toHaveCount(0);
  await expect(details.nextPhoto).toHaveCount(0);
  await expect(details.previousPhoto).toHaveCount(0);
});

test('TRV-7-DET16 The gallery starts with the main photo', async ({ page, request }) => {
  const { details, destination, photos } = await openGallery(page, request);
  expect(photos[0].image).toBe(destination.img);
  await expect(details.photo).toHaveAttribute('src', destination.img);
  await expect(details.thumbnails).toHaveCount(photos.length);
  await expect(details.dots).toHaveCount(photos.length);
  const thumbnailSources = await details.thumbnails
    .locator('img')
    .evaluateAll((images) => images.map((i) => i.getAttribute('src')));
  expect(thumbnailSources).toEqual(photos.map((p) => p.image));
});

test('TRV-7-DET17 A thumbnail shows its photo', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  await details.thumbnails.nth(2).click();
  await expect(details.photo).toHaveAttribute('src', photos[2].image);
  await expect(details.photoCaption).toHaveText(captionOf(photos[2]));
  await expect(details.thumbnails.nth(2)).toHaveClass(CHOSEN.thumbnail);
  await expect(details.thumbnails.nth(0)).not.toHaveClass(CHOSEN.thumbnail);
  await expect(details.dots.nth(2)).toHaveClass(CHOSEN.dot);
});

test('TRV-7-DET18 Next and Previous move through the photos', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  await details.photo.hover();
  await details.nextPhoto.click();
  await expect(details.photo).toHaveAttribute('src', photos[1].image);
  await details.previousPhoto.click();
  await expect(details.photo).toHaveAttribute('src', photos[0].image);
});

test('TRV-7-DET19 The photos wrap around', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  await details.photo.hover();
  await details.previousPhoto.click();
  await expect(details.photo).toHaveAttribute('src', photos.at(-1).image);
  await details.nextPhoto.click();
  await expect(details.photo).toHaveAttribute('src', photos[0].image);
});

test('TRV-7-DET20 A dot shows its photo', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  await details.dots.last().click();
  await expect(details.photo).toHaveAttribute('src', photos.at(-1).image);
  await expect(details.dots.last()).toHaveClass(CHOSEN.dot);
});

test('TRV-7-DET21 Clicking the photo opens it full screen', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  await details.thumbnails.nth(1).click();
  await details.photo.click();
  await expect(details.fullscreen).toBeVisible();
  await expect(details.fullscreenPhoto).toHaveAttribute('src', photos[1].image);
  await expect(details.fullscreenCount).toHaveText(`2 / ${photos.length}`);
  await expect(details.fullscreenClose).toBeVisible();
  await expect(details.fullscreenPrevious).toBeVisible();
  await expect(details.fullscreenNext).toBeVisible();
  await expect(details.fullscreenThumbnails).toHaveCount(photos.length);
});

test('TRV-7-DET22 The expand button opens the full-screen view', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  await details.photo.hover();
  await details.openFullscreen.click();
  await expect(details.fullscreenPhoto).toHaveAttribute('src', photos[0].image);
  await expect(details.fullscreenCount).toHaveText(`1 / ${photos.length}`);
});

test('TRV-7-DET23 The full-screen view moves through the photos', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  const n = photos.length;
  await details.photo.click();
  await details.fullscreenNext.click();
  await expect(details.fullscreenCount).toHaveText(`2 / ${n}`);
  await expect(details.fullscreenPhoto).toHaveAttribute('src', photos[1].image);
  await details.fullscreenPrevious.click();
  await expect(details.fullscreenCount).toHaveText(`1 / ${n}`);
  await details.fullscreenThumbnails.last().click();
  await expect(details.fullscreenCount).toHaveText(`${n} / ${n}`);
  await expect(details.fullscreenPhoto).toHaveAttribute('src', photos.at(-1).image);
});

test('TRV-7-DET24 The full-screen view works by keyboard', async ({ page, request }) => {
  const { details, photos } = await openGallery(page, request);
  const n = photos.length;
  await details.photo.click();
  await expect(details.fullscreenCount).toHaveText(`1 / ${n}`);
  await page.keyboard.press('ArrowRight');
  await expect(details.fullscreenCount).toHaveText(`2 / ${n}`);
  await page.keyboard.press('ArrowLeft');
  await expect(details.fullscreenCount).toHaveText(`1 / ${n}`);
  await page.keyboard.press('Escape');
  await expect(details.fullscreen).toBeHidden();
});

test('TRV-7-DET25 The full-screen view closes', async ({ page, request }) => {
  const { details } = await openGallery(page, request);
  await details.photo.click();
  await details.fullscreenClose.click();
  await expect(details.fullscreen).toBeHidden();

  await details.photo.click();
  await details.fullscreenPhoto.click();
  await expect(details.fullscreen).toBeVisible();
  // The dark area outside the photo, near the top edge, away from the buttons.
  await details.fullscreen.click({ position: { x: 300, y: 40 } });
  await expect(details.fullscreen).toBeHidden();
});

test('TRV-7-DET26 The page does not scroll behind the full-screen view', async ({
  page,
  request,
}) => {
  const { details } = await openGallery(page, request);
  await details.photo.click();
  await expect(details.fullscreen).toBeVisible();
  const before = await page.evaluate(() => globalThis.scrollY);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => globalThis.scrollY)).toBe(before);
  await details.fullscreenClose.click();
  await expect(details.fullscreen).toBeHidden();
  await page.mouse.move(10, 400);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => globalThis.scrollY)).toBeGreaterThan(before);
});
