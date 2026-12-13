// Shared start for the booking tests: a new customer on a bookable destination's page.
import { BookingPanel } from '../../../pages/destinations/booking-panel.page.js';
import { bookable, siteSettings } from '../../../services/siteApi.js';

/**
 * Signs in a new customer and opens the plan with the most places, chosen in Tour Plans.
 * `places`: how many places the departure needs; `pick`: whether to pick its date.
 */
export async function startBooking(page, request, signedIn, { places = 1, pick = true } = {}) {
  const settings = await siteSettings(request);
  const { destination, plan, departure } = await bookable(request, places);
  const customer = await signedIn('/');
  const panel = new BookingPanel(page);
  await panel.open(destination.slug, plan);
  if (pick) await panel.pick(departure);
  return {
    panel,
    customer,
    destination,
    plan,
    departure,
    settings,
    fee: settings.service_fee_percent,
  };
}

export const slotsText = (n) => `${n} slot${n === 1 ? '' : 's'} available`;
