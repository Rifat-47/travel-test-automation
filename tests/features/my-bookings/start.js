// Shared start for the My Bookings tests: a new customer with bookings made for the test.
import { daysFromToday, isoDate } from '../../../data/departures.js';
import { MyBookingsPage } from '../../../pages/account/my-bookings.page.js';
import { createBooking } from '../../../services/bookingsApi.js';
import { payByApi } from '../../../services/paymentsApi.js';
import { bookable, departures as departuresOf, siteSettings } from '../../../services/siteApi.js';

/**
 * Signs in a new customer, makes their bookings, oldest first, and opens My Bookings.
 * Each booking: { guests, paid, daysAway, coupon, message }. With daysAway, a departure that many
 * days from today is made for it on the plan with the most places; otherwise it takes that
 * plan's departure with the most places. paid: paid with Stripe's test Visa card, which emails
 * the customer a confirmation. Returns { myBookings, customer, made: [{ booking, paymentId,
 * destination, plan, departure }], settings }; made is oldest first, as given.
 */
export async function startMyBookings(
  { page, request, signedIn, madeBookings, departures },
  wanted = [{}],
  { open = true } = {},
) {
  const settings = await siteSettings(request);
  const places = Math.max(...wanted.map((w) => (w.guests ?? 1) + 1));
  const { destination, plan, departure: openDeparture } = await bookable(request, places);
  const made = [];
  const customer = await signedIn('/', {}, async ({ access }) => {
    for (const w of wanted) {
      let departure = openDeparture;
      if (w.daysAway != null) {
        const id = await departures.create(plan, isoDate(daysFromToday(w.daysAway)));
        departure = (await departuresOf(request, destination.slug, plan.id)).find(
          (d) => d.id === id,
        );
      }
      const booking = await createBooking(request, access, {
        departure,
        guests: w.guests ?? 1,
        couponCode: w.coupon?.code,
        message: w.message,
      });
      madeBookings.push(booking.id);
      const paymentId = w.paid ? await payByApi(request, access, booking.id) : null;
      made.push({ booking, paymentId, destination, plan, departure });
    }
  });
  const myBookings = new MyBookingsPage(page);
  if (open) await myBookings.open();
  return { myBookings, customer, made, settings, symbol: settings.currency_symbol };
}

/** A date as a booking card shows it: 12/20/2026. */
export const cardDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US');

/** A date as the change window shows it: Dec 20, 2026. */
export const windowDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

/** Whole days from today's date to this date (2027-03-01). */
export const daysAway = (iso) =>
  Math.round((new Date(`${iso}T00:00:00`) - daysFromToday(0)) / (24 * 60 * 60 * 1000));

/** The refund rule that applies this many days before check-in: its percent, or 0. */
export const refundPercent = (rules, days) => rules.find((r) => days >= r.days)?.percent ?? 0;
