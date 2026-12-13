// The Django admin, signed in as the superadmin from .env. Used for what the site has no other
// way to do: making, changing and removing coupons (each with a new code), making, moving and
// removing departures on chosen dates, changing a booking's status, and removing the bookings
// and reviews a test made. Removing a booking sends no email; cancelling or letting it expire
// does, and so does changing its status to confirmed, travelling, cancelled or completed.
import { randomUUID } from 'node:crypto';
import { request as playwrightRequest } from '@playwright/test';
import { requireEnv } from '../config/env.js';

const adminUrl = () => (process.env.ADMIN_URL || 'http://localhost:8000/admin').replace(/\/$/, '');
const COUPONS = () => `${adminUrl()}/coupons/coupon`;
const BOOKINGS = () => `${adminUrl()}/bookings/booking`;
const DEPARTURES = () => `${adminUrl()}/destinations/departure`;
const REVIEWS = () => `${adminUrl()}/reviews/review`;

/** A new coupon code, in capitals as the site keeps them. */
export const newCouponCode = () =>
  `QA${randomUUID().replaceAll('-', '').slice(0, 10)}`.toUpperCase();

const csrfOf = (html) => html.match(/name="csrfmiddlewaretoken" value="([^"]+)"/)?.[1];

// Date and time boxes of the admin form, in the server's time zone (UTC).
const dateParts = (date) => {
  const iso = date.toISOString();
  return [iso.slice(0, 10), iso.slice(11, 19)];
};

const DAY = 24 * 60 * 60 * 1000;

const unescape = (text) =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** The values a change form holds now: its boxes, ticked boxes, chosen options and text areas. */
function formValues(html) {
  // The page's own form; the header has a form of its own for logging out.
  const start = html.search(/<form\b[^>]*\sid="\w+_form"/);
  const form = html.slice(start, html.indexOf('</form>', start));
  const values = {};
  for (const [tag] of form.matchAll(/<input\b[^>]*>/g)) {
    const name = attribute(tag, 'name');
    const type = attribute(tag, 'type') ?? 'text';
    if (!name || ['submit', 'button', 'file'].includes(type)) continue;
    if (['checkbox', 'radio'].includes(type) && !/\schecked\b/.test(tag)) continue;
    values[name] = unescape(attribute(tag, 'value') ?? (type === 'checkbox' ? 'on' : ''));
  }
  for (const [, tag, options] of form.matchAll(/(<select\b[^>]*>)([\s\S]*?)<\/select>/g)) {
    const chosen = options.match(/<option\b[^>]*\sselected\b[^>]*>/)?.[0];
    values[attribute(tag, 'name')] = chosen ? unescape(attribute(chosen, 'value') ?? '') : '';
  }
  for (const [, tag, text] of form.matchAll(/(<textarea\b[^>]*>)([\s\S]*?)<\/textarea>/g)) {
    values[attribute(tag, 'name')] = unescape(text.replace(/^\r?\n/, ''));
  }
  delete values.csrfmiddlewaretoken;
  return values;
}

/** The admin form's fields for a coupon. */
function formFields(coupon) {
  const [fromDate, fromTime] = dateParts(coupon.validFrom ?? new Date(Date.now() - DAY));
  const [untilDate, untilTime] = coupon.validUntil ? dateParts(coupon.validUntil) : ['', ''];
  return {
    code: coupon.code,
    is_active: coupon.active === false ? undefined : 'on',
    discount_type: coupon.type ?? 'percent',
    discount_value: String(coupon.value),
    min_booking_amount: String(coupon.minimum ?? 0),
    max_discount_amount: coupon.cap == null ? '' : String(coupon.cap),
    valid_from_0: fromDate,
    valid_from_1: fromTime,
    valid_until_0: untilDate,
    valid_until_1: untilTime,
    max_uses: coupon.maxUses == null ? '' : String(coupon.maxUses),
    _save: 'Save',
  };
}

export class DjangoAdmin {
  constructor(api) {
    this.api = api;
  }

