# TRV-10 — Checkout and Stripe payment: Test Cases

After **Book Now** (TRV-9) the customer lands on **Complete your payment**, `/checkout/<booking number>`. It shows the time left to pay, a summary of the booking, the payment methods and the refund policy. Choosing **Credit / Debit Card** shows Stripe's card form; **Pay Now** charges the card and, once paid, the booking is confirmed and the customer sees **Payment successful!** A booking waiting for payment holds its places only for the site's reservation time (15 minutes unless changed).

**Applies to:** `/checkout/<booking number>`, `/payment/success` and `/payment/failed`.

**Global preconditions:**

- The site is running with Stripe in test mode as its payment method, and has a departure that can be booked.
- Signed in as a new customer made for the test, with a booking made for the test and still waiting for payment, in a desktop-sized window, unless the case says otherwise.
- Cards are Stripe's test cards: `4242 4242 4242 4242` is paid, `4000 0000 0000 0002` is declined; any future expiry date, any CVC and any postcode. No real money moves.
- Expected amounts and refund rules are worked out from the booking and the site's settings at the time of the test, not fixed values. Where a case needs a state the site cannot be put into safely (a server failure, a lost connection, a booking already paid or cancelled, no payment methods), the test fakes the server's reply for that page only.
- Each booking a test makes, paid or not, is removed afterwards without any email. A paid booking sends the customer one confirmation email: only TRV-10-CHK23 and TRV-10-CHK24 pay. No other case sends an email.
- Making the booking is TRV-9. My Bookings is TRV-11.

## Part A — Opening the payment page

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-10-CHK01 | Access | A guest is sent to Login | Not signed in; a booking waiting for payment | Open its `/checkout/<booking number>` | The login page |
| TRV-10-CHK02 | Access | An unknown booking is not found | None | Open `/checkout/<a number no booking has>` | `Booking not found.` and **Back to profile**, which opens Profile |
| TRV-10-CHK03 | Access | Another customer's booking cannot be opened | Customer A has a booking waiting for payment | Signed in as customer B, open A's `/checkout/<booking number>` | `Booking not found.`; nothing of A's booking shows |
| TRV-10-CHK04 | Access | A paid booking is not offered for payment | The booking is already paid | Open its payment page | `Booking already confirmed`, `This booking has already been paid and is confirmed.` and **View My Bookings**; no payment methods |
| TRV-10-CHK05 | Access | A cancelled booking explains why | The booking was cancelled when its time ran out | Open its payment page | `Booking cancelled`, `This booking was cancelled because the slot reservation expired. Please make a new booking.`, **View My Bookings** and **Book Again**, which opens the destination |

## Part B — The page and the summary

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-10-CHK06 | Page | The page explains what to do | None | Open the payment page | `← Back to destination`, `Complete your payment` and `Your booking will be confirmed once payment is received.` |
| TRV-10-CHK07 | Page | Back to destination | On the payment page | Click **← Back to destination** | The booked destination's page |
| TRV-10-CHK08 | Summary | The summary shows the booking | A booking for 2 guests | Look at the summary | The destination's photo and name, the plan's name, `<departure date> → <return date>`, `<n> days · 2 guests` and `Total due` with the booking's total |
| TRV-10-CHK09 | Summary | A coupon shows in the summary | A booking made with a 10% coupon | Look at the summary | `Subtotal` with the total before the coupon, `Promo code <code>` with `−<currency symbol><discount>`, and `Total due` with the total after it |
| TRV-10-CHK10 | Summary | One day and one guest are written in the singular | A booking for 1 guest on a one-day plan | Look at the summary | `1 day · 1 guest` |
| TRV-10-CHK11 | Refunds | The refund policy is shown | None | Look below the payment methods | `Refund Policy` with one row per refund rule, most days first (for rules of 15, 10 and 5 days: `15+ days before check-in`, `10–14 days before check-in`, `5–9 days before check-in`, each with its `<percent>% refund`), then `Less than <fewest days> days before check-in` with `No refund`; and `Refunds are processed back to your original payment method within <processing days> business days.` |
| TRV-10-CHK12 | Refunds | No refund rules means no refunds | The site has no refund rules | Look at the refund policy | One row: `All cancellations` with `No refund` |

