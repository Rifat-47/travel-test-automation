import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { lessSaving, orderTotal, percentOf } from '../../../data/prices.js';
import { PAID_CARD } from '../../../pages/checkout/card-form.js';
import { booking as bookingOf } from '../../../services/bookingsApi.js';
import {
  BOOKING_MODIFY,
  DEPARTURES,
  changeReply,
  replyToMethod,
  replyWith,
} from '../../../services/fakeReplies.js';
import { payment } from '../../../services/paymentsApi.js';
import { departures as departuresOf, siteSettings } from '../../../services/siteApi.js';
import { cardDate, refundPercent, startMyBookings, windowDate } from './start.js';

// Changes that refund or charge go out to Stripe's test servers, which can take a while.
const STRIPE = { timeout: 30_000 };
test.describe.configure({ timeout: 90_000 });

/** The price of the plan for this many guests, with the site's service fee. */
const priceFor = (plan, guests, settings) =>
  orderTotal(plan.price, guests, settings.service_fee_percent);

/** Opens the change window for more guests, confirms it and leaves the difference unpaid. */
async function leaveDifferenceUnpaid(myBookings) {
  const window = myBookings.modifyWindow;
  await myBookings.card().modify.click();
  await window.more.click();
  await window.save.click();
  await window.confirm.click();
  await expect(window.chargeNote).toBeVisible(STRIPE);
  await window.close.click();
  await expect(window.root).toHaveCount(0);
}

// ── Part D — Changing a paid booking ────────────────────────────────────────

// Bug 1 in the test case file: the note counts the days one short.
test('TRV-11-MBK21 Only a paid booking far enough away can be changed', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 20 }, { paid: true, daysAway: 2 }, {}],
  );
  // Newest first: the unpaid booking, the one 2 days away, the one 20 days away.
  const [unpaid, soon, later] = [0, 1, 2].map((n) => myBookings.card(n));
  await expect(later.modify).toBeVisible();
  await expect(soon.modify).toHaveCount(0);
  await expect(soon.modifyClosed).toHaveText('Modifications closed — departure in 2 days');
  await expect(unpaid.modify).toHaveCount(0);
});

test('TRV-11-MBK22 The change window shows the booking', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, guests: 2 }],
  );
  const [{ booking, destination, plan }] = made;
  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await expect(window.title).toHaveText('Modify Booking');
  await expect(window.subtitle).toHaveText(destination.name);
  await expect(window.currentDeparture).toHaveText(windowDate(booking.check_in));
  await expect(window.plan).toHaveText(plan.name);
  await expect(window.plansLabel).toBeVisible();
  await expect(window.planOptions).toHaveText(
    destination.tour_plans.map((p) => `${p.name}${p.duration_days}d · ${symbol}${p.price}/guest`),
  );
  await expect(window.guests).toHaveText('2');
  await expect(window.save).toHaveText('Save Changes');
  await expect(window.save).toBeDisabled();
  await window.cancel.click();
  await expect(window.root).toHaveCount(0);
});

test('TRV-11-MBK23 Fewer guests gives back part of the difference', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, customer, made, settings, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, guests: 2, daysAway: 20 }],
  );
  const [{ booking, plan, paymentId }] = made;
  const newTotal = priceFor(plan, 1, settings);
  const difference = lessSaving(booking.total_price, newTotal);
  const percent = refundPercent(settings.modification_refund_tiers, 20);
  const refund = percentOf(difference, percent);

  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await window.fewer.click();
  await expect(window.guests).toHaveText('1');
  await expect(window.estimate).toHaveText(`${symbol}${newTotal}`);
  await expect(window.estimateNote).toHaveText(
    `−${symbol}${difference} less — refund details shown on next step.`,
  );
  await expect(window.save).toHaveText('Review & Confirm →');
  await window.save.click();

  await expect(window.title).toHaveText('Confirm Modification');
  await expect(window.outcome).toHaveText('Partial refund will be issued');
  // The number of days is checked in TRV-11-MBK19.
  await expect(window.outcomeText).toHaveText(
    new RegExp(
      `^Your departure is \\d+ days away — ${percent}% of the price difference will be refunded\\.$`,
    ),
  );
  await expect(window.currentTotal).toHaveText(`${symbol}${booking.total_price}`);
  await expect(window.newTotal).toHaveText(`${symbol}${newTotal}`);
  await expect(window.reduction).toHaveText(`−${symbol}${difference}`);
  await expect(window.refundLabel).toHaveText(`Refund (${percent}% of reduction)`);
  await expect(window.refund).toHaveText(`${symbol}${refund}`);
  await window.confirm.click();

  await expect(
    myBookings.notice(`Booking modification confirmed — ${symbol}${refund} refund initiated.`),
  ).toBeVisible(STRIPE);
  const card = myBookings.card();
  await expect(card.daysAndGuests).toHaveText(/· 1 guest$/);
  await expect(card.total).toHaveText(`${symbol}${newTotal}`);
  expect((await payment(request, customer.access, paymentId)).refunds).toMatchObject([
    { amount: refund, refund_percent: percent, status: 'completed' },
  ]);
});

