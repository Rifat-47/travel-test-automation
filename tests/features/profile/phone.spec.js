import { test, expect } from '../../../fixtures/test.js';
import { PHONE } from '../../../data/viewports.js';
import { ProfilePage } from '../../../pages/account/profile.page.js';

test.use({ viewport: PHONE, hasTouch: true });

const sides = (locator) =>
  locator.evaluate((e) => {
    const { left, right } = e.getBoundingClientRect();
    return { left, right };
  });

test('TRV-13-PRF31 Profile fits a phone', async ({ page, signedIn }) => {
  await signedIn('/');
  const profile = new ProfilePage(page);
  await profile.openDetails();
  const widest = () => page.evaluate(() => globalThis.document.documentElement.scrollWidth);
  for (const part of [profile.firstName, profile.lastName, profile.email, profile.save]) {
    const { left, right } = await sides(part);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(PHONE.width);
  }
  expect(await widest()).toBeLessThanOrEqual(PHONE.width);
  await profile.tab('Password').tap();
  await profile.currentPassword.waitFor();
  const { right } = await sides(profile.changePassword);
  expect(right).toBeLessThanOrEqual(PHONE.width);
  expect(await widest()).toBeLessThanOrEqual(PHONE.width);
});
