import { test, expect } from '../../../fixtures/test.js';
import { PHONE } from '../../../data/viewports.js';
import {
  filledHeart,
  heartIn,
  REMOVE,
  wishlistMessages,
  WishlistPage,
} from '../../../pages/account/wishlist.page.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { Navbar, pageAddress } from '../../../pages/layout/navbar.page.js';
import { destinationCard } from '../../../pages/home/home.page.js';
import { failReply, WISHLIST } from '../../../services/fakeReplies.js';
import { allDestinations, siteSettings } from '../../../services/siteApi.js';
import { saveByApi } from '../../../services/wishlistApi.js';

/** The address names of the newest destinations. */
async function newest(request, count) {
  return (await allDestinations(request)).slice(0, count).map((d) => d.slug);
}

/** Signs in a new customer with these destinations saved, in this order, and opens My Wishlist. */
async function wishlistWith(page, request, signedIn, slugs) {
  await signedIn('/', {}, (c) => saveByApi(request, c.access, slugs));
  const wishlist = new WishlistPage(page);
  await wishlist.open();
  return wishlist;
}

const hrefs = (cards) => cards.evaluateAll((links) => links.map((a) => a.getAttribute('href')));

test('TRV-8-WSH18 An empty wishlist is explained', async ({ page, request, signedIn }) => {
  const wishlist = await wishlistWith(page, request, signedIn, []);
  await expect(wishlist.heading).toBeVisible();
  await expect(wishlist.savedCount).toHaveText('0 saved destinations');
  await expect(wishlist.emptyHeading).toBeVisible();
  await expect(wishlist.emptyText).toBeVisible();
  await expect(wishlist.browse).toBeVisible();
  await expect(wishlist.cards).toHaveCount(0);
});

test('TRV-8-WSH19 Browse Destinations opens Destinations', async ({ page, request, signedIn }) => {
  const wishlist = await wishlistWith(page, request, signedIn, []);
  await wishlist.browse.click();
  await expect(page).toHaveURL(pageAddress('/destinations'));
});

test('TRV-8-WSH20 Saved destinations are listed, newest saved first', async ({
  page,
  request,
  signedIn,
}) => {
  const [a, b, c] = await newest(request, 3);
  const wishlist = await wishlistWith(page, request, signedIn, [a, b, c]);
  await expect(wishlist.savedCount).toHaveText('3 saved destinations');
  await expect
    .poll(() => hrefs(wishlist.cards))
    .toEqual([c, b, a].map((slug) => `/destinations/${slug}`));
});

test('TRV-8-WSH21 One saved destination is counted in the singular', async ({
  page,
  request,
  signedIn,
}) => {
  const wishlist = await wishlistWith(page, request, signedIn, await newest(request, 1));
  await expect(wishlist.savedCount).toHaveText('1 saved destination');
});

test("TRV-8-WSH22 The cards show the destinations' details", async ({
  page,
  request,
  signedIn,
}) => {
  const settings = await siteSettings(request);
  const destination = (await allDestinations(request)).find(
    (d) => d.img && d.category && d.demo && d.starting_price != null,
  );
  expect(destination, 'a destination with a photo, category, tagline and price').toBeDefined();
  const wishlist = await wishlistWith(page, request, signedIn, [destination.slug]);
  const card = wishlist.cards.first();
  const parts = destinationCard(card);
  const price = `${settings.currency_symbol}${Number(destination.starting_price).toLocaleString('en-US')}`;

  await expect(parts.picture).toBeVisible();
  await expect(parts.picture).toHaveAttribute('alt', destination.name);
  await expect(parts.picture).toHaveAttribute('src', destination.img);
  await expect(parts.name).toHaveText(destination.name);
  await expect(card.getByText(`📍 ${destination.country}`, { exact: true })).toBeVisible();
  await expect(card.getByText(destination.category.name, { exact: true })).toBeVisible();
  await expect(card.getByText(destination.demo, { exact: true })).toBeVisible();
  await expect(card).toContainText(`From ${price}`);
  await expect(heartIn(card)).toHaveAccessibleName(REMOVE);
  await expect(filledHeart(heartIn(card))).toBeVisible();
});

test('TRV-8-WSH23 A card opens its destination', async ({ page, request, signedIn }) => {
  const [slug] = await newest(request, 1);
  const wishlist = await wishlistWith(page, request, signedIn, [slug]);
  await destinationCard(wishlist.cards.first()).name.click();
  await expect(page).toHaveURL(`/destinations/${slug}`);
  const details = new DestinationDetailsPage(page);
  await expect(details.heart).toHaveAccessibleName(REMOVE);
  await expect(filledHeart(details.heart)).toBeVisible();
});

test('TRV-8-WSH24 Removing a card takes it off the list', async ({ page, request, signedIn }) => {
  const [a, b] = await newest(request, 2);
  const wishlist = await wishlistWith(page, request, signedIn, [a, b]);
  await expect(wishlist.cards).toHaveCount(2);
  await heartIn(wishlist.cards.first()).click();
  await expect(wishlistMessages(page).removed).toBeVisible();
  await expect(wishlist.cards).toHaveCount(1);
  await expect(wishlist.cards).toHaveAttribute('href', `/destinations/${a}`);
  await expect(wishlist.savedCount).toHaveText('1 saved destination');
  await expect(new Navbar(page).wishlistCount).toHaveText('1');
});

test('TRV-8-WSH25 Removing the last card shows the empty wishlist', async ({
  page,
  request,
  signedIn,
}) => {
  const wishlist = await wishlistWith(page, request, signedIn, await newest(request, 1));
  await heartIn(wishlist.cards.first()).click();
  await expect(wishlist.savedCount).toHaveText('0 saved destinations');
  await expect(wishlist.emptyHeading).toBeVisible();
  await expect(wishlist.cards).toHaveCount(0);
});

// Bug 1 in the test case file.
test('TRV-8-WSH26 A failure to load is reported', async ({ page, request, signedIn }) => {
  await failReply(page, WISHLIST);
  const wishlist = await wishlistWith(page, request, signedIn, await newest(request, 1));
  await expect(wishlist.loadError).toBeVisible();
  await expect(wishlist.emptyHeading).toHaveCount(0);
});

test('TRV-8-WSH27 The wishlist fits a phone', async ({ page, request, signedIn }) => {
  await page.setViewportSize(PHONE);
  const wishlist = await wishlistWith(page, request, signedIn, await newest(request, 2));
  await expect(wishlist.cards).toHaveCount(2);
  const [first, second] = await wishlist.cards.evaluateAll((cards) =>
    cards.map((c) => c.getBoundingClientRect().toJSON()),
  );
  expect(second.top).toBeGreaterThanOrEqual(first.bottom);
  expect(second.left).toBe(first.left);
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(PHONE.width);
});
