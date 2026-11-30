// My Wishlist (/wishlist), and the wishlist hearts found on destination cards and pages.

export const SAVE = 'Save to wishlist';
export const REMOVE = 'Remove from wishlist';

/** The wishlist heart inside a card or other part of a page. */
export const heartIn = (scope) =>
  scope.getByRole('button', { name: /^(Save to|Remove from) wishlist$/ });

/** The filled heart shown once a destination is saved; an empty heart has no fill. */
export const filledHeart = (heart) => heart.locator('svg.fill-red-500');

/** The short messages the site shows after a heart is clicked. */
export function wishlistMessages(page) {
  return {
    saved: page.getByText('Saved to wishlist', { exact: true }),
    removed: page.getByText('Removed from wishlist', { exact: true }),
    failed: page.getByText('Something went wrong. Please try again.', { exact: true }),
  };
}

/** A destination's card, by its address name, in any part of a page. */
export const cardFor = (scope, slug) => scope.locator(`a[href="/destinations/${slug}"]`);

export class WishlistPage {
  constructor(page) {
    this.page = page;
    const main = page.getByRole('main');
    this.heading = main.getByRole('heading', { name: 'My Wishlist', level: 1 });
    this.savedCount = main.getByText(/^\d+ saved destinations?$/);
    this.emptyHeading = main.getByRole('heading', { name: 'No saved destinations yet' });
    this.emptyText = main.getByText(
      'Browse destinations and tap the heart icon to save them here for later.',
      { exact: true },
    );
    this.browse = main.getByRole('link', { name: 'Browse Destinations' });
    this.cards = main.locator('a[href^="/destinations/"]').filter({ has: page.locator('h3') });
    this.loadError = main.getByText(/could not be loaded|couldn't load|failed to load/i);
  }

  /** Opens My Wishlist and waits for it to load (or to fail to). */
  async open() {
    await this.page.goto('/wishlist');
    await this.heading.or(this.loadError).waitFor({ timeout: 20_000 });
  }
}
