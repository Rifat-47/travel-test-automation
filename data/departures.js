// Departure dates for faked replies, worked out from today, and the dates as the page shows them.

/** A date as the site sends it: 2026-03-01, in local time. */
export const isoDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Today at midnight, local time, moved by this many days. */
export function daysFromToday(days) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

/** A date in a later month: day `day` of the month `months` after this one. */
export function laterMonth(months, day = 15) {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth() + months, day);
}

/** The return date the site works out: the departure date plus the plan's length in days. */
export function returnDate(departure, durationDays) {
  const date = new Date(`${departure}T00:00:00`);
  date.setDate(date.getDate() + durationDays);
  return isoDate(date);
}

/** A departure as the site sends it, for a plan of this length. */
let nextId = 800000;
export const departure = (date, durationDays, availableSlots = 5) => ({
  id: nextId++,
  date: isoDate(date),
  check_out: returnDate(isoDate(date), durationDays),
  is_active: true,
  available_slots: availableSlots,
});

/** A date as the booking panel shows it: Mar 1, 2026. */
export const shownDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

/** The month as the calendar's heading shows it: March 2026. */
export const shownMonth = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

/** The day of the month, as the calendar shows it. */
export const dayOf = (iso) => String(Number(iso.slice(8, 10)));
