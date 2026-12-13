import { test as base, expect, request as playwrightRequest } from '@playwright/test';
import { baseUrl, requireEnv } from '../config/env.js';
import { newCustomer } from '../data/customers.js';
import { loginByApi, registerByApi } from '../services/authApi.js';
import { DjangoAdmin } from '../services/djangoAdmin.js';

// Where the app keeps its sign-in in localStorage.
const ACCESS_KEY = 'travello_access';
const REFRESH_KEY = 'travello_refresh';

// Access tokens last 60 minutes. Renewing early stops the app from rotating the
// shared refresh token, which would invalidate it for the tests that follow.
const RENEW_AFTER_MS = 45 * 60 * 1000;

async function createStorageState() {
  const api = await playwrightRequest.newContext();
  try {
    const { access, refresh } = await loginByApi(api, {
      email: requireEnv('CUSTOMER_EMAIL'),
      password: requireEnv('CUSTOMER_PASSWORD'),
    });
    return {
      cookies: [],
      origins: [
        {
          origin: new URL(baseUrl()).origin,
          localStorage: [
            { name: ACCESS_KEY, value: access },
            { name: REFRESH_KEY, value: refresh },
          ],
        },
      ],
    };
  } finally {
    await api.dispose();
  }
}

/** Replaces the sign-in kept in the page's browser. Reload or navigate to apply it. */
export async function storeTokens(page, { access, refresh }) {
  await page.evaluate(
    ([keys, values]) => keys.forEach((key, i) => localStorage.setItem(key, values[i])),
    [
      [ACCESS_KEY, REFRESH_KEY],
      [access, refresh],
    ],
  );
}

/** Reads the sign-in kept in the page's browser; null where nothing is kept. */
export function readTokens(page) {
  return page.evaluate(
    ([accessKey, refreshKey]) => ({
      access: localStorage.getItem(accessKey),
      refresh: localStorage.getItem(refreshKey),
    }),
    [ACCESS_KEY, REFRESH_KEY],
  );
}

/**
 * Guest tests. Nobody is signed in until a test calls signedIn(path), which
 * registers a new customer, signs them in, opens path and returns
 * { ...details, access, refresh }. That customer is the test's own, so it may log out.
 * prepare(customer), when given, runs before path opens, to set up the customer's data.
 */
export const test = base.extend({
  signedIn: async ({ page, request }, use) => {
    await use(async (path = '/', overrides = {}, prepare = async () => {}) => {
      const customer = newCustomer(overrides);
      const { access, refresh } = await registerByApi(request, customer);
      const signedInCustomer = { ...customer, access, refresh };
      await prepare(signedInCustomer);
      await page.goto('/');
      await storeTokens(page, { access, refresh });
      await page.goto(path);
      return signedInCustomer;
    });
  },
});

/**
 * Signed-in tests: one login per worker, reused by every test it runs.
 * Never log out or change the password here; that ends the shared session.
 */
export const customerTest = base.extend({
  customerSession: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      let cached;
      await use(async () => {
        if (!cached || Date.now() - cached.createdAt > RENEW_AFTER_MS) {
          cached = { createdAt: Date.now(), state: await createStorageState() };
        }
        return cached.state;
      });
    },
    { scope: 'worker' },
  ],
  storageState: async ({ customerSession }, use) => {
    await use(await customerSession());
  },
});

/**
 * Booking tests: guest tests (with signedIn) plus the Django admin.
 * coupons.create(details) makes a coupon for the test; coupons.update(coupon, changes) changes it.
 * departures.create(plan, date) makes a departure of the plan on that date and returns its id.
 * Every booking the page makes is recorded. After the test, its bookings and coupons are removed
 * through the admin, well inside the time an unpaid booking holds its places, so none expires
 * and no email is sent; then its departures and coupons. Reviews are recorded and removed too.
 */
export const bookingTest = test.extend({
  // eslint-disable-next-line no-empty-pattern
  djangoAdmin: async ({}, use) => {
    let admin;
    await use(async () => (admin ??= await DjangoAdmin.open()));
    await admin?.close();
  },
  coupons: async ({ djangoAdmin }, use) => {
    const made = [];
    await use({
      create: async (details) => {
        const coupon = await (await djangoAdmin()).createCoupon(details);
        made.push(coupon);
        return coupon;
      },
      update: async (coupon, changes) => (await djangoAdmin()).updateCoupon(coupon, changes),
    });
    for (const coupon of made) await (await djangoAdmin()).removeCoupon(coupon);
  },
  // Departures made for the test, on chosen dates. madeBookings depends on this fixture so the
  // bookings on them are removed first: a departure with bookings cannot be removed.
  departures: async ({ djangoAdmin }, use) => {
    const made = [];
    await use({
      create: async (plan, date) => {
        const id = await (await djangoAdmin()).createDeparture(plan.id, date);
        made.push(id);
        return id;
      },
    });
    for (const id of made) await (await djangoAdmin()).removeDeparture(id);
  },
  madeBookings: [
    // eslint-disable-next-line no-unused-vars -- departures is torn down after the bookings
    async ({ page, djangoAdmin, departures }, use) => {
      const ids = [];
      const reading = [];
      page.on('response', (response) => {
        const { pathname } = new URL(response.url());
        if (
          pathname === '/api/v1/bookings/' &&
          response.request().method() === 'POST' &&
          response.status() === 201
        ) {
          reading.push(response.json().then(({ id }) => ids.push(id)));
        }
      });
      await use(ids);
      await Promise.allSettled(reading);
      for (const id of ids) await (await djangoAdmin()).removeBooking(id);
    },
    { auto: true },
  ],
  // Every review the page posts is recorded, and the test adds those it makes itself.
  // After the test they are removed through the admin.
  madeReviews: [
    async ({ page, djangoAdmin }, use) => {
      const ids = [];
      const reading = [];
      page.on('response', (response) => {
        const { pathname } = new URL(response.url());
        if (
          /^\/api\/v1\/destinations\/[^/]+\/reviews\/$/.test(pathname) &&
          response.request().method() === 'POST' &&
          response.status() === 201
        ) {
          reading.push(response.json().then(({ id }) => ids.push(id)));
        }
      });
      await use(ids);
      await Promise.allSettled(reading);
      for (const id of ids) {
        // A review the test deleted on the page is gone already.
        await (await djangoAdmin()).removeReview(id).catch(() => {});
      }
    },
    { auto: true },
  ],
});

export { expect };
