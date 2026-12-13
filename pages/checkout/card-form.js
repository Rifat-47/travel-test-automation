// Stripe's card form, wherever the site shows it: one box in a frame with the card number,
// expiry date, CVC and postcode.

/** A test card typed into Stripe's card form. Any future expiry date, CVC and postcode work. */
export const PAID_CARD = '4242 4242 4242 4242';
export const DECLINED_CARD = '4000 0000 0000 0002';

/** Stripe's card box inside this part of the page. */
export const cardBoxIn = (owner) => owner.locator('iframe').first();

/** Types a card into the card box; a short number is typed alone. */
export async function typeCard(
  cardBox,
  number,
  { expiry = '12 / 34', cvc = '123', postcode = '12345' } = {},
) {
  const frame = cardBox.contentFrame();
  await frame.locator('input[name="cardnumber"]').pressSequentially(number);
  if (number.replaceAll(' ', '').length < 16) return;
  await frame.locator('input[name="exp-date"]').pressSequentially(expiry);
  await frame.locator('input[name="cvc"]').pressSequentially(cvc);
  const postal = frame.locator('input[name="postal"]');
  if (await postal.isVisible()) await postal.pressSequentially(postcode);
}

/** Empties every box of the card form, for typing another card. */
export async function clearCard(cardBox) {
  const frame = cardBox.contentFrame();
  for (const name of ['cardnumber', 'exp-date', 'cvc', 'postal']) {
    const box = frame.locator(`input[name="${name}"]`);
    if (await box.isVisible()) await box.clear();
  }
}
