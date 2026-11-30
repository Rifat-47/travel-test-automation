// A destination's own page: /destinations/<address name>.

/** The page shows which photo, thumbnail, dot or tab is chosen by its colour only. */
export const CHOSEN = {
  thumbnail: /border-teal-500/,
  dot: /\bw-4\b/,
  tab: /text-teal-600/,
};

export class DestinationDetailsPage {
  constructor(page) {
    this.page = page;
    const main = page.getByRole('main');
    this.main = main;

    this.heading = main.getByRole('heading', { level: 1 });
    this.breadcrumb = main.getByRole('navigation').first();
    // The wishlist heart next to the name, for a signed-in customer.
    this.heart = this.heading.locator('xpath=..').getByRole('button', { name: /wishlist$/ });
    // The block with the name, rating, price, tagline and share buttons.
    this.titleBlock = this.heading.locator('xpath=../../../..');
    this.subtitle = this.heading.locator('xpath=../following-sibling::p');
    this.stars = this.titleBlock.getByRole('button', { name: '★' });
    this.litStars = this.stars.and(page.locator('.text-yellow-400'));
    this.reviewCount = this.titleBlock.getByText(/^\(\d+\)$/);
    this.fromPrice = this.titleBlock.locator('p').filter({ hasText: /^From/ });
    this.description = main
      .getByRole('heading', { name: 'About this destination' })
      .locator('xpath=following-sibling::p');
    this.notFound = main.getByText('Destination not found', { exact: true });
    this.backToDestinations = main.getByRole('link', { name: 'Back to destinations' });
    this.loadFailure = main.getByText(/could not be loaded|failed to load/i);

    // Photos
    this.photo = main.locator('img.cursor-zoom-in');
    this.photoCaption = this.photo.locator('xpath=following-sibling::div/p');
    this.nextPhoto = main.getByRole('button', { name: 'Next image' });
    this.previousPhoto = main.getByRole('button', { name: 'Previous image' });
    this.openFullscreen = main.getByRole('button', { name: 'Open fullscreen' });
    this.thumbnails = main.getByRole('button', { name: /^View image \d+$/ });
    this.dots = main.getByRole('button', { name: /^Go to image \d+$/ });

    // Full-screen view
    this.fullscreen = page.locator('div.fixed.inset-0').filter({ hasText: /\d+ \/ \d+/ });
    this.fullscreenCount = this.fullscreen.getByText(/^\d+ \/ \d+$/);
    this.fullscreenPhoto = this.fullscreen.locator('img').first();
    this.fullscreenClose = this.fullscreen.getByRole('button', { name: 'Close' });
    this.fullscreenPrevious = this.fullscreen.getByRole('button', {
      name: 'Previous',
      exact: true,
    });
    this.fullscreenNext = this.fullscreen.getByRole('button', { name: 'Next', exact: true });
    this.fullscreenThumbnails = this.fullscreen.locator('div.overflow-x-auto button');
    this.swipeHint = this.fullscreen.getByText('Swipe to navigate');

    // Share
    this.shareRow = this.titleBlock.getByText('Share:', { exact: true });
    this.shareButtons = this.titleBlock.getByRole('button', {
      name: /^(Share on |Copy link|Link copied)/,
    });
    this.copyLink = this.titleBlock.getByRole('button', { name: /^(Copy link|Link copied)$/ });

    // Tour plans
    this.plans = page.locator('#tour-plans');
    this.plansHeading = main.getByRole('heading', { name: 'Tour Plans' });
    this.planTabs = this.plans.locator('button:not([aria-expanded])');
    this.noItinerary = this.plans.getByText('No itinerary available for this plan.');
    this.itineraryHeading = this.plans.getByRole('heading', { name: /^Itinerary/ });
    this.days = this.plans.locator('button[aria-expanded]');

    // The panel for guests
    this.signInPrompt = main.getByText('Sign in to book this destination');
    this.guestPrice = this.signInPrompt.locator('xpath=preceding-sibling::p');
    this.loginToBook = main.getByRole('link', { name: 'Login to Book' });
    this.register = main.getByRole('link', { name: "Don't have an account? Register" });

    // The booking panel, signed in
    this.panel = main.locator('form');
    this.panelPlan = this.panel.locator('> div').first();
    this.pickDeparture = this.panel.getByText('Pick a Departure', { exact: true });
    this.selectDate = this.panel.getByText('Select a highlighted date to book.');
    this.noDepartures = this.panel.getByText('No upcoming departures available.');
    this.calendar = this.panel.locator('.rdp');
    this.calendarMonth = this.panel.locator('.rdp-caption_label');
    this.previousMonth = this.panel.getByRole('button', { name: 'Go to previous month' });
    this.nextMonth = this.panel.getByRole('button', { name: 'Go to next month' });
    // The calendar's day buttons; empty cells before the 1st are not buttons.
    this.calendarDays = this.panel.locator('button.rdp-day');
    this.departureDate = this.panel
      .getByText('Departure', { exact: true })
      .locator('xpath=following-sibling::p');
    this.returnDate = this.panel
      .getByText('Return', { exact: true })
      .locator('xpath=following-sibling::p');
    this.slotsLeft = this.panel.locator('p.text-center').filter({ hasText: /slots? available$/ });
    this.clearDeparture = this.panel.getByRole('button', { name: 'Clear', exact: true });
    this.noTours = this.panel.getByText('No tours available yet');
    this.contactUs = this.panel.getByRole('link', { name: 'contact us' });
    this.bookNow = this.panel.getByRole('button', { name: 'Book Now' });

    // Related destinations
    this.related = main.locator('section').filter({
      has: page.getByRole('heading', { name: 'You might also like' }),
    });
    this.relatedHeading = main.getByRole('heading', { name: 'You might also like' });
    // A desktop shows the cards in a grid; a phone shows them in one row that scrolls sideways.
    this.relatedGridCards = this.related
      .locator('> div')
      .first()
      .locator('a[href^="/destinations/"]');
    this.relatedRow = this.related.locator('> div').nth(1);
    this.relatedRowCards = this.relatedRow.locator('a[href^="/destinations/"]');
  }

