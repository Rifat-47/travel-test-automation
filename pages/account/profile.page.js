export class ProfilePage {
  constructor(page) {
    this.page = page;
    this.firstName = page.locator('input[name="first_name"]');
    this.lastName = page.locator('input[name="last_name"]');
    this.email = page.locator('input[name="email"]');
    this.bookingsTab = this.tab('My Bookings');
  }

  /** One of the tabs under the customer's name. */
  tab(name) {
    return this.page.getByRole('button', { name, exact: true });
  }

  async open() {
    await this.page.goto('/profile');
  }
}
