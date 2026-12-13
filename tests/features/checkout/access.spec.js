import { bookingTest as test, expect } from '../../../fixtures/test.js';
import { newCustomer } from '../../../data/customers.js';
import { CheckoutPage } from '../../../pages/checkout/checkout.page.js';
import { registerByApi } from '../../../services/authApi.js';
import { createBooking } from '../../../services/bookingsApi.js';
import { BOOKING, changeReply } from '../../../services/fakeReplies.js';
import { bookable } from '../../../services/siteApi.js';
import { startCheckout } from './start.js';

// A booking the site does not find is reported only after the page has asked a few times.
const NOT_FOUND_WAIT = { timeout: 20_000 };

/** Makes a booking waiting for payment for a new customer of its own; returns its number. */
async function someonesBooking(request, madeBookings) {
  const { departure } = await bookable(request);
  const { access } = await registerByApi(request, newCustomer());
  const { id } = await createBooking(request, access, { departure });
  madeBookings.push(id);
  return id;
}

test('TRV-10-CHK01 A guest is sent to Login', async ({ page, request, madeBookings }) => {
  const id = await someonesBooking(request, madeBookings);
  await new CheckoutPage(page).open(id);
  await expect(page).toHaveURL(/\/login$/);
});

test('TRV-10-CHK02 An unknown booking is not found', async ({ page, signedIn }) => {
  await signedIn('/checkout/999999999');
  const checkout = new CheckoutPage(page);
  await expect(checkout.notFound).toBeVisible(NOT_FOUND_WAIT);
  await checkout.backToProfile.click();
  await expect(page).toHaveURL(/\/profile$/);
});

test("TRV-10-CHK03 Another customer's booking cannot be opened", async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const id = await someonesBooking(request, madeBookings);
  await signedIn(`/checkout/${id}`);
  const checkout = new CheckoutPage(page);
  await expect(checkout.notFound).toBeVisible(NOT_FOUND_WAIT);
  await expect(checkout.heading).toHaveCount(0);
  await expect(checkout.totalDueLabel).toHaveCount(0);
});

test('TRV-10-CHK04 A paid booking is not offered for payment', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { checkout, booking } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { open: false },
  );
  // Paying for real is TRV-10-CHK24; here the booking only reads as paid.
  await changeReply(page, BOOKING(booking.id), (b) => ({ ...b, status: 'confirmed' }));
  await checkout.open(booking.id);
  await expect(checkout.stateHeading).toHaveText('Booking already confirmed');
  await expect(checkout.stateText).toHaveText(
    'This booking has already been paid and is confirmed.',
  );
  await expect(checkout.viewMyBookings).toBeVisible();
  await expect(checkout.bookAgain).toHaveCount(0);
  await expect(checkout.card).toHaveCount(0);
  await expect(checkout.noMethods).toHaveCount(0);
});

test('TRV-10-CHK05 A cancelled booking explains why', async ({
  page,
  request,
  signedIn,
  madeBookings,
}) => {
  const { checkout, booking, destination } = await startCheckout(
    { page, request, signedIn, madeBookings },
    { open: false },
  );
  // Letting the time really run out would email the customer, so the booking only reads so.
  await changeReply(page, BOOKING(booking.id), (b) => ({ ...b, status: 'cancelled' }));
  await checkout.open(booking.id);
  await expect(checkout.stateHeading).toHaveText('Booking cancelled');
  await expect(checkout.stateText).toHaveText(
    'This booking was cancelled because the slot reservation expired. Please make a new booking.',
  );
  await expect(checkout.viewMyBookings).toBeVisible();
  await checkout.bookAgain.click();
  await expect(page).toHaveURL(new RegExp(`/destinations/${destination.slug}$`));
});
