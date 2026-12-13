// Profile (/profile): the customer's details and picture, My Bookings, and changing the password.
export class ProfilePage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1 });
    this.username = this.heading.locator('xpath=following-sibling::p');
    this.bookingsTab = this.tab('My Bookings');

    // Details
    this.firstName = page.locator('input[name="first_name"]');
    this.lastName = page.locator('input[name="last_name"]');
    this.email = page.locator('input[name="email"]');
    this.phone = page.locator('input[name="phone"]');
    this.bio = page.locator('textarea[name="bio"]');
    this.bioCount = page.getByText(/^\d+\/500$/);
    this.save = page.getByRole('button', { name: /^(Save Changes|Saving…)$/ });

    // Picture
    this.photo = page.getByRole('img', { name: 'Profile', exact: true });
    this.initials = page.locator('div.w-24.h-24.rounded-full');
    this.changePhoto = page.getByRole('button', { name: 'Change profile picture' });
    this.removePhoto = page.getByRole('button', { name: 'Remove profile picture' });
    this.photoFile = page.locator('input[type="file"]');

    // Password
    this.currentPassword = page.locator('input[name="old_password"]');
    this.newPassword = page.locator('input[name="new_password"]');
    this.confirmPassword = page.locator('input[name="new_password2"]');
    this.changePassword = page.getByRole('button', { name: /^(Change Password|Changing…)$/ });
  }

  /** One of the tabs under the customer's name. */
  tab(name) {
    return this.page.getByRole('button', { name, exact: true });
  }

  /** The block of a box: its label, the box and any message under it. */
  field(box) {
    return box.locator('xpath=ancestor::div[label][1]');
  }

  /** The show/hide button of a password box. */
  eye(box) {
    return box.locator('xpath=following-sibling::button');
  }

  /** A short message at the bottom of the page. */
  message(text) {
    return this.page.getByRole('status').filter({ hasText: text });
  }

  async open() {
    await this.page.goto('/profile');
  }

  /** Opens Profile and waits for the details. */
  async openDetails() {
    await this.open();
    await this.firstName.waitFor();
  }

  /** Opens Profile on the Password tab. */
  async openPassword() {
    await this.open();
    await this.tab('Password').click();
    await this.currentPassword.waitFor();
  }
}
