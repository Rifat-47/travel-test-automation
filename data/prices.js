// Money worked out as the site does: exact decimals, rounded to cents half to even.

const SCALE = 1_000_000n;

/** A money string ("549.00") as an exact whole number of millionths. */
const toUnits = (value) => {
  const [whole, fraction = ''] = String(value).split('.');
  return BigInt(whole) * SCALE + BigInt(fraction.padEnd(6, '0').slice(0, 6));
};

/** Rounds millionths to cents, half to even, and writes them as "12.34". */
const toMoney = (units) => {
  const unit = SCALE / 100n;
  let cents = units / unit;
  const rest = units % unit;
  if (rest * 2n > unit || (rest * 2n === unit && cents % 2n === 1n)) cents += 1n;
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
};

/** The plan's price for the guests plus the site's service fee, unrounded. */
const totalUnits = (price, guests, feePercent) => {
  const subtotal = toUnits(price) * BigInt(guests);
  return subtotal + (subtotal * toUnits(feePercent)) / (100n * SCALE);
};

/** The booking's total before any coupon: price × guests plus the service fee. */
export const orderTotal = (price, guests, feePercent) =>
  toMoney(totalUnits(price, guests, feePercent));

/**
 * What a coupon takes off that total: a percentage (up to its cap) or a flat amount,
 * never more than the total.
 */
export function couponSaving(coupon, price, guests, feePercent) {
  const total = totalUnits(price, guests, feePercent);
  let saving =
    coupon.type === 'flat'
      ? toUnits(coupon.value)
      : (total * toUnits(coupon.value)) / (100n * SCALE);
  if (coupon.type !== 'flat' && coupon.cap != null && saving > toUnits(coupon.cap)) {
    saving = toUnits(coupon.cap);
  }
  return toMoney(saving > total ? total : saving);
}

/** The total less a saving, both money strings. */
export const lessSaving = (total, saving) => toMoney(toUnits(total) - toUnits(saving));

/** price × guests, as the booking panel shows it: two decimals. */
export const timesGuests = (price, guests) => toMoney(toUnits(price) * BigInt(guests));

/** The total before a coupon: the total due plus what the coupon took off. */
export const plusSaving = (total, saving) => toMoney(toUnits(total) + toUnits(saving));

/** A percentage of an amount, rounded to cents as the site rounds money. */
export const percentOf = (amount, percent) => toMoney((toUnits(amount) * BigInt(percent)) / 100n);
