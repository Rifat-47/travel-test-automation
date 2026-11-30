import { test, expect } from '../../../fixtures/test.js';
import { heartIn, REMOVE, SAVE } from '../../../pages/account/wishlist.page.js';
import { DestinationsPage } from '../../../pages/destinations/destinations.page.js';
import { Navbar } from '../../../pages/layout/navbar.page.js';
import { PHONE } from '../../../data/viewports.js';
import { allDestinations } from '../../../services/siteApi.js';
import { saveByApi } from '../../../services/wishlistApi.js';

const loadsWishlist = (page) =>
  page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/wishlist/' && r.ok());

/** Clicks a card's heart and waits until the server has saved it. */
async function saveCard(page, card) {
  const heart = heartIn(card);
  await expect(heart).toHaveAccessibleName(SAVE);
  const saved = page.waitForResponse((r) => r.request().method() === 'POST' && r.ok());
  await heart.click();
  await saved;
  await expect(heart).toHaveAccessibleName(REMOVE);
}

test('TRV-8-WSH14 No count for an empty wishlist', async ({ page, signedIn }) => {
  const loaded = loadsWishlist(page);
  await signedIn('/');
  await loaded;
  const navbar = new Navbar(page);
  await expect(navbar.wishlist).toBeVisible();
  await expect(navbar.wishlistCount).toHaveCount(0);
});

test('TRV-8-WSH15 The count shows how many are saved', async ({ page, signedIn }) => {
  await signedIn('/');
  const destinations = new DestinationsPage(page);
  await destinations.open();
  for (let i = 0; i < 3; i++) await saveCard(page, destinations.cards.nth(i));
  await expect(new Navbar(page).wishlistCount).toHaveText('3');
});

test('TRV-8-WSH16 More than nine shows 9+', async ({ page, request, signedIn }) => {
  const all = await allDestinations(request);
  expect(all.length).toBeGreaterThan(10);
  // Nine saved beforehand; the tenth is saved on the page.
  const nine = all.slice(0, 9).map((d) => d.slug);
  await signedIn('/', {}, (c) => saveByApi(request, c.access, nine));
  const destinations = new DestinationsPage(page);
  const navbar = new Navbar(page);
  await destinations.open();
  await expect(navbar.wishlistCount).toHaveText('9');
  await saveCard(page, destinations.cards.nth(9));
  await expect(navbar.wishlistCount).toHaveText('9+');
});

test('TRV-8-WSH17 The phone menu shows the count', async ({ page, request, signedIn }) => {
  const slugs = (await allDestinations(request)).slice(0, 2).map((d) => d.slug);
  await page.setViewportSize(PHONE);
  const loaded = loadsWishlist(page);
  await signedIn('/', {}, (c) => saveByApi(request, c.access, slugs));
  await loaded;
  const navbar = new Navbar(page);
  await navbar.phoneMenu.click();
  await expect(navbar.phoneWishlist).toBeVisible();
  await expect(navbar.phoneWishlist).toContainText('My Wishlist');
  await expect(navbar.phoneWishlistCount).toHaveText('2');
});
