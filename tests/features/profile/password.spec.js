import { test, expect } from '../../../fixtures/test.js';
import { newCustomer } from '../../../data/customers.js';
import { LoginPage } from '../../../pages/auth/login.page.js';
import { ProfilePage } from '../../../pages/account/profile.page.js';
import { Navbar } from '../../../pages/layout/navbar.page.js';
import { PASSWORD_CHANGE, failPost } from '../../../services/fakeReplies.js';

/** Signs in a new customer and opens Profile on Password. */
async function openPassword({ page, signedIn }) {
  const customer = await signedIn('/');
  const profile = new ProfilePage(page);
  await profile.openPassword();
  return { profile, customer };
}

/** A new strong password. */
const strongPassword = () => newCustomer().password;

const errorUnder = (profile, box, text) => profile.field(box).getByText(text, { exact: true });

test('TRV-13-PRF21 Password shows three hidden boxes', async ({ page, signedIn }) => {
  const { profile } = await openPassword({ page, signedIn });
  await expect(profile.tab('Password')).toHaveClass(/text-teal-600/);
  for (const [box, label] of [
    [profile.currentPassword, 'Current password *'],
    [profile.newPassword, 'New password *'],
    [profile.confirmPassword, 'Confirm new password *'],
  ]) {
    await expect(profile.field(box).locator('label')).toHaveText(label);
    await expect(box).toHaveAttribute('type', 'password');
    await expect(box).toHaveValue('');
  }
  await expect(profile.changePassword).toHaveText('Change Password');
});

test('TRV-13-PRF22 The eye shows and hides a password', async ({ page, signedIn }) => {
  const { profile } = await openPassword({ page, signedIn });
  for (const box of [profile.currentPassword, profile.newPassword, profile.confirmPassword]) {
    await box.fill('Secret!234');
    await expect(profile.eye(box)).toHaveAccessibleName('Show password');
    await profile.eye(box).click();
    await expect(box).toHaveAttribute('type', 'text');
    await expect(profile.eye(box)).toHaveAccessibleName('Hide password');
    await profile.eye(box).click();
    await expect(box).toHaveAttribute('type', 'password');
  }
});

test('TRV-13-PRF23 All three passwords are needed', async ({ page, signedIn }) => {
  const { profile } = await openPassword({ page, signedIn });
  await profile.changePassword.click();
  await expect(
    errorUnder(profile, profile.currentPassword, 'Current password is required'),
  ).toBeVisible();
  await expect(errorUnder(profile, profile.newPassword, 'New password is required')).toBeVisible();
  await expect(
    errorUnder(profile, profile.confirmPassword, 'Please confirm your new password'),
  ).toBeVisible();
});

test('TRV-13-PRF24 The new password needs 8 characters', async ({ page, signedIn }) => {
  const { profile } = await openPassword({ page, signedIn });
  await profile.newPassword.fill('Ab1!xyz');
  await profile.newPassword.blur();
  await expect(
    errorUnder(profile, profile.newPassword, 'Password must be at least 8 characters'),
  ).toBeVisible();
  await profile.newPassword.fill('Ab1!xyzw');
  await expect(
    errorUnder(profile, profile.newPassword, 'Password must be at least 8 characters'),
  ).toBeHidden();
});

test('TRV-13-PRF25 The new password cannot be only numbers', async ({ page, signedIn }) => {
  const { profile } = await openPassword({ page, signedIn });
  await profile.newPassword.fill('48151623');
  await profile.newPassword.blur();
  await expect(
    errorUnder(profile, profile.newPassword, 'Password cannot be entirely numeric'),
  ).toBeVisible();
});

test('TRV-13-PRF26 The confirmation must match', async ({ page, signedIn }) => {
  const { profile } = await openPassword({ page, signedIn });
  await profile.newPassword.fill('Harbour!Lights9');
  await profile.confirmPassword.fill('Harbour!Lights8');
  await profile.confirmPassword.blur();
  await expect(
    errorUnder(profile, profile.confirmPassword, 'Passwords do not match'),
  ).toBeVisible();
});

test('TRV-13-PRF27 A wrong current password is refused', async ({ page, signedIn }) => {
  const { profile, customer } = await openPassword({ page, signedIn });
  const changed = strongPassword();
  await profile.currentPassword.fill(`${customer.password}x`);
  await profile.newPassword.fill(changed);
  await profile.confirmPassword.fill(changed);
  await profile.changePassword.click();
  await expect(errorUnder(profile, profile.currentPassword, 'Incorrect password.')).toBeVisible();
  await expect(profile.message('Password changed!')).toHaveCount(0);
});

test('TRV-13-PRF28 A common password is refused', async ({ page, signedIn }) => {
  const { profile, customer } = await openPassword({ page, signedIn });
  await profile.currentPassword.fill(customer.password);
  await profile.newPassword.fill('password123');
  await profile.confirmPassword.fill('password123');
  await profile.changePassword.click();
  await expect(
    errorUnder(profile, profile.newPassword, 'This password is too common.'),
  ).toBeVisible();
});

test('TRV-13-PRF29 A changed password is the one that signs in', async ({ page, signedIn }) => {
  const { profile, customer } = await openPassword({ page, signedIn });
  const changed = strongPassword();
  await profile.currentPassword.fill(customer.password);
  await profile.newPassword.fill(changed);
  await profile.confirmPassword.fill(changed);
  await profile.changePassword.click();
  await expect(profile.message('Password changed!')).toBeVisible();
  for (const box of [profile.currentPassword, profile.newPassword, profile.confirmPassword]) {
    await expect(box).toHaveValue('');
  }
  await expect(profile.heading).toBeVisible();

  const navbar = new Navbar(page);
  await navbar.logOut();
  await expect(navbar.logoutMessage).toBeVisible();
  const login = new LoginPage(page);
  await login.open();
  await login.signIn({ email: customer.email, password: customer.password });
  await expect(login.invalidCredentials).toBeVisible();
  await login.signIn({ email: customer.email, password: changed });
  await expect(login.successMessage).toBeVisible();
});

test('TRV-13-PRF30 A failure to change the password is reported', async ({ page, signedIn }) => {
  const { profile, customer } = await openPassword({ page, signedIn });
  await failPost(page, PASSWORD_CHANGE);
  const changed = strongPassword();
  await profile.currentPassword.fill(customer.password);
  await profile.newPassword.fill(changed);
  await profile.confirmPassword.fill(changed);
  await profile.changePassword.click();
  await expect(profile.message('Password change failed')).toBeVisible();
  await expect(profile.newPassword).toHaveValue(changed);
});
