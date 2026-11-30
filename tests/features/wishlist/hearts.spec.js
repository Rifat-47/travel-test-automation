import { test, expect } from '../../../fixtures/test.js';
import {
  cardFor,
  filledHeart,
  heartIn,
  REMOVE,
  SAVE,
  wishlistMessages,
} from '../../../pages/account/wishlist.page.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { DestinationsPage } from '../../../pages/destinations/destinations.page.js';
import { HomePage } from '../../../pages/home/home.page.js';
import { Navbar } from '../../../pages/layout/navbar.page.js';
import { failReply, WISHLIST_ITEM } from '../../../services/fakeReplies.js';
import { allDestinations, destinationWhere, siteSettings } from '../../../services/siteApi.js';
import { saveByApi } from '../../../services/wishlistApi.js';

/** The newest destination: first on Destinations. */
async function firstDestination(request) {
  const [first] = await allDestinations(request);
  return first;
}

/** Signs in a new customer with these destinations saved, and opens Destinations. */
async function onDestinations(page, request, signedIn, slugs = []) {
  await signedIn('/', {}, (c) => saveByApi(request, c.access, slugs));
  const destinations = new DestinationsPage(page);
  await destinations.open();
  return destinations;
}

test('TRV-8-WSH01 Guests see no hearts', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const destinations = new DestinationsPage(page);
  await destinations.open();
  await expect(destinations.cards.first()).toBeVisible();
  await expect(heartIn(page)).toHaveCount(0);

  const home = new HomePage(page);
  await home.open();
  const { cards } = home.featured(settings.home_featured_heading);
  await expect(cards.first()).toBeVisible();
  await expect(heartIn(page)).toHaveCount(0);

  const details = new DestinationDetailsPage(page);
  await details.open((await firstDestination(request)).slug);
  await expect(details.description).toBeVisible();
  await expect(heartIn(page)).toHaveCount(0);
});

test('TRV-8-WSH02 Every card has a heart for a customer', async ({ page, request, signedIn }) => {
  const destinations = await onDestinations(page, request, signedIn);
  const count = await destinations.cards.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const heart = heartIn(destinations.cards.nth(i));
    await expect(heart).toHaveAccessibleName(SAVE);
    await expect(filledHeart(heart)).toHaveCount(0);
  }
});

test('TRV-8-WSH03 Save from a card', async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  const destinations = await onDestinations(page, request, signedIn);
  const heart = heartIn(cardFor(page, slug));
  await heart.click();
  await expect(wishlistMessages(page).saved).toBeVisible();
  await expect(heart).toHaveAccessibleName(REMOVE);
  await expect(filledHeart(heart)).toBeVisible();
  await expect(page).toHaveURL(/\/destinations\?page=1$/);
  await expect(destinations.heading).toBeVisible();
  await expect(new Navbar(page).wishlistCount).toHaveText('1');
});

test('TRV-8-WSH04 Remove from a card', async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  await onDestinations(page, request, signedIn, [slug]);
  const heart = heartIn(cardFor(page, slug));
  await expect(heart).toHaveAccessibleName(REMOVE);
  await heart.click();
  await expect(wishlistMessages(page).removed).toBeVisible();
  await expect(heart).toHaveAccessibleName(SAVE);
  await expect(filledHeart(heart)).toHaveCount(0);
  await expect(new Navbar(page).wishlistCount).toHaveCount(0);
});

test("TRV-8-WSH05 Save from a destination's page", async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  await signedIn(`/destinations/${slug}`);
  const details = new DestinationDetailsPage(page);
  await expect(details.heart).toHaveAccessibleName(SAVE);
  await details.heart.click();
  await expect(wishlistMessages(page).saved).toBeVisible();
  await expect(details.heart).toHaveAccessibleName(REMOVE);
  await expect(filledHeart(details.heart)).toBeVisible();
  await expect(new Navbar(page).wishlistCount).toHaveText('1');
});

test("TRV-8-WSH06 Remove from a destination's page", async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  await signedIn(`/destinations/${slug}`, {}, (c) => saveByApi(request, c.access, [slug]));
  const details = new DestinationDetailsPage(page);
  await expect(details.heart).toHaveAccessibleName(REMOVE);
  await details.heart.click();
  await expect(wishlistMessages(page).removed).toBeVisible();
  await expect(details.heart).toHaveAccessibleName(SAVE);
  await expect(filledHeart(details.heart)).toHaveCount(0);
});

