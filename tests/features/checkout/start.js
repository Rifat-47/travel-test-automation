// Shared start for the checkout tests: a new customer with a booking waiting for payment.
import { CheckoutPage } from '../../../pages/checkout/checkout.page.js';
import { createBooking } from '../../../services/bookingsApi.js';
import { bookable, siteSettings } from '../../../services/siteApi.js';

/**
 * Signs in a new customer, makes them a booking on the departure with the most places and
 * opens its payment page. `guests`: places to book; `coupon`: a coupon to book with;
 * `open`: whether to open the payment page. The booking is removed after the test.
 */
export async function startCheckout(
  { page, request, signedIn, madeBookings },
  { guests = 1, coupon, open = true } = {},
) {
  const settings = await siteSettings(request);
  const { destination, plan, departure } = await bookable(request, guests);
  let booking;
  const customer = await signedIn('/', {}, async ({ access }) => {
    booking = await createBooking(request, access, {
      departure,
      guests,
      couponCode: coupon?.code,
    });
    madeBookings.push(booking.id);
  });
  const checkout = new CheckoutPage(page);
  if (open) await checkout.open(booking.id);
  return { checkout, customer, booking, destination, plan, departure, settings };
}

/** A date as the summary shows it: 12/20/2026. */
export const summaryDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US');

/** "m:ss", as the time left shows it, read back as seconds. */
export const secondsOf = (shown) => {
  const [minutes, seconds] = shown.split(':').map(Number);
  return minutes * 60 + seconds;
};
