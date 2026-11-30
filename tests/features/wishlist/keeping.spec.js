import { test, expect } from '../../../fixtures/test.js';
import { newCustomer } from '../../../data/customers.js';
import {
  cardFor,
  filledHeart,
  heartIn,
  REMOVE,
  SAVE,
  WishlistPage,
} from '../../../pages/account/wishlist.page.js';
import { LoginPage } from '../../../pages/auth/login.page.js';
import { DestinationsPage } from '../../../pages/destinations/destinations.page.js';
import { Navbar } from '../../../pages/layout/navbar.page.js';
import { registerByApi } from '../../../services/authApi.js';
import { allDestinations } from '../../../services/siteApi.js';
import { saveByApi } from '../../../services/wishlistApi.js';

test('TRV-8-WSH12 Saves are kept', async ({ page, request, signedIn }) => {
  const slugs = (await allDestinations(request)).slice(0, 2).map((d) => d.slug);
  const customer = await signedIn('/', {}, (c) => saveByApi(request, c.access, slugs));
  const destinations = new DestinationsPage(page);
  const navbar = new Navbar(page);
  const bothSaved = async () => {
    for (const slug of slugs) {
      const heart = heartIn(cardFor(page, slug));
      await expect(heart).toHaveAccessibleName(REMOVE);
      await expect(filledHeart(heart)).toBeVisible();
    }
    await expect(navbar.wishlistCount).toHaveText('2');
  };

  await destinations.open();
  await bothSaved();
  await page.reload();
  await destinations.settle();
  await bothSaved();

  await navbar.logOut();
  await expect(navbar.login).toBeVisible();
  const login = new LoginPage(page);
  await login.open();
  await login.signIn(customer);
  await expect(navbar.userMenu).toBeVisible();
  await destinations.open();
  await bothSaved();
});

// Bug 2 in the test case file.
test('TRV-8-WSH13 Each customer has their own wishlist', async ({ page, request, signedIn }) => {
  const [{ slug }] = await allDestinations(request);
  const customerB = newCustomer();
  await registerByApi(request, customerB);
  await signedIn('/', {}, (a) => saveByApi(request, a.access, [slug]));
  const destinations = new DestinationsPage(page);
  const navbar = new Navbar(page);
  await destinations.open();
  await expect(heartIn(cardFor(page, slug))).toHaveAccessibleName(REMOVE);

  // From here on the page is never reloaded: every move is a click inside the site.
  await navbar.logOut();
  await navbar.login.click();
  await new LoginPage(page).signIn(customerB);
  await expect(navbar.userMenu).toBeVisible();
  await navbar.link('Destinations').click();
  await destinations.settle();
  await expect(heartIn(cardFor(page, slug))).toHaveAccessibleName(SAVE);
  await expect(navbar.wishlistCount).toHaveCount(0);
  await navbar.wishlist.click();
  await expect(new WishlistPage(page).emptyHeading).toBeVisible();
});
