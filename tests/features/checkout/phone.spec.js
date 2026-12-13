import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { PHONE } from '../../../data/viewports.js';
import { requireStripe } from '../../../services/paymentsApi.js';
import { startCheckout } from './start.js';

// ── Part G — Phone ──────────────────────────────────────────────────────────

test('TRV-10-CHK30 The payment page fits a phone', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  await requireStripe(request);
  await page.setViewportSize(PHONE);
  const { checkout } = await startCheckout({ page, request, signedIn, madeBookings });
  await checkout.chooseCard();

  const parts = [
    checkout.timeLeftLabel,
    checkout.summary,
    checkout.card,
    checkout.cardBox,
    checkout.refundLabel,
  ];
  const boxes = [];
  for (const part of parts) {
    await part.scrollIntoViewIfNeeded();
    // Page coordinates, so boxes measured at different scroll positions compare.
    boxes.push(
      await part.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return {
          top: r.top + globalThis.scrollY,
          bottom: r.bottom + globalThis.scrollY,
          left: r.left,
          right: r.right,
        };
      }),
    );
  }
  for (const [i, box] of boxes.entries()) {
    expect(box.left, `part ${i + 1} inside the screen`).toBeGreaterThanOrEqual(0);
    expect(box.right, `part ${i + 1} inside the screen`).toBeLessThanOrEqual(PHONE.width);
  }
  for (const [i, box] of boxes.slice(1).entries()) {
    expect(box.top, `part ${i + 2} below part ${i + 1}`).toBeGreaterThanOrEqual(
      boxes[i].bottom - 1,
    );
  }
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(PHONE.width);
});
