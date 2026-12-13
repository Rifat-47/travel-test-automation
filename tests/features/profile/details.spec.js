import { test, expect } from '../../../fixtures/test.js';
import { newEmail } from '../../../data/customers.js';
import { ProfilePage } from '../../../pages/account/profile.page.js';
import { Navbar } from '../../../pages/layout/navbar.page.js';
import { PROFILE, failMethod } from '../../../services/fakeReplies.js';

/** Signs in a new customer (Nora Vance unless given) and opens Profile on the details. */
async function openProfile({ page, signedIn }, names = {}) {
  const customer = await signedIn('/', { firstName: 'Nora', lastName: 'Vance', ...names });
  const profile = new ProfilePage(page);
  await profile.openDetails();
  return { profile, customer };
}

test('TRV-13-PRF01 Profile opens on the details', async ({ page, signedIn }) => {
  const { profile, customer } = await openProfile({ page, signedIn });
  await expect(profile.heading).toHaveText('Hello, Nora');
  await expect(profile.username).toHaveText(`@${customer.email.split('@')[0]}`);
  for (const name of ['Profile', 'My Bookings', 'Password']) {
    await expect(profile.tab(name)).toBeVisible();
  }
  await expect(profile.tab('Profile')).toHaveClass(/text-teal-600/);
  await expect(profile.firstName).toHaveValue('Nora');
  await expect(profile.lastName).toHaveValue('Vance');
  await expect(profile.email).toHaveValue(customer.email);
  await expect(profile.phone).toHaveValue('');
  await expect(profile.phone).toHaveAttribute('placeholder', '+1 234 567 8900');
  await expect(profile.bio).toHaveValue('');
  await expect(profile.bioCount).toHaveText('0/500');
  await expect(profile.save).toHaveText('Save Changes');
});

test('TRV-13-PRF02 New names are saved and shown', async ({ page, signedIn }) => {
  const { profile, customer } = await openProfile({ page, signedIn });
  await profile.firstName.fill('Iris');
  await profile.lastName.fill('Holt');
  await profile.save.click();
  await expect(profile.message('Profile updated!')).toBeVisible();
  await expect(profile.heading).toHaveText('Hello, Iris');
  const navbar = new Navbar(page);
  await navbar.userMenu.click();
  await expect(navbar.accountMenu.getByText('IH', { exact: true }).first()).toBeVisible();
  await expect(navbar.accountMenu.getByText('Iris Holt', { exact: true })).toBeVisible();
  await expect(navbar.accountMenu.getByText(customer.email, { exact: true })).toBeVisible();
  await page.reload();
  await expect(profile.firstName).toHaveValue('Iris');
  await expect(profile.lastName).toHaveValue('Holt');
});

test('TRV-13-PRF03 Phone and bio are saved', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await profile.phone.fill('+44 20 7946 0958');
  await profile.bio.fill('Loves mountains and long train rides.');
  await profile.save.click();
  await expect(profile.message('Profile updated!')).toBeVisible();
  await page.reload();
  await expect(profile.phone).toHaveValue('+44 20 7946 0958');
  await expect(profile.bio).toHaveValue('Loves mountains and long train rides.');
  await expect(profile.bioCount).toHaveText('37/500');
});

test('TRV-13-PRF04 Last name, phone and bio can be emptied', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await profile.phone.fill('555 0100');
  await profile.bio.fill('Short bio.');
  await profile.save.click();
  await expect(profile.message('Profile updated!')).toBeVisible();
  await page.reload();
  await profile.lastName.fill('');
  await profile.phone.fill('');
  await profile.bio.fill('');
  await profile.save.click();
  await expect(profile.message('Profile updated!')).toBeVisible();
  await page.reload();
  await expect(profile.firstName).toHaveValue('Nora');
  await expect(profile.lastName).toHaveValue('');
  await expect(profile.phone).toHaveValue('');
  await expect(profile.bio).toHaveValue('');
});