  /** Opens a destination's page and waits for its name. */
  async open(slug) {
    await this.page.goto(`/destinations/${slug}`);
    await this.heading.waitFor();
  }

  /** A plan's tab, by the plan's name. */
  planTab(name) {
    return this.planTabs.filter({ hasText: name });
  }

  /** The folding part of a day of the itinerary, under its row. */
  dayBody(day) {
    return day.locator('xpath=following-sibling::div');
  }

  /** A day of the shown month in the calendar, by its number. */
  calendarDay(number) {
    return this.panel.getByRole('gridcell', { name: String(number), exact: true });
  }

  /** Waits for the booking panel to finish loading the chosen plan's departures. */
  async departuresLoaded() {
    await this.panel
      .getByText(/^(Select a highlighted date to book\.|No upcoming departures available\.)$/)
      .waitFor();
  }

  /** Moves the calendar forward to the month with this heading. */
  async showMonth(heading) {
    for (let i = 0; i < 24 && (await this.calendarMonth.innerText()) !== heading; i++) {
      await this.nextMonth.click();
    }
  }

  /** Swipes across an element with one finger, left for a negative distance. */
  async swipe(target, distance) {
    await target.evaluate((element, dx) => {
      const box = element.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const touch = (clientX) =>
        new globalThis.Touch({ identifier: 1, target: element, clientX, clientY: y });
      element.dispatchEvent(
        new globalThis.TouchEvent('touchstart', {
          bubbles: true,
          touches: [touch(x)],
          changedTouches: [touch(x)],
        }),
      );
      element.dispatchEvent(
        new globalThis.TouchEvent('touchend', {
          bubbles: true,
          touches: [],
          changedTouches: [touch(x + dx)],
        }),
      );
    }, distance);
  }
}

/** How tall an element is on screen, in pixels. */
export const heightOf = (locator) => locator.evaluate((e) => e.getBoundingClientRect().height);