test('TRV-11-MBK24 Another date at the same price', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
  );
  const [{ booking, destination, plan, departure }] = made;
  const { min_booking_days: minDays } = await siteSettings(request);
  const earliest = new Date();
  earliest.setDate(earliest.getDate() + minDays);
  const placesLeft = async () =>
    Object.fromEntries(
      (await departuresOf(request, destination.slug, plan.id)).map((d) => [
        d.id,
        d.available_slots,
      ]),
    );
  const before = await placesLeft();
  const other = (await departuresOf(request, destination.slug, plan.id)).find(
    (d) =>
      d.id !== departure.id &&
      d.available_slots > 0 &&
      d.date >= earliest.toLocaleDateString('en-CA'),
  );
  expect(other, 'another date of the plan with places').toBeDefined();

  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await window.planOption(plan.name).click();
  await window.pickDate(other.date);
  await expect(window.newDeparture).toHaveText(windowDate(other.date));
  await expect(window.returnDate).toHaveText(windowDate(other.check_out));
  await expect(window.save).toHaveText('Save Changes');
  await window.save.click();

  await expect(myBookings.notice('Booking modification confirmed!')).toBeVisible();
  const card = myBookings.card();
  await expect(card.dates).toHaveText(`${cardDate(other.date)} → ${cardDate(other.check_out)}`);
  await expect(card.total).toHaveText(`${symbol}${booking.total_price}`);
  const after = await placesLeft();
  expect(after[departure.id]).toBe(before[departure.id] + 1);
  expect(after[other.id]).toBe(before[other.id] - 1);
});

test('TRV-11-MBK25 More guests asks for the difference', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, customer, made, settings, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 20 }],
  );
  const [{ booking, plan }] = made;
  const newTotal = priceFor(plan, 2, settings);
  const difference = lessSaving(newTotal, booking.total_price);

  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await window.more.click();
  await expect(window.estimateNote).toHaveText(
    `+${symbol}${difference} more — you'll review the breakdown before confirming.`,
  );
  await window.save.click();
  await expect(window.outcome).toHaveText('Additional charge required');
  await expect(window.extraCharge).toHaveText(`+${symbol}${difference}`);
  await expect(window.confirm).toHaveText(`Confirm & Pay ${symbol}${difference}`);
  await window.confirm.click();

  await expect(window.title).toHaveText('Complete Payment', STRIPE);
  await expect(window.chargeNote).toHaveText(
    `Your booking was updated. The new booking costs ${symbol}${difference} more.`,
  );
  await expect(window.pay).toHaveText(`Pay ${symbol}${difference}`);
  await window.payWith(PAID_CARD);

  await expect(
    myBookings.notice(
      `Booking modification confirmed — ${symbol}${difference} charged to your card.`,
    ),
  ).toBeVisible(STRIPE);
  const card = myBookings.card();
  await expect(card.daysAndGuests).toHaveText(/· 2 guests$/);
  await expect(card.total).toHaveText(`${symbol}${newTotal}`);
  const changed = await bookingOf(request, customer.access, booking.id);
  expect(changed.pending_modification_charge).toBeNull();
});

test('TRV-11-MBK26 A difference left unpaid shows on the card', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made, settings, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 20 }],
  );
  const [{ booking, plan }] = made;
  const difference = lessSaving(priceFor(plan, 2, settings), booking.total_price);
  await leaveDifferenceUnpaid(myBookings);
  const card = myBookings.card();
  await expect(card.chargeBanner).toHaveText(
    new RegExp(`^Modification payment of \\${symbol}${difference} outstanding · \\d+:\\d{2} left$`),
  );
  await expect(card.chargePayNow).toBeVisible();
  await expect(card.revert).toBeVisible();
  await expect(card.payModification).toHaveText(`Pay modification (${symbol}${difference})`);
  await expect(card.modifyBlocked).toBeVisible();
  await expect(card.modify).toHaveCount(0);
});

