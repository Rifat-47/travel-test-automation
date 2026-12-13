// The Reviews part of a destination's page: the reviews, the form for writing one, and the
// notice shown instead of the form to a customer who may not review yet.

/** The page shows a star as lit by its colour only. */
export const LIT = /text-yellow-400/;

/** One review in the list. */
export class ReviewCard {
  constructor(root) {
    this.root = root;
    this.name = root.locator('p.font-semibold');
    this.stars = root.getByRole('button', { name: '★' });
    this.date = root.locator('p.text-xs');
    this.title = root.locator('h5');
    this.body = root.locator('p.leading-relaxed');
    this.edit = root.getByRole('button', { name: 'Edit', exact: true });
    this.delete = root.getByRole('button', { name: 'Delete', exact: true });
    // While being changed.
    this.titleBox = root.locator('input');
    this.bodyBox = root.locator('textarea');
    this.save = root.getByRole('button', { name: 'Save', exact: true });
    this.cancel = root.getByRole('button', { name: 'Cancel', exact: true });
  }

  /** The number of lit stars. */
  async rating() {
    const classes = await this.stars.evaluateAll((stars) => stars.map((s) => s.className));
    return classes.filter((c) => LIT.test(c)).length;
  }

  /** Chooses a rating while the review is being changed. */
  async rate(stars) {
    await this.stars.nth(stars - 1).click();
  }
}

export class ReviewsSection {
  constructor(page) {
    this.page = page;
    const main = page.getByRole('main');
    this.heading = main.getByRole('heading', { level: 3, name: /^Reviews/ });
    this.root = this.heading.locator('xpath=..');
    this.count = this.heading.locator('span');
    this.empty = this.root.getByText('No reviews yet. Be the first to share your experience!', {
      exact: true,
    });
    // The reviews: white cards (the notices are tinted, and the form is a form).
    this.cards = this.root.locator(':scope > div.bg-white');

    // Writing a review.
    this.form = this.root.locator('form');
    this.formHeading = this.form.getByRole('heading', { name: 'Write a Review' });
    this.stars = this.form.getByRole('button', { name: '★' });
    this.title = this.form.getByPlaceholder('Review title');
    this.body = this.form.getByPlaceholder('Share your experience...');
    this.titleCount = this.form.getByText(/^\d+\/100$/);
    this.bodyCount = this.form.getByText(/^\d+\/2000$/);
    this.submit = this.form.getByRole('button', { name: /^(Submit Review|Submitting\.\.\.)$/ });

    // Shown instead of the form.
    this.notice = this.root.locator(':scope > div.flex.gap-4');
    this.verifiedNotice = this.notice.filter({ hasText: 'Reviews are for verified travellers' });
    this.bookedNotice = this.notice.filter({ hasText: "You're all booked!" });
    this.viewTourPlans = this.notice.getByRole('link', { name: 'View tour plans →' });
  }

  /** A review in the list. */
  card(n) {
    return new ReviewCard(this.cards.nth(n));
  }

  /** The review by the customer with this name. */
  cardBy(name) {
    return new ReviewCard(this.cards.filter({ has: this.page.getByText(name, { exact: true }) }));
  }

  /** The number of lit stars in the form. */
  async rating() {
    const classes = await this.stars.evaluateAll((stars) => stars.map((s) => s.className));
    return classes.filter((c) => LIT.test(c)).length;
  }

  /** Fills in the form: { rating, title, body }; leaves out what is not given. */
  async write({ rating, title, body }) {
    if (rating) await this.stars.nth(rating - 1).click();
    if (title != null) await this.title.fill(title);
    if (body != null) await this.body.fill(body);
  }

  /** A short message at the bottom of the page. */
  message(text) {
    return this.page.getByRole('status').filter({ hasText: text });
  }

  /** A message under a box of the form. */
  formError(text) {
    return this.form.getByText(text, { exact: true });
  }
}
