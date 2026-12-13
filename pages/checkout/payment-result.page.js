// The pages after paying: /payment/success and /payment/failed.

export class PaymentResultPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1 });
    this.text = this.heading.locator('xpath=following-sibling::p[1]');

    this.amountPaid = this.detail('Amount paid');
    this.gateway = this.detail('Gateway');
    this.bookingNumber = this.detail('Booking #');

    this.viewMyBookings = page.getByRole('link', { name: 'View My Bookings', exact: true });
    this.exploreMore = page.getByRole('link', { name: 'Explore More', exact: true });
    this.tryAgain = page.getByRole('link', { name: 'Try Again', exact: true });
    this.goToMyBookings = page.getByRole('link', { name: 'Go to My Bookings', exact: true });
    this.backToDestinations = page.getByRole('link', { name: 'Back to Destinations', exact: true });
    this.help = page.getByText(/^Need help\?/);
    this.contactUs = page.getByRole('link', { name: 'Contact us', exact: true });
  }

  /** The value next to a label in the payment details. */
  detail(label) {
    return this.page.getByText(label, { exact: true }).locator('xpath=following-sibling::span');
  }

  async openSuccess(paymentId) {
    await this.page.goto(
      paymentId ? `/payment/success?payment_id=${paymentId}` : '/payment/success',
    );
  }

  async openFailed(params = {}) {
    const query = new URLSearchParams(params).toString();
    await this.page.goto(query ? `/payment/failed?${query}` : '/payment/failed');
  }
}