test('TRV-11-MBK27 The difference can be paid later', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, customer, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 20 }],
  );
  await leaveDifferenceUnpaid(myBookings);
  const card = myBookings.card();
  await card.payModification.click();
  const window = myBookings.modificationPayment;
  await expect(window.notice).toBeVisible();
  await window.payWith(PAID_CARD);
  await expect(myBookings.notice('Payment successful! Modification fully settled.')).toBeVisible(
    STRIPE,
  );
  await expect(card.chargeBanner).toHaveCount(0);
  await expect(card.modify).toBeVisible();
  const changed = await bookingOf(request, customer.access, made[0].booking.id);
  expect(changed.pending_modification_charge).toBeNull();
});

test('TRV-11-MBK28 A change left unpaid can be reverted', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, daysAway: 20 }],
  );
  const [{ booking }] = made;
  await leaveDifferenceUnpaid(myBookings);
  const card = myBookings.card();
  await card.revert.click();
  await expect(card.revertQuestion).toBeVisible();
  await card.keepModification.click();
  await expect(card.chargeBanner).toBeVisible();
  await card.revert.click();
  await card.confirmRevert.click();
  await expect(
    myBookings.notice('Modification reverted — your original booking has been restored.'),
  ).toBeVisible(STRIPE);
  await expect(card.daysAndGuests).toHaveText(/· 1 guest$/);
  await expect(card.total).toHaveText(`${symbol}${booking.total_price}`);
  await expect(card.chargeBanner).toHaveCount(0);
});

test('TRV-11-MBK29 A promo code is dropped by a change', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
  coupons,
}) => {
  const coupon = await coupons.create({ type: 'percent', value: 10 });
  const { myBookings, made, symbol } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true, coupon }],
  );
  const discount = made[0].booking.discount_amount;
  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await expect(window.couponWarning).toBeVisible();
  await expect(window.couponWarningText).toHaveText(
    `Code ${coupon.code} (${symbol}${discount} discount) won't apply to the modified booking. The confirmation step will show your exact new total.`,
  );
  await window.more.click();
  await window.save.click();
  await expect(window.promoRemovedLabel).toHaveText(`Promo removed (${coupon.code})`);
  await expect(window.promoRemoved).toHaveText(`+${symbol}${discount}`);
});

test('TRV-11-MBK30 Guests stop at the places left', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
    { open: false },
  );
  const [{ destination, plan, departure }] = made;
  // Filling a date for real would take many bookings, so the date reads as having 2 places left.
  await changeReply(page, DEPARTURES(destination.slug, plan.id), (list) =>
    list.map((d) => (d.id === departure.id ? { ...d, available_slots: 2 } : d)),
  );
  await myBookings.open();
  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await window.planOption(plan.name).click();
  await window.pickDate(departure.date);
  await expect(window.guestsSlots).toHaveText('2 slots available');
  await window.more.click();
  await expect(window.guests).toHaveText('2');
  await expect(window.more).toBeDisabled();
});

test('TRV-11-MBK31 Places taken meanwhile are reported', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const refusal = 'Only 1 slot(s) available for this departure.';
  const { myBookings, customer, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
  );
  const [{ booking }] = made;
  await replyToMethod(page, BOOKING_MODIFY(booking.id), 'PATCH', 400, { guests: [refusal] });
  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await window.more.click();
  await window.save.click();
  await window.confirm.click();
  await expect(window.error).toHaveText(refusal);
  expect((await bookingOf(request, customer.access, booking.id)).guests).toBe(1);
});

test('TRV-11-MBK32 A plan with no dates says so', async ({
  page,
  request,
  signedIn,
  madeBookings,
  departures,
}) => {
  const { myBookings, made } = await startMyBookings(
    { page, request, signedIn, madeBookings, departures },
    [{ paid: true }],
    { open: false },
  );
  const [{ destination, plan }] = made;
  // A plan whose dates have all gone cannot be made safely, so its dates are faked away.
  await replyWith(page, DEPARTURES(destination.slug, plan.id), []);
  await myBookings.open();
  await myBookings.card().modify.click();
  const window = myBookings.modifyWindow;
  await window.planOption(plan.name).click();
  await expect(window.noDates).toBeVisible();
});
