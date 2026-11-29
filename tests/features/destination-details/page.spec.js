import { test, expect } from '../../../fixtures/test.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { changeReply, DESTINATION, failReply, SETTINGS } from '../../../services/fakeReplies.js';
import { destinationWhere, siteSettings } from '../../../services/siteApi.js';

const activePlans = (d) => d.tour_plans.filter((p) => p.is_active);

/** Opens a destination's page; returns the page and the destination's details. */
async function openDestination(page, request, reason, check) {
  const destination = await destinationWhere(request, reason, check);
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  return { details, destination };
}

/** Changes the details the page gets for this destination. */
const changeDestination = (page, slug, change) =>
  changeReply(page, DESTINATION(slug), (d) => ({ ...d, ...change(d) }));

test('TRV-7-DET01 The page opens from its address', async ({ page, request }) => {
  const { details, destination } = await openDestination(page, request, 'at all');
  await expect(page).toHaveURL(`/destinations/${destination.slug}`);
  await expect(details.heading).toHaveText(destination.name);
});

test('TRV-7-DET03 The breadcrumb leads back', async ({ page, request }) => {
  const { details, destination } = await openDestination(page, request, 'at all');
  await expect(details.breadcrumb).toHaveText(`Home/Destinations/${destination.name}`, {
    useInnerText: false,
  });
  await details.breadcrumb.getByRole('link', { name: 'Destinations' }).click();
  await expect(page).toHaveURL(/\/destinations(\?|$)/);
  await page.goBack();
  await details.breadcrumb.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/');
});

test('TRV-7-DET04 The country and category show under the name', async ({ page, request }) => {
  const { details, destination } = await openDestination(
    page,
    request,
    'with a category',
    (d) => d.category,
  );
  await expect(details.subtitle).toHaveText(
    `${destination.country} · ${destination.category.name}`,
  );
});

test('TRV-7-DET05 A destination without a category shows only its country', async ({
  page,
  request,
}) => {
  const destination = await destinationWhere(request, 'at all');
  await changeDestination(page, destination.slug, () => ({ category: null }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.subtitle).toHaveText(destination.country);
});

test('TRV-7-DET06 The tagline shows', async ({ page, request }) => {
  const { details, destination } = await openDestination(
    page,
    request,
    'with a tagline',
    (d) => d.demo,
  );
  await expect(details.titleBlock.getByText(destination.demo, { exact: true })).toBeVisible();
});

test('TRV-7-DET07 The description shows in full', async ({ page, request }) => {
  const { details, destination } = await openDestination(page, request, 'at all');
  await expect(details.description).toHaveText(destination.desc);
  await expect(details.description).toHaveCSS('white-space', 'pre-line');
});

test('TRV-7-DET08 An unknown address is explained', async ({ page }) => {
  test.slow();
  const details = new DestinationDetailsPage(page);
  await page.goto(`/destinations/no-such-destination-${Date.now()}`);
  // The site tries again three times before giving up.
  await expect(details.notFound).toBeVisible({ timeout: 25_000 });
  await details.backToDestinations.click();
  await expect(page).toHaveURL(/\/destinations(\?|$)/);
});

// Bug 1 in the test case file.
test('TRV-7-DET09 A failure to load is reported as a failure', async ({ page, request }) => {
  test.slow();
  const destination = await destinationWhere(request, 'at all');
  await failReply(page, DESTINATION(destination.slug));
  const details = new DestinationDetailsPage(page);
  await page.goto(`/destinations/${destination.slug}`);
  await expect(details.loadFailure.or(details.notFound)).toBeVisible({ timeout: 25_000 });
  await expect(details.notFound).toBeHidden();
  await expect(details.loadFailure).toBeVisible();
});

test('TRV-7-DET10 The rating shows with the number of reviews', async ({ page, request }) => {
  const destination = await destinationWhere(request, 'at all');
  await changeDestination(page, destination.slug, () => ({ average_rating: 3.6, review_count: 5 }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.stars).toHaveCount(5);
  await expect(details.litStars).toHaveCount(4);
  await expect(details.reviewCount).toHaveText('(5)');
});

test('TRV-7-DET11 No rating shows without reviews', async ({ page, request }) => {
  const destination = await destinationWhere(request, 'at all');
  await changeDestination(page, destination.slug, () => ({
    average_rating: null,
    review_count: 0,
  }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.fromPrice).toBeVisible();
  await expect(details.stars).toHaveCount(0);
  await expect(details.reviewCount).toHaveCount(0);
});

test('TRV-7-DET12 The starting price is the cheapest plan', async ({ page, request }) => {
  const settings = await siteSettings(request);
  const { details, destination } = await openDestination(
    page,
    request,
    'with more than one plan',
    (d) => activePlans(d).length >= 2,
  );
  const cheapest = activePlans(destination)
    .map((p) => p.price)
    .toSorted((a, b) => Number(a) - Number(b))[0];
  await expect(details.fromPrice).toHaveText(`From ${settings.currency_symbol}${cheapest} /guest`);
});

test('TRV-7-DET13 The currency symbol comes from the site settings', async ({ page, request }) => {
  const destination = await destinationWhere(request, 'with a plan', (d) => activePlans(d).length);
  const symbol = '€';
  await changeReply(page, SETTINGS, (settings) => ({ ...settings, currency_symbol: symbol }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  const [plan] = activePlans(destination);
  await expect(details.fromPrice).toHaveText(`From ${symbol}${destination.starting_price} /guest`);
  await expect(details.plans.getByText(`${symbol}${plan.price} / guest`)).toBeVisible();
  await expect(details.guestPrice).toHaveText(`From ${symbol}${destination.starting_price} /guest`);
});

test('TRV-7-DET14 No starting price without plans', async ({ page, request }) => {
  const destination = await destinationWhere(request, 'at all');
  await changeDestination(page, destination.slug, () => ({ tour_plans: [], starting_price: null }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  await expect(details.signInPrompt).toBeVisible();
  await expect(details.main.getByText(/^From\s.*\/\s?guest$/)).toHaveCount(0);
});
