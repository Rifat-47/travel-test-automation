// The payment page, /checkout/<booking number>: time left, booking summary, payment methods,
// Stripe's card form and the refund policy.

/** A test card typed into Stripe's card form. Any future expiry date, CVC and postcode work. */
export const PAID_CARD = '4242 4242 4242 4242';
export const DECLINED_CARD = '4000 0000 0000 0002';

/** The class a payment method has while it is chosen. */
export const CHOSEN = /(^|\s)border-teal-500(\s|$)/;

export class CheckoutPage {
  constructor(page) {
    this.page = page;

    this.backToDestination = page.getByRole('link', { name: '← Back to destination' });
    this.heading = page.getByRole('heading', { name: 'Complete your payment' });
    this.intro = page.getByText('Your booking will be confirmed once payment is received.', {
      exact: true,
    });

    // What shows instead of the page when the booking cannot be paid.
    this.notFound = page.getByText('Booking not found.', { exact: true });
    this.backToProfile = page.getByRole('link', { name: 'Back to profile' });
    this.stateHeading = page.getByRole('heading', { level: 2 });
    this.stateText = this.stateHeading.locator('xpath=following-sibling::p');
    this.viewMyBookings = page.getByRole('link', { name: 'View My Bookings' });
    this.bookAgain = page.getByRole('link', { name: 'Book Again' });

    this.timeLeftLabel = page.getByText('Slot reserved — complete payment before time runs out', {
      exact: true,
    });
    this.timeLeft = this.timeLeftLabel.locator('xpath=following-sibling::span');
    this.expired = page.getByText('Slot reservation expired', { exact: true });
    this.expiredText = page.getByText(
      'Your slot has been released and this booking was cancelled. Please make a new booking.',
      { exact: true },
    );

    this.totalDueLabel = page.getByText('Total due', { exact: true });
    this.totalDue = this.totalDueLabel.locator('xpath=following-sibling::span');
    this.summary = this.totalDueLabel.locator(
      'xpath=ancestor::div[contains(@class,"rounded-2xl")][1]',
    );
    this.photo = this.summary.locator('img');
    this.subtotal = this.summary
      .getByText('Subtotal', { exact: true })
      .locator('xpath=following-sibling::span');
    this.promo = this.summary.locator('span', { hasText: /^Promo code/ });
    this.promoSaving = this.promo.locator('xpath=following-sibling::span');

    this.methodsLabel = page.getByText('Select payment method', { exact: true });
    this.card = page.getByRole('button', { name: /Credit \/ Debit Card/ });
    this.cardDescription = this.card.getByText('Powered by Stripe — Visa, Mastercard, Amex', {
      exact: true,
    });
    this.noMethods = page.getByText(
      'No payment methods are currently available. Please contact support.',
      { exact: true },
    );
    this.networkError = page.getByText("Couldn't load payment form — network error.", {
      exact: true,
    });
    this.tryAgain = page.getByRole('button', { name: 'Try again', exact: true });

    this.payNow = page.getByRole('button', { name: /^(Pay Now|Processing…)$/ });
    this.cardForm = page.locator('form').filter({ has: this.payNow });
    this.cardBox = this.cardForm.locator('iframe').first();
    this.cardError = this.cardForm.locator('p.text-red-500');
    this.secureNote = page.getByText(
      '🔒 Your payment is secured by Stripe. We never store your card details.',
      { exact: true },
    );

    this.refundLabel = page.getByText('Refund Policy', { exact: true });
    // One row per refund rule, then the no-refund row; a single row when there are no rules.
    this.refundRows = this.refundLabel.locator('xpath=..').locator('div.rounded-lg');
    this.refundRanges = this.refundRows.locator('> span:first-child');
    this.refundAmounts = this.refundRows.locator('> span:last-child');
    this.refundNote = page.getByText(/^Refunds are processed back to your original payment method/);
  }

  /** A short message the site shows at the top of the page. */
  notice(text) {
    return this.page.getByRole('status').filter({ hasText: text });
  }

  async open(bookingId) {
    await this.page.goto(`/checkout/${bookingId}`);
  }

  /** Chooses Credit / Debit Card and waits for Stripe's card form. */
  async chooseCard() {
    await this.card.click();
    await this.cardBox.waitFor();
  }

  /** Types a card into Stripe's form: any future expiry date, any CVC and postcode. */
  async typeCard(number, { expiry = '12 / 34', cvc = '123', postcode = '12345' } = {}) {
    const frame = this.cardBox.contentFrame();
    await frame.locator('input[name="cardnumber"]').pressSequentially(number);
    if (number.replaceAll(' ', '').length < 16) return;
    await frame.locator('input[name="exp-date"]').pressSequentially(expiry);
    await frame.locator('input[name="cvc"]').pressSequentially(cvc);
    const postal = frame.locator('input[name="postal"]');
    if (await postal.isVisible()) await postal.pressSequentially(postcode);
  }

  /** Clears the card number box, for typing another card. */
  async clearCard() {
    const frame = this.cardBox.contentFrame();
    for (const name of ['cardnumber', 'exp-date', 'cvc', 'postal']) {
      const box = frame.locator(`input[name="${name}"]`);
      if (await box.isVisible()) await box.clear();
    }
  }

  /** Types the card and clicks Pay Now. */
  async pay(number) {
    await this.typeCard(number);
    await this.payNow.click();
  }
}