// Bug 2 in the test case file: the page says the profile is updated, and the name stays as it was.
test('TRV-13-PRF05 The first name cannot be emptied', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await profile.firstName.fill('');
  await profile.save.click();
  await expect(
    profile.field(profile.firstName).getByText('First name is required', { exact: true }),
  ).toBeVisible();
  await expect(profile.message('Profile updated!')).toHaveCount(0);
  await expect(profile.heading).toHaveText('Hello, Nora');
  await page.reload();
  await expect(profile.firstName).toHaveValue('Nora');
});

test('TRV-13-PRF06 The email is required', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await profile.email.fill('');
  await profile.save.click();
  await expect(
    profile.field(profile.email).getByText('Email is required', { exact: true }),
  ).toBeVisible();
});

test('TRV-13-PRF07 The email must look like an email', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await profile.email.fill('nora@site');
  await profile.save.click();
  await expect(
    profile.field(profile.email).getByText('Enter a valid email address', { exact: true }),
  ).toBeVisible();
});

// Bug 1 in the test case file: the page says the profile is updated, but the email stays as it was.
test('TRV-13-PRF08 A new email is saved', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  const changed = newEmail();
  await profile.email.fill(changed);
  await profile.save.click();
  await expect(profile.message('Profile updated!')).toBeVisible();
  await page.reload();
  await expect(profile.email).toHaveValue(changed);
});

test('TRV-13-PRF09 The names stop at 50 characters', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  for (const box of [profile.firstName, profile.lastName]) {
    await box.fill('n'.repeat(49));
    await expect(profile.field(box).getByText('Maximum 50 characters reached')).toBeHidden();
    await box.press('End');
    await box.pressSequentially('xyz');
    await expect(box).toHaveValue(`${'n'.repeat(49)}x`);
    await expect(profile.field(box).getByText('Maximum 50 characters reached')).toBeVisible();
  }
});

test('TRV-13-PRF10 The phone stops at 20 characters', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await profile.phone.pressSequentially('+1 234 567 8900 12345');
  await expect(profile.phone).toHaveValue('+1 234 567 8900 1234');
  await expect(
    profile.field(profile.phone).getByText('Maximum 20 characters reached'),
  ).toBeVisible();
});

test('TRV-13-PRF11 The email stops at 100 characters', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  const long = `${'e'.repeat(95)}@x.io`;
  await profile.email.fill(long.slice(0, 99));
  await expect(
    profile.field(profile.email).getByText('Maximum 100 characters reached'),
  ).toBeHidden();
  await profile.email.press('End');
  await profile.email.pressSequentially('ozz');
  await expect(profile.email).toHaveValue(`${long.slice(0, 99)}o`);
  await expect(
    profile.field(profile.email).getByText('Maximum 100 characters reached'),
  ).toBeVisible();
});

test('TRV-13-PRF12 The bio counts its characters and stops at 500', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await profile.bio.pressSequentially('Hiker');
  await expect(profile.bioCount).toHaveText('5/500');
  await profile.bio.fill('b'.repeat(499));
  await expect(profile.field(profile.bio).getByText('Maximum 500 characters reached')).toBeHidden();
  await profile.bio.press('End');
  await profile.bio.pressSequentially('xyz');
  await expect(profile.bio).toHaveValue(`${'b'.repeat(499)}x`);
  await expect(profile.bioCount).toHaveText('500/500');
  await expect(
    profile.field(profile.bio).getByText('Maximum 500 characters reached'),
  ).toBeVisible();
});

test('TRV-13-PRF13 A failure to save keeps what was typed', async ({ page, signedIn }) => {
  const { profile } = await openProfile({ page, signedIn });
  await failMethod(page, PROFILE, 'PATCH');
  await profile.firstName.fill('Iris');
  await profile.bio.fill('Trying again later.');
  await profile.save.click();
  await expect(profile.message('Update failed')).toBeVisible();
  await expect(profile.firstName).toHaveValue('Iris');
  await expect(profile.bio).toHaveValue('Trying again later.');
  await expect(profile.heading).toHaveText('Hello, Nora');
  await expect(profile.save).toBeEnabled();
});