  /** Signs in to the Django admin. */
  static async open() {
    const api = await playwrightRequest.newContext();
    const loginUrl = `${adminUrl()}/login/`;
    const csrf = csrfOf(await (await api.get(loginUrl)).text());
    const response = await api.post(loginUrl, {
      form: {
        csrfmiddlewaretoken: csrf,
        username: requireEnv('ADMIN_USERNAME'),
        password: requireEnv('ADMIN_PASSWORD'),
        next: '/admin/',
      },
      headers: { Referer: loginUrl },
    });
    if (!(await response.text()).includes('Log out')) {
      throw new Error('Signing in to the Django admin failed');
    }
    return new DjangoAdmin(api);
  }

  async submit(url, fields) {
    const csrf = csrfOf(await (await this.api.get(url)).text());
    const form = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
    const response = await this.api.post(url, {
      form: { csrfmiddlewaretoken: csrf, ...form },
      headers: { Referer: url },
    });
    const html = await response.text();
    if (!response.ok() || html.includes('errornote') || html.includes('errorlist')) {
      throw new Error(`The Django admin refused the form at ${url}: HTTP ${response.status()}`);
    }
    return html;
  }

  /** Saves a change form again with these fields changed and the rest as they are. */
  async change(url, changes) {
    const values = formValues(await (await this.api.get(url)).text());
    await this.submit(url, { ...values, ...changes, _save: 'Save' });
  }

  /** The admin id of the coupon with this code. */
  async couponIdOf(code) {
    const html = await (await this.api.get(`${COUPONS()}/?q=${code}`)).text();
    const id = html.match(/\/coupons\/coupon\/(\d+)\/change\//)?.[1];
    if (!id) throw new Error(`Coupon ${code} not found in the Django admin`);
    return id;
  }

  /**
   * Makes a coupon. { value, type: 'percent' | 'flat', cap, minimum, validFrom, validUntil,
   * maxUses, active }; the code is new unless given. Returns the coupon with its code and id.
   */
  async createCoupon(details) {
    const coupon = { code: newCouponCode(), ...details };
    await this.submit(`${COUPONS()}/add/`, formFields(coupon));
    return { ...coupon, id: await this.couponIdOf(coupon.code) };
  }

  /** Saves the coupon again with these details changed. */
  async updateCoupon(coupon, changes) {
    const changed = { ...coupon, ...changes };
    await this.submit(`${COUPONS()}/${coupon.id}/change/`, formFields(changed));
    return changed;
  }

  /** Removes the coupon. */
  async removeCoupon(coupon) {
    await this.submit(`${COUPONS()}/${coupon.id}/delete/`, { post: 'yes' });
  }

  /** Removes a booking, without the email a cancellation would send. */
  async removeBooking(id) {
    await this.submit(`${BOOKINGS()}/${id}/delete/`, { post: 'yes' });
  }

  /** Makes a departure of the plan on this date (2027-03-01) and returns its admin id. */
  async createDeparture(planId, date) {
    const html = await this.submit(`${DEPARTURES()}/add/`, {
      tour_plan: String(planId),
      date,
      is_active: 'on',
      _continue: 'Save and continue editing',
    });
    const id = html.match(/\/destinations\/departure\/(\d+)\/change\//)?.[1];
    if (!id) throw new Error(`The new departure on ${date} was not found in the Django admin`);
    return Number(id);
  }

  /** Moves a departure to another date (2026-03-01), past dates included. */
  async moveDeparture(id, date) {
    await this.change(`${DEPARTURES()}/${id}/change/`, { date });
  }

  /** Changes a booking's status. Confirmed, travelling, cancelled and completed email the customer. */
  async setBookingStatus(id, status) {
    await this.change(`${BOOKINGS()}/${id}/change/`, { status });
  }

  /** Removes a review. */
  async removeReview(id) {
    await this.submit(`${REVIEWS()}/${id}/delete/`, { post: 'yes' });
  }

  /** Removes a departure. Its bookings must be removed first. */
  async removeDeparture(id) {
    await this.submit(`${DEPARTURES()}/${id}/delete/`, { post: 'yes' });
  }

  async close() {
    await this.api.dispose();
  }
}