test('TRV-8-WSH07 A save shows everywhere', async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  await signedIn(`/destinations/${slug}`);
  const details = new DestinationDetailsPage(page);
  await details.heart.click();
  await expect(details.heart).toHaveAccessibleName(REMOVE);

  const destinations = new DestinationsPage(page);
  await destinations.open();
  await expect(heartIn(cardFor(page, slug))).toHaveAccessibleName(REMOVE);
  const others = destinations.cards.and(page.locator(`:not([href="/destinations/${slug}"])`));
  const count = await others.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    await expect(heartIn(others.nth(i))).toHaveAccessibleName(SAVE);
  }
});

test('TRV-8-WSH08 Save from Home and from related destinations', async ({
  page,
  request,
  signedIn,
}) => {
  const settings = await siteSettings(request);
  const all = await allDestinations(request);
  const withRelated = await destinationWhere(request, 'that shares its category or country', (d) =>
    all.some(
      (x) =>
        x.slug !== d.slug &&
        ((d.category && x.category?.slug === d.category.slug) || x.country === d.country),
    ),
  );
  await signedIn('/');
  const messages = wishlistMessages(page);
  const navbar = new Navbar(page);

  const { cards } = new HomePage(page).featured(settings.home_featured_heading);
  const homeHeart = heartIn(cards.first());
  await homeHeart.click();
  await expect(messages.saved).toBeVisible();
  await expect(homeHeart).toHaveAccessibleName(REMOVE);

  const details = new DestinationDetailsPage(page);
  await details.open(withRelated.slug);
  await expect(messages.saved).toHaveCount(0);
  const related = details.relatedGridCards
    .filter({ has: page.getByRole('button', { name: SAVE }) })
    .first();
  const relatedSlug = (await related.getAttribute('href')).split('/').pop();
  const relatedHeart = heartIn(cardFor(details.related, relatedSlug).first());
  await relatedHeart.click();
  await expect(messages.saved).toBeVisible();
  await expect(relatedHeart).toHaveAccessibleName(REMOVE);
  await expect(navbar.wishlistCount).toHaveText('2');
});

// Bug 3 in the test case file: focus leaves the heart once it is used.
test('TRV-8-WSH09 Hearts work by keyboard', async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  await onDestinations(page, request, signedIn);
  const card = cardFor(page, slug);
  const heart = heartIn(card);
  const messages = wishlistMessages(page);

  await card.focus();
  await page.keyboard.press('Tab');
  await expect(heart).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(messages.saved).toBeVisible();
  await expect(heart).toHaveAccessibleName(REMOVE);
  await expect(heart).toBeEnabled();
  await expect(heart).toBeFocused();

  await page.keyboard.press('Space');
  await expect(messages.removed).toBeVisible();
  await expect(heart).toHaveAccessibleName(SAVE);
  await expect(page).toHaveURL(/\/destinations\?page=1$/);
});

test('TRV-8-WSH10 A failed save is undone', async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  await failReply(page, WISHLIST_ITEM(slug));
  await onDestinations(page, request, signedIn);
  const heart = heartIn(cardFor(page, slug));
  await heart.click();
  await expect(wishlistMessages(page).failed).toBeVisible();
  await expect(heart).toHaveAccessibleName(SAVE);
  await expect(filledHeart(heart)).toHaveCount(0);
  await expect(new Navbar(page).wishlistCount).toHaveCount(0);
});

test('TRV-8-WSH11 A failed removal is undone', async ({ page, request, signedIn }) => {
  const { slug } = await firstDestination(request);
  await failReply(page, WISHLIST_ITEM(slug));
  await onDestinations(page, request, signedIn, [slug]);
  const heart = heartIn(cardFor(page, slug));
  await expect(heart).toHaveAccessibleName(REMOVE);
  await heart.click();
  await expect(wishlistMessages(page).failed).toBeVisible();
  await expect(heart).toHaveAccessibleName(REMOVE);
  await expect(filledHeart(heart)).toBeVisible();
  await expect(new Navbar(page).wishlistCount).toHaveText('1');
});
