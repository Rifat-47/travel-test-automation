import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { timesGuests } from '../../../data/prices.js';
import { slotsText, startBooking } from './start.js';

// ── Part A — Guests and message ─────────────────────────────────────────────

test('TRV-9-BKG01 The form starts with one guest and no message', async ({
  page,
  request,
  signedIn,
}) => {
  const { panel } = await startBooking(page, request, signedIn, { pick: false });
  await expect(panel.guests).toHaveValue('1');
  await expect(panel.messageLabel).toBeVisible();
  await expect(panel.message).toHaveValue('');
  await expect(panel.message).toHaveAttribute('placeholder', 'Any special requests or notes…');
  await expect(panel.messageCount).toHaveText('0/500');
  await expect(panel.bookNow).toHaveText('Book Now');
  await expect(panel.paymentNote).toBeVisible();
});

test('TRV-9-BKG02 The places left show next to Guests', async ({ page, request, signedIn }) => {
  const { panel, departure } = await startBooking(page, request, signedIn);
  await expect(panel.guestsSlots).toHaveText(slotsText(departure.available_slots));
});

test('TRV-9-BKG03 More guests than places left is refused', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { panel, departure } = await startBooking(page, request, signedIn);
  const places = departure.available_slots;
  await panel.guests.fill(String(places + 1));
  await panel.bookNow.click();
  await expect(panel.guestsError).toHaveText(`Only ${places} slot(s) available for this departure`);
  await expect(panel.guestsSlots).toHaveClass(/text-red-500/);
  await expect(page).toHaveURL(/\/destinations\//);
  expect(madeBookings).toHaveLength(0);
});

test('TRV-9-BKG04 Zero guests is refused', async ({ page, request, signedIn, madeBookings }) => {
  const { panel } = await startBooking(page, request, signedIn);
  await panel.guests.fill('0');
  await panel.bookNow.click();
  await expect(panel.guestsError).toHaveText('Min 1 guest');
  expect(madeBookings).toHaveLength(0);
});

test('TRV-9-BKG05 Guests must be filled in', async ({ page, request, signedIn, madeBookings }) => {
  const { panel } = await startBooking(page, request, signedIn);
  await panel.guests.fill('');
  await panel.bookNow.click();
  await expect(panel.guestsError).toHaveText('Required');
  expect(madeBookings).toHaveLength(0);
});

test('TRV-9-BKG06 A date must be picked', async ({ page, request, signedIn, madeBookings }) => {
  const { panel } = await startBooking(page, request, signedIn, { pick: false });
  await panel.bookNow.click();
  await expect(panel.departureError).toHaveText('Please select a departure date');
  await expect(page).toHaveURL(/\/destinations\//);
  expect(madeBookings).toHaveLength(0);
});

test('TRV-9-BKG07 The message counts its characters', async ({ page, request, signedIn }) => {
  const { panel } = await startBooking(page, request, signedIn, { pick: false });
  await panel.message.fill('a'.repeat(20));
  await expect(panel.messageCount).toHaveText('20/500');
});

test('TRV-9-BKG08 The message stops at 500 characters', async ({ page, request, signedIn }) => {
  const { panel } = await startBooking(page, request, signedIn, { pick: false });
  await panel.message.fill('a'.repeat(499));
  // Typed like a person, so the box's own limit applies.
  await panel.message.pressSequentially('bc');
  await expect(panel.message).toHaveValue(`${'a'.repeat(499)}b`);
  await expect(panel.messageCount).toHaveText('500/500');
  await expect(panel.messageLimit).toBeVisible();
});

// ── Part B — Price summary ──────────────────────────────────────────────────

test('TRV-9-BKG09 No price summary before a date is picked', async ({
  page,
  request,
  signedIn,
}) => {
  const { panel } = await startBooking(page, request, signedIn, { pick: false });
  await expect(panel.bookNow).toBeVisible();
  await expect(panel.estimatedTotalLabel).toHaveCount(0);
});

test('TRV-9-BKG10 The summary shows the price for the guests', async ({
  page,
  request,
  signedIn,
}) => {
  const { panel, plan, settings } = await startBooking(page, request, signedIn, { places: 3 });
  const symbol = settings.currency_symbol;
  await panel.guests.fill('3');
  await expect(panel.priceLine).toHaveText(`${symbol}${plan.price} × 3 guests`);
  const amount = `${symbol}${timesGuests(plan.price, 3)}`;
  await expect(panel.priceLineAmount).toHaveText(amount);
  await expect(panel.estimatedTotal).toHaveText(amount);
  await expect(panel.serviceFeeNote).toBeVisible();
});

test('TRV-9-BKG11 One guest is written in the singular', async ({ page, request, signedIn }) => {
  const { panel, plan, settings } = await startBooking(page, request, signedIn);
  await expect(panel.priceLine).toHaveText(`${settings.currency_symbol}${plan.price} × 1 guest`);
});
