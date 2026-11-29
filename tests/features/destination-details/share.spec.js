import { test, expect } from '../../../fixtures/test.js';
import { DestinationDetailsPage } from '../../../pages/destinations/destination-details.page.js';
import { changeReply, SETTINGS } from '../../../services/fakeReplies.js';
import { destinationWhere } from '../../../services/siteApi.js';

const NETWORKS = [
  { setting: 'share_whatsapp', label: 'WhatsApp', site: 'https://wa.me/' },
  { setting: 'share_facebook', label: 'Facebook', site: 'https://www.facebook.com/sharer/' },
  { setting: 'share_twitter', label: 'Twitter / X', site: 'https://twitter.com/intent/tweet' },
  { setting: 'share_linkedin', label: 'LinkedIn', site: 'https://www.linkedin.com/sharing/' },
];

// The share pages are answered here with an empty page, so no test reaches the real networks.
test.beforeEach(async ({ context }) => {
  await context.route(
    /^https:\/\/(wa\.me|www\.facebook\.com|twitter\.com|www\.linkedin\.com)\//,
    (route) => route.fulfill({ contentType: 'text/html', body: '<title>share</title>' }),
  );
});

/** Opens a destination, with these changes to the site settings; returns the page and destination. */
async function openWithSettings(page, request, change = {}) {
  const destination = await destinationWhere(request, 'at all');
  await changeReply(page, SETTINGS, (settings) => ({ ...settings, ...change }));
  const details = new DestinationDetailsPage(page);
  await details.open(destination.slug);
  return { details, destination };
}

/** Clicks a share button and returns the address of the window it opens. */
async function shareAddress(page, button) {
  const [popup] = await Promise.all([page.waitForEvent('popup'), button.click()]);
  const address = new URL(popup.url());
  await popup.close();
  return address;
}

test('TRV-7-DET27 The share buttons follow the site settings', async ({ page, request }) => {
  const { details } = await openWithSettings(page, request, {
    share_whatsapp: true,
    share_facebook: false,
    share_twitter: true,
    share_linkedin: false,
    share_copylink: true,
  });
  await expect(details.shareRow).toBeVisible();
  const names = await details.shareButtons.evaluateAll((b) =>
    b.map((x) => x.getAttribute('aria-label')),
  );
  expect(names).toEqual(['Share on WhatsApp', 'Share on Twitter / X', 'Copy link']);
});

test('TRV-7-DET28 A share button shares this page', async ({ page, request }) => {
  const { details, destination } = await openWithSettings(page, request, { share_whatsapp: true });
  const address = await shareAddress(
    page,
    details.titleBlock.getByRole('button', { name: 'Share on WhatsApp' }),
  );
  expect(`${address.origin}${address.pathname}`).toBe('https://wa.me/');
  expect(address.searchParams.get('text')).toBe(`Check out ${destination.name} ${page.url()}`);
});

test("TRV-7-DET29 Each network gets this page's address", async ({ page, request }) => {
  const { details } = await openWithSettings(page, request, {
    share_facebook: true,
    share_twitter: true,
    share_linkedin: true,
  });
  for (const network of NETWORKS.slice(1)) {
    const address = await shareAddress(
      page,
      details.titleBlock.getByRole('button', { name: `Share on ${network.label}` }),
    );
    expect(address.href, network.label).toContain(network.site);
    expect(
      address.searchParams.get(network.label === 'Facebook' ? 'u' : 'url'),
      network.label,
    ).toBe(page.url());
  }
});

test('TRV-7-DET30 Copy puts the address on the clipboard', async ({ page, context, request }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { details } = await openWithSettings(page, request, { share_copylink: true });
  await details.copyLink.click();
  await expect(details.copyLink).toHaveText('Copied!');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  await expect(details.copyLink).toHaveText('Copy', { timeout: 4_000 });
});

test('TRV-7-DET31 No share row when every option is off', async ({ page, request }) => {
  const { details } = await openWithSettings(page, request, {
    ...Object.fromEntries(NETWORKS.map((n) => [n.setting, false])),
    share_copylink: false,
  });
  await expect(details.description).toBeVisible();
  await expect(details.shareRow).toHaveCount(0);
  await expect(details.shareButtons).toHaveCount(0);
});
