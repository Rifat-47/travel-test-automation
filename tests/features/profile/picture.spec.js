import { test as base, expect } from '../../../fixtures/test.js';
import { GIF, picture, pngOfMegabytes } from '../../../data/images.js';
import { ProfilePage } from '../../../pages/account/profile.page.js';
import { Navbar } from '../../../pages/layout/navbar.page.js';
import { profileByApi, removeAvatarByApi } from '../../../services/authApi.js';
import { PROFILE, failMethod } from '../../../services/fakeReplies.js';

/**
 * A new customer, Nora Vance, on Profile; their picture is removed after the test.
 * savedPicture() is the address of the picture the site keeps for them, or null.
 */
const test = base.extend({
  access: async ({ request, signedIn }, use) => {
    const { access } = await signedIn('/', { firstName: 'Nora', lastName: 'Vance' });
    await use(access);
    await removeAvatarByApi(request, access);
  },
  // eslint-disable-next-line no-unused-vars -- the customer is signed in before Profile opens
  profile: async ({ page, access }, use) => {
    const profile = new ProfilePage(page);
    await profile.openDetails();
    await use(profile);
  },
  savedPicture: async ({ request, access }, use) => {
    await use(async () => (await profileByApi(request, access)).profile.avatar);
  },
});

/** Chooses a picture file as the Change profile picture button would. */
async function choose(profile, file) {
  const chooser = profile.page.waitForEvent('filechooser');
  await profile.changePhoto.click();
  await (await chooser).setFiles(file);
}

test('TRV-13-PRF14 Without a picture the initials show', async ({ profile }) => {
  await expect(profile.initials).toHaveText('NV');
  await expect(profile.photo).toHaveCount(0);
  await expect(profile.changePhoto).toBeVisible();
  await expect(profile.removePhoto).toHaveCount(0);
});

test('TRV-13-PRF15 A PNG picture is saved and shown', async ({ page, profile, savedPicture }) => {
  await choose(profile, await picture(page, 'image/png'));
  await expect(profile.message('Profile picture updated!')).toBeVisible();
  await expect(profile.photo).toBeVisible();
  await expect(profile.removePhoto).toBeVisible();
  expect(await savedPicture()).toMatch(/\/media\/avatars\/.+\.png$/);
  const navbar = new Navbar(page);
  await expect(navbar.userMenu.locator(`img[src="${await savedPicture()}"]`)).toBeVisible();
  await page.reload();
  await expect(profile.photo).toHaveAttribute('src', await savedPicture());
  await expect
    .poll(() => profile.photo.evaluate((img) => img.complete && img.naturalWidth))
    .toBe(40);
});

test('TRV-13-PRF16 JPG and WebP pictures are taken too', async ({
  page,
  profile,
  savedPicture,
}) => {
  for (const [type, ending] of [
    ['image/jpeg', /\.jpg$/],
    ['image/webp', /\.webp$/],
  ]) {
    await choose(profile, await picture(page, type));
    await expect(profile.message('Profile picture updated!').last()).toBeVisible();
    await expect(profile.changePhoto).toBeVisible();
    expect(await savedPicture()).toMatch(ending);
    // Removed before the next one: a picture replaced by another stays on the server.
    await profile.removePhoto.click();
    await expect(profile.initials).toBeVisible();
  }
});

test('TRV-13-PRF17 Removing the picture brings back the initials', async ({
  page,
  profile,
  savedPicture,
}) => {
  await choose(profile, await picture(page));
  await expect(profile.message('Profile picture updated!')).toBeVisible();
  await profile.removePhoto.click();
  await expect(profile.message('Profile picture removed.')).toBeVisible();
  await expect(profile.photo).toHaveCount(0);
  await expect(profile.initials).toHaveText('NV');
  await expect(profile.removePhoto).toHaveCount(0);
  await expect(new Navbar(page).userMenu).toContainText('NV');
  expect(await savedPicture()).toBeNull();
  await page.reload();
  await expect(profile.initials).toHaveText('NV');
});

test('TRV-13-PRF18 Only JPG, PNG and WebP pictures are taken', async ({ page, profile }) => {
  const saving = [];
  page.on('request', (r) => r.method() === 'PATCH' && saving.push(r));
  await choose(profile, GIF);
  await expect(profile.message('Only JPG, PNG, and WebP images are allowed.')).toBeVisible();
  await expect(profile.initials).toHaveText('NV');
  expect(saving).toHaveLength(0);
});

test('TRV-13-PRF19 A picture over 2 MB is refused', async ({ page, profile }) => {
  const saving = [];
  page.on('request', (r) => r.method() === 'PATCH' && saving.push(r));
  await choose(profile, pngOfMegabytes(3));
  await expect(profile.message('Image must be smaller than 2 MB.')).toBeVisible();
  await expect(profile.initials).toHaveText('NV');
  expect(saving).toHaveLength(0);
});

test('TRV-13-PRF20 A failure to upload leaves the initials', async ({ page, profile }) => {
  await failMethod(page, PROFILE, 'PATCH');
  await choose(profile, await picture(page));
  await expect(profile.message('Failed to upload image. Please try again.')).toBeVisible();
  await expect(profile.photo).toHaveCount(0);
  await expect(profile.initials).toHaveText('NV');
});