## Part C — Time left to pay

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-10-CHK13 | Time | The time left is shown and counts down | A booking just made | Open the payment page; wait a few seconds | `Slot reserved — complete payment before time runs out` with the minutes and seconds left of the reservation time, going down each second |
| TRV-10-CHK14 | Time | Running out of time is explained | On the payment page | Let the reservation time pass (the page's clock is moved forward) | `Slot reservation expired` and `Your slot has been released and this booking was cancelled. Please make a new booking.` |

## Part D — Choosing how to pay

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-10-CHK15 | Method | The payment methods are offered | None | Look under the summary | `Select payment method` and **Credit / Debit Card** with `Powered by Stripe — Visa, Mastercard, Amex`, not chosen; no card form yet |
| TRV-10-CHK16 | Method | Choosing card shows the card form | None | Click **Credit / Debit Card** | It is marked as chosen; a card box, **Pay Now** and `🔒 Your payment is secured by Stripe. We never store your card details.` |
| TRV-10-CHK17 | Method | The payment is prepared for the total due | A booking made with a 10% coupon | Click **Credit / Debit Card** | The payment the site prepares is for the total due after the coupon, in the site's currency |
| TRV-10-CHK18 | Method | No payment methods is explained | No payment method is turned on | Open the payment page | `No payment methods are currently available. Please contact support.` |
| TRV-10-CHK19 | Method | A failure to start the payment is reported | The server fails to start the payment | Click **Credit / Debit Card** | `Failed to initiate payment` as a message; the card is no longer marked as chosen; no card form |
| TRV-10-CHK20 | Method | A lost connection can be retried | The connection drops when the payment starts | Click **Credit / Debit Card**; with the connection back, click **Try again** | `Couldn't load payment form — network error.` with **Try again**; after it, the card form |
| TRV-10-CHK21 | Method | A reservation that ran out cannot be paid | The server replies that the reservation ran out | Click **Credit / Debit Card** | `Your slot reservation expired and the booking was cancelled. Please make a new booking.` as a message; no card form |

## Part E — Paying

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-10-CHK22 | Pay | An incomplete card is refused | The card form shown | Type `4242 4242` only; click **Pay Now** | `Your card number is incomplete.` under the card; nothing is charged; the page stays |
| TRV-10-CHK23 | Pay | A declined card is reported and another can be used | The card form shown | Pay with the declined test card; then pay with the paid test card | `Your card has been declined.` under the card and as a message, the page stays; the second card reaches **Payment successful!** |
| TRV-10-CHK24 | Pay | Paying confirms the booking | A booking for 2 guests, the card form shown | Pay with the paid test card | **Pay Now** reads `Processing…` and is greyed out; then `/payment/success` with `Payment successful!`, `Your booking is confirmed and our team will be in touch soon.`, `Amount paid` with the total due and the site's currency, `Gateway` and `Booking #` with the booking number. The booking is confirmed, the date's places left are 2 fewer and stay so after the reservation time, and a confirmation email reaches the customer |

## Part F — After paying

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-10-CHK25 | Result | The success page leads on | On `/payment/success` for a paid booking | Click **View My Bookings**; go back; click **Explore More** | Profile, on its bookings; then Destinations |
| TRV-10-CHK26 | Result | The success page without payment details | None | Open `/payment/success` with no payment number | `Payment successful!` and its text; no `Amount paid` |
| TRV-10-CHK27 | Result | The failure page offers to try again | A booking waiting for payment | Open `/payment/failed?booking_id=<booking number>` | `Payment failed`, `Something went wrong during payment. Your booking is still saved — you can try again.`, **Try Again**, which opens that booking's payment page, **Go to My Bookings**, and `Need help? Contact us`, which opens Contact |
| TRV-10-CHK28 | Result | The failure page finds the booking from the payment | A payment for a booking | Open `/payment/failed?payment_id=<payment number>` | **Try Again** opens that booking's payment page |
| TRV-10-CHK29 | Result | The failure page without a booking | None | Open `/payment/failed` | **Go to My Bookings** and **Back to Destinations**; no **Try Again** |

## Part G — Phone

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-10-CHK30 | Phone | The payment page fits a phone | Phone-sized window | Open the payment page; click **Credit / Debit Card** | The time left, summary, payment method, card form and refund policy one below the other; nothing wider than the screen |

## Bugs

| # | Bug | Steps to Reproduce | Cases | Issue |
| --- | --- | --- | --- | --- |
| 1 | The refund policy shows each refund against the wrong days | With refund rules of 15, 10 and 5 days (100%, 70% and 40%), open the payment page. The rows read `10–14 days before check-in` `100% refund`, `5–9 days before check-in` `70% refund` and `5+ days before check-in` `40% refund`: each percentage sits one row early, there is no `15+` row and `5+` overlaps the rows above it. A cancellation 10–14 days before check-in is refunded 70%, not the 100% shown | TRV-10-CHK11 | — |
