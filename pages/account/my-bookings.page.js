// My Bookings, the Profile tab listing the customer's bookings: the booking cards, the cancel
// window, the change window and the window for paying a change's difference.
import { cardBoxIn, typeCard } from '../checkout/card-form.js';

/** The value next to a label in a breakdown: the span after the label's span. */
const valueOf = (owner, label) =>
  owner.getByText(label, { exact: true }).locator('xpath=following-sibling::span');

/** One booking's card. */
export class BookingCard {
  constructor(root) {
    this.root = root;
    this.photo = root.locator('img').first();
    this.name = root.locator('a[href^="/destinations/"]');
    this.plan = this.name.locator('xpath=following-sibling::p');
    // The status pill: rounded, with text (the banners' dots are rounded too).
    this.status = root.locator('span.rounded-full.text-xs');
    this.dates = root.getByText(/ → /);
    this.daysAndGuests = root.getByText(/^\d+ days? · \d+ guests?$/);
    this.total = root.locator('p.font-semibold.text-teal-600');
    this.message = root.locator('p.italic');

    this.timeLeft = root.getByText(/^(Slot reserved · \d+:\d{2} left|Hurry! Slot expires in)/);
    this.expired = root.getByText('Slot reservation expired — your slot was released', {
      exact: true,
    });
    this.payNowLink = root.getByRole('link', { name: 'Pay now →' });
    this.tryPaying = root.getByRole('link', { name: 'Try paying →' });
    this.completePayment = root.getByRole('link', { name: 'Complete Payment' });
    this.cancel = root.getByRole('button', { name: /^(Cancel booking|Cancelling…)$/ });
    this.modify = root.getByRole('button', { name: 'Modify Booking', exact: true });
    this.modifyClosed = root.getByText(/^Modifications closed — departure in/);
    this.paidBanner = root.getByText('Payment received — booking confirmed!', { exact: true });
    // The teal banner after a cancellation or a change, which repeats the message.
    this.doneBanner = root.locator('div.bg-teal-600 > span').last();

    this.chargeBanner = root.getByText(/^(Modification payment of|Hurry!.*modification charge)/);
    this.chargePayNow = root.getByRole('button', { name: 'Pay now →' });
    this.revert = root.getByRole('button', { name: 'Revert', exact: true });
    this.revertQuestion = root.getByText(
      'Revert this modification? Your original booking dates and price will be restored.',
      { exact: true },
    );
    this.confirmRevert = root.getByRole('button', { name: /^(Confirm Revert|Reverting…)$/ });
    this.keepModification = root.getByRole('button', { name: 'Keep modification' });
    this.payModification = root.getByRole('button', { name: /^Pay modification/ });
    this.modifyBlocked = root.getByText(
      'Modify unavailable — pay or revert the pending charge first',
      { exact: true },
    );

    // The progress steps under the card: a circle and a label for each.
    this.steps = root.locator('div.flex.flex-col.items-center');
    this.stepLabels = this.steps.locator('> span');
  }

  /** A progress step's circle, by its label. */
  stepCircle(label) {
    return this.steps.filter({ hasText: label }).locator('> div');
  }
}

/** The window for cancelling a paid booking. */
export class CancelWindow {
  constructor(page) {
    this.root = page.locator('div.fixed.inset-0').filter({
      has: page.getByRole('heading', { name: 'Cancel Booking' }),
    });
    this.subtitle = this.root.getByRole('heading').locator('xpath=following-sibling::p');
    this.outcome = this.root.getByText(/^(Partial refund will be issued|No refund applies)$/);
    this.outcomeText = this.outcome.locator('xpath=following-sibling::p');
    this.total = valueOf(this.root, 'Booking total');
    this.refundLabel = this.root.getByText(/^Refund \(\d+%\)$/);
    this.refund = this.refundLabel.locator('xpath=following-sibling::span');
    this.forfeited = valueOf(this.root, 'Amount forfeited');
    this.policyLabel = this.root.getByText('Cancellation refund policy:', { exact: true });
    this.policyLines = this.policyLabel.locator('xpath=following-sibling::p');
    this.confirm = this.root.getByRole('button', {
      name: /^(Confirm Cancellation|Cancelling…)$/,
    });
    this.keep = this.root.getByRole('button', { name: 'Keep Booking' });
  }
}

