import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { PHONE } from '../../../data/viewports.js';
import { startMyBookings } from './start.js';

// ── Part E — Phone ──────────────────────────────────────────────────────────

/** Left and right of an element, which must be inside the screen. */
const sides = (locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right };
  });

test('TRV-11-MBK33 My Bookings fits a phone', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  await page.setViewportSize(PHONE);
  const { myBookings } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
  );
  const card = myBookings.card();
  await expect(card.modify).toBeVisible();
  const cardSides = await sides(card.root);
  expect(cardSides.left).toBeGreaterThanOrEqual(0);
  expect(cardSides.right).toBeLessThanOrEqual(PHONE.width);

  await card.modify.click();
  const panel = myBookings.modifyWindow.root.locator('> div');
  await expect(myBookings.modifyWindow.title).toHaveText('Modify Booking');
  const panelSides = await sides(panel);
  expect(panelSides.left).toBeGreaterThanOrEqual(0);
  expect(panelSides.right).toBeLessThanOrEqual(PHONE.width);
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(PHONE.width);
});
