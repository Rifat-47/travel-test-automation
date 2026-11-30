// The booking panel on a destination's page, for a signed-in customer: guests, message,
// price summary, promo code and Book Now. Plan tabs and the calendar are on DestinationDetailsPage.
import { dayOf, shownMonth } from '../../data/departures.js';
import { DestinationDetailsPage } from './destination-details.page.js';

export class BookingPanel {
  constructor(page) {
    this.page = page;
    this.details = new DestinationDetailsPage(page);
    const panel = this.details.panel;
    this.panel = panel;

    this.guests = panel.locator('input[type="number"]');
    this.guestsError = this.guests.locator('xpath=following-sibling::p');
    // The places left next to the Guests label.
    this.guestsSlots = panel
      .getByText('Guests', { exact: true })
      .locator('xpath=following-sibling::span');
    this.departureError = panel.getByText(
      /^(Please select a departure date|This departure is not available\.)$/,
    );

    this.messageLabel = panel.getByText(/^Message\s*\(optional\)$/);
    this.message = panel.locator('textarea');
    this.messageCount = panel.getByText(/^\d+\/500$/);
    this.messageLimit = panel.getByText('Maximum 500 characters reached', { exact: true });

    this.priceLine = panel.getByText(/ × \d+ guests?$/);
    this.priceLineAmount = this.priceLine.locator('xpath=following-sibling::span');
    this.estimatedTotalLabel = panel.getByText('Estimated total', { exact: true });
    this.estimatedTotal = this.estimatedTotalLabel.locator('xpath=following-sibling::span');
    this.serviceFeeNote = panel.getByText('Service fee calculated at checkout', { exact: true });

    this.promoLabel = panel.getByText('Promo Code', { exact: true });
    this.promoSection = this.promoLabel.locator('xpath=..');
    this.promoBox = panel.getByPlaceholder('Enter promo code');
    this.apply = panel.getByRole('button', { name: 'Apply', exact: true });
    this.removeCoupon = panel.getByRole('button', { name: 'Remove coupon' });
    this.appliedCode = this.removeCoupon.locator('xpath=preceding-sibling::div/p[1]');
    this.saving = this.removeCoupon.locator('xpath=preceding-sibling::div/p[2]');
    this.promoError = this.promoSection.locator('p.text-red-500');

    this.bookNow = panel.getByRole('button', { name: /^(Book Now|Booking…)$/ });
    this.paymentNote = panel.getByText(
      "You'll be taken to the payment page to complete your booking.",
      { exact: true },
    );
  }

  /** A short message the site shows at the top of the page. */
  notice(text) {
    return this.page.getByRole('status').filter({ hasText: text });
  }

  /** Opens the destination, chooses the plan and waits for its departures. */
  async open(destinationSlug, plan) {
    await this.details.open(destinationSlug);
    await this.details.planTab(plan.name).click();
    await this.details.departuresLoaded();
  }

  /** Picks a departure in the calendar. */
  async pick(departure) {
    await this.details.showMonth(shownMonth(departure.date));
    await this.details.calendarDay(dayOf(departure.date)).click();
    await this.details.departureDate.waitFor();
  }

  /** Types a promo code and clicks Apply. */
  async applyCoupon(code) {
    await this.promoBox.fill(code);
    await this.apply.click();
  }
}