/** The window for changing a paid booking, through its edit, confirm and payment steps. */
export class ModifyWindow {
  constructor(page) {
    this.page = page;
    this.root = page.locator('div.fixed.inset-0').filter({ has: page.getByRole('heading') });
    this.title = this.root.getByRole('heading').first();
    this.subtitle = this.title.locator('xpath=following-sibling::p');
    this.close = this.root.getByRole('button', { name: 'Close' });

    // Edit step
    this.currentDeparture = this.root
      .getByText('Current Departure', { exact: true })
      .locator('xpath=following-sibling::p');
    this.plan = this.root.getByText('Plan', { exact: true }).locator('xpath=following-sibling::p');
    this.couponWarning = this.root.getByText('Your promo code will be removed', { exact: true });
    this.couponWarningText = this.couponWarning.locator('xpath=following-sibling::p');
    this.plansLabel = this.root.getByText('Change Plan (optional)', { exact: true });
    this.planOptions = this.plansLabel.locator('xpath=following-sibling::div[1]').locator('button');
    this.noDates = this.root.getByText('No available departures for this plan.', { exact: true });
    this.newDeparture = this.root
      .getByText('New Departure', { exact: true })
      .locator('xpath=following-sibling::p');
    this.returnDate = this.root
      .getByText('Return', { exact: true })
      .locator('xpath=following-sibling::p');
    this.guestsSlots = this.root
      .getByText('Guests', { exact: true })
      .locator('xpath=following-sibling::span');
    this.fewer = this.root.getByRole('button', { name: '−', exact: true });
    this.more = this.root.getByRole('button', { name: '+', exact: true });
    this.guests = this.fewer.locator('xpath=following-sibling::span[1]');
    this.estimate = valueOf(this.root, 'New estimated total');
    this.estimateNote = this.root.getByText(/ (more|less) — /);
    this.error = this.root.locator('div.bg-red-50');
    this.save = this.root.getByRole('button', {
      name: /^(Save Changes|Review & Confirm →|Saving…)$/,
    });
    this.cancel = this.root.getByRole('button', { name: 'Cancel', exact: true });

    // Confirm step
    this.outcome = this.root.getByText(
      /^(Additional charge required|Partial refund will be issued|No refund applies)$/,
    );
    this.outcomeText = this.outcome.locator('xpath=following-sibling::p');
    this.currentTotal = valueOf(this.root, 'Current total');
    this.promoRemovedLabel = this.root.getByText(/^Promo removed/);
    this.promoRemoved = this.promoRemovedLabel.locator('xpath=following-sibling::span');
    this.newTotal = valueOf(this.root, 'New total (full price)');
    this.extraCharge = valueOf(this.root, 'Extra charge');
    this.reduction = valueOf(this.root, 'Price reduction');
    this.refundLabel = this.root.getByText(/^(Refund \(\d+% of reduction\)|Refund amount)$/);
    this.refund = this.refundLabel.locator('xpath=following-sibling::span');
    this.confirm = this.root.getByRole('button', {
      name: /^(Confirm Modification|Confirm & Pay .*|Saving…)$/,
    });
    this.back = this.root.getByRole('button', { name: '← Go Back' });

    // Payment step
    this.chargeNote = this.root.getByText(/^Your booking was updated\./);
    this.payForm = this.root.locator('form').filter({ has: page.locator('iframe') });
    this.cardBox = cardBoxIn(this.payForm);
    this.pay = this.root.getByRole('button', { name: /^(Pay .+|Processing…)$/ });
  }

  /** A plan to choose, by its name. */
  planOption(name) {
    return this.planOptions.filter({ hasText: name });
  }

  /** A day of the shown month in the calendar. */
  calendarDay(day) {
    return this.root.locator('[role="grid"]').getByRole('gridcell', {
      name: String(day),
      exact: true,
    });
  }

  /** Moves the calendar to the month of this date (2027-03-01), a month at a time. */
  async showMonth(iso) {
    const target = new Date(`${iso}T00:00:00`);
    const grid = this.root.getByRole('grid');
    const monthIndex = (date) => date.getFullYear() * 12 + date.getMonth();
    // The shown month, from the grid's name: "May 2027".
    const shownIndex = async () =>
      monthIndex(
        new Date(
          `1 ${await grid.evaluate(
            (el) => el.ownerDocument.getElementById(el.getAttribute('aria-labelledby')).textContent,
          )}`,
        ),
      );
    await grid.waitFor();
    for (let i = 0; i < 48; i++) {
      const steps = monthIndex(target) - (await shownIndex());
      if (steps === 0) return;
      const name = steps > 0 ? 'Go to next month' : 'Go to previous month';
      await this.root.getByRole('button', { name }).click();
    }
    throw new Error(`The calendar did not reach ${iso}`);
  }

  /** Picks a date in the calendar. */
  async pickDate(iso) {
    await this.showMonth(iso);
    await this.calendarDay(Number(iso.slice(8, 10))).click();
  }

  /** Types the card in the payment step and pays. */
  async payWith(number) {
    await this.cardBox.waitFor();
    await typeCard(this.cardBox, number);
    await this.pay.click();
  }
}

/** The window for paying a change's difference later. */
export class ModificationPaymentWindow {
  constructor(page) {
    this.root = page.locator('div.fixed.inset-0').filter({
      has: page.getByRole('heading', { name: 'Complete Modification Payment' }),
    });
    this.notice = this.root.getByText('Outstanding payment required', { exact: true });
    this.start = this.root.getByRole('button', { name: /^(Pay .+|Loading…)$/ });
    this.cardBox = cardBoxIn(this.root.locator('form'));
    this.pay = this.root.locator('form').getByRole('button', { name: /^(Pay .+|Processing…)$/ });
  }

  /** Loads the card form, types the card and pays. */
  async payWith(number) {
    await this.start.click();
    await this.cardBox.waitFor();
    await typeCard(this.cardBox, number);
    await this.pay.click();
  }
}

export class MyBookingsPage {
  constructor(page) {
    this.page = page;
    this.tab = page.getByRole('button', { name: 'My Bookings', exact: true });
    this.empty = page.getByText('No bookings yet.', { exact: true });
    this.cards = page
      .locator('div.rounded-2xl.overflow-hidden')
      .filter({ has: page.locator('span.rounded-full.text-xs') });
    this.cancelWindow = new CancelWindow(page);
    this.modifyWindow = new ModifyWindow(page);
    this.modificationPayment = new ModificationPaymentWindow(page);
  }

  /** The nth card, newest first. */
  card(n = 0) {
    return new BookingCard(this.cards.nth(n));
  }

  /** A short message the site shows at the top of the page. */
  notice(text) {
    return this.page.getByRole('status').filter({ hasText: text });
  }

  /** Opens Profile and its My Bookings tab. */
  async open() {
    await this.page.goto('/profile');
    await this.tab.click();
  }
}
