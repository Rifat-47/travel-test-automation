# TRV-11 — My Bookings: modify, cancel and refund: Test Cases

**My Bookings** is a tab of Profile. It lists the customer's bookings, newest first, each on a card with its status, dates, guests and total. A booking waiting for payment shows the time left to pay and can be paid or cancelled. A paid (confirmed) booking can be cancelled, with a refund worked out from the site's refund rules, and changed (another date, plan or number of guests) until a few days before departure: a lower price gives back part of the difference by the site's modification refund rules, and a higher price asks the customer to pay the difference by card.

**Applies to:** `/profile`, on **My Bookings**.

**Global preconditions:**

- The site is running with Stripe in test mode as its payment method, with refund rules, modification refund rules and a number of days before departure after which changes close. The values used here are this site's at the time of writing: refunds of 100% from 15 days before check-in, 70% from 10 and 40% from 5; modification refunds of 80% from 15 days, 60% from 10, 50% from 5 and 0% from 2; changes close 3 days before departure. Tests read them from the site.
- Signed in as a new customer made for the test, in a desktop-sized window, on **My Bookings**, unless the case says otherwise.
- Bookings are made for the test through the site. A paid booking is paid with Stripe's test Visa card, `4242 4242 4242 4242` where a case types it; no real money moves. Where a case needs a departure a set number of days away, a departure on that date is made for the test.
- "Days away" counts whole days from today's date to the departure date.
- Paying for a booking emails the customer a confirmation. Cancelling a booking emails `Booking Cancelled`, and a refund adds `Refund Initiated`; a change emails `Booking Updated`, and reverting one emails `Booking Modification Reverted`. Only the cases that do these things send them. Each booking, departure and coupon a test makes is removed afterwards without any email.
- States the site cannot be put into safely (a trip under way or finished, a server failure, a plan with no dates) are faked in the page only.
- Expected amounts are worked out from the booking and the site's settings at the time of the test, not fixed values. Making and paying a booking is TRV-9 and TRV-10.

## Part A — The list

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-11-MBK01 | List | No bookings is explained | A customer with no bookings | Open Profile; click **My Bookings** | `No bookings yet.` |
| TRV-11-MBK02 | List | A booking's card shows the booking | A booking for 2 guests with a message, waiting for payment | Look at its card | The destination's photo and name, the plan's name, `Awaiting Payment`, `<departure date> → <return date>`, `<n> days · 2 guests`, `<currency symbol><total>` and the message in quotes |
| TRV-11-MBK03 | List | The destination's name opens it | A booking | Click the destination's name on the card | The destination's page |
| TRV-11-MBK04 | List | The newest booking is first | Two bookings, made one after the other | Look at the list | The booking made last is at the top |
| TRV-11-MBK05 | List | Each status has its label | Bookings that are confirmed, under way, finished and cancelled | Look at the cards | `Confirmed`, `Travelling`, `Completed` and `Cancelled` |
| TRV-11-MBK06 | List | The steps show how far a booking has got | A confirmed booking and a cancelled one | Look at the cards | The confirmed booking shows `Payment`, `Confirmed`, `Travelling` and `Completed`, with Payment ticked and Confirmed as the current step; the cancelled booking shows no steps |
| TRV-11-MBK07 | List | A booking just paid is marked | A booking just paid, on its `Payment successful!` page | Click **View My Bookings** | My Bookings, with `Payment received — booking confirmed!` on the booking's card |

## Part B — A booking waiting for payment

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-11-MBK08 | Unpaid | The time left to pay is shown | A booking just made | Look at its card | `Slot reserved · <minutes:seconds> left to complete payment` with the time left of the reservation, and **Pay now →**, which opens the booking's payment page |
| TRV-11-MBK09 | Unpaid | The last two minutes are marked | A booking just made | Let the time left fall to under two minutes (the page's clock is moved forward) | `Hurry! Slot expires in <minutes:seconds>` |
| TRV-11-MBK10 | Unpaid | Running out of time is explained | A booking just made | Let the reservation time pass (the page's clock is moved forward) | `Slot reservation expired — your slot was released` and **Try paying →**, which opens the booking's payment page |
| TRV-11-MBK11 | Unpaid | Complete Payment opens the payment page | A booking waiting for payment | Click **Complete Payment** | The booking's payment page |
| TRV-11-MBK12 | Unpaid | An unpaid booking can be cancelled | A booking for 2 guests waiting for payment | Click **Cancel booking** | `Booking cancelled` as a message; the card reads `Cancelled` with no **Complete Payment** or **Cancel booking**; the date's 2 places are free again; a `Booking Cancelled` email reaches the customer |
| TRV-11-MBK13 | Unpaid | A failure to cancel is reported | A booking waiting for payment; the server fails to cancel | Click **Cancel booking** | `Cancel failed` as a message; the card still reads `Awaiting Payment` |

## Part C — Cancelling a paid booking

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-11-MBK14 | Cancel | The cancel window explains the refund | A paid booking 20 days away | Click **Cancel booking** | `Cancel Booking` with the destination's name; `Partial refund will be issued` and `Your departure is <days> days away — 100% of your booking total will be refunded.`; under `Breakdown`, `Booking total` with the total, `Refund (100%)` with the total and `Amount forfeited` with `<currency symbol>0.00`; under `Cancellation refund policy:` one line per rule, most days first (`15+ days before departure → 100% refunded ← applies to you`, `10+ days before departure → 70% refunded`, `5+ days before departure → 40% refunded`); **Confirm Cancellation** and **Keep Booking** |
| TRV-11-MBK15 | Cancel | Keep Booking leaves the booking as it was | The cancel window open | Press Escape; then click **Keep Booking** | Escape does not close the window; Keep Booking does; the card still reads `Confirmed` |
| TRV-11-MBK16 | Cancel | Cancelling early refunds it all | A paid booking for 2 guests, 20 days away | Click **Cancel booking**; click **Confirm Cancellation** | **Confirm Cancellation** reads `Cancelling…` while it works; then `Booking cancelled. 100% refund (<total>) will be processed.` as a message and on the card, which reads `Cancelled`. The whole amount is refunded to the card, the date's 2 places are free again, and `Booking Cancelled` and `Refund Initiated` emails reach the customer |
| TRV-11-MBK17 | Cancel | Cancelling later refunds part | A paid booking 12 days away | Click **Cancel booking**; click **Confirm Cancellation** | The window says `70%` and `Refund (70%)` with 70% of the total; then `Booking cancelled. 70% refund (<70% of the total>) will be processed.`; 70% of the amount is refunded to the card |
| TRV-11-MBK18 | Cancel | Cancelling close to departure refunds nothing | A paid booking 3 days away | Click **Cancel booking**; click **Confirm Cancellation** | `No refund applies` and `Your departure is <days> days away — no refund tier applies for this cancellation window.`; `Refund (0%)` with `None`; `Amount forfeited` with the total; `Less than 5 days before departure → 0% refunded ← applies to you`. Then `Booking cancelled. No refund applies based on the cancellation policy.`; nothing is refunded |
| TRV-11-MBK19 | Cancel | The refund shown is the refund given on a rule's first day | A paid booking exactly 15 days away | Click **Cancel booking**; click **Confirm Cancellation** | `Your departure is 15 days away — 100% of your booking total will be refunded.`; the refund given is 100% |
| TRV-11-MBK20 | Cancel | A failure to cancel is reported | The cancel window open; the server fails to cancel | Click **Confirm Cancellation** | `Cancel failed` as a message; the window stays open; the card still reads `Confirmed` |

## Part D — Changing a paid booking

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-11-MBK21 | Modify | Only a paid booking far enough away can be changed | A paid booking 20 days away, a paid booking 2 days away and an unpaid booking | Look at the cards | **Modify Booking** only on the paid booking 20 days away; the one 2 days away shows `Modifications closed — departure in 2 days` |
| TRV-11-MBK22 | Modify | The change window shows the booking | A paid booking for 2 guests | Click **Modify Booking** | `Modify Booking` with the destination's name; `Current Departure` with the date as `<Mon D, YYYY>` and `Plan` with the plan's name; under `Change Plan (optional)`, each of the destination's plans with `<days>d · <currency symbol><price>/guest`; `Guests` at 2; **Save Changes** greyed out. **Cancel** closes the window |
| TRV-11-MBK23 | Modify | Fewer guests gives back part of the difference | A paid booking for 2 guests, 20 days away | Click **Modify Booking**; click **−**; click **Review & Confirm →**; click **Confirm Modification** | Before confirming: `New estimated total` with the price for 1 guest and `−<currency symbol><difference> less — refund details shown on next step.`; then `Confirm Modification`, `Partial refund will be issued`, `Your departure is <days> days away — 80% of the price difference will be refunded.`, `Current total`, `New total (full price)`, `Price reduction` with `−<currency symbol><difference>` and `Refund (80% of reduction)` with 80% of the difference. After it: `Booking modification confirmed — <currency symbol><refund> refund initiated.`; the card shows 1 guest and the new total; the refund is made to the card |
| TRV-11-MBK24 | Modify | Another date at the same price | A paid booking; another date of the same plan with places | Click **Modify Booking**; choose the booking's plan; pick the other date; click **Save Changes** | `New Departure` and `Return` with the chosen dates before saving; then `Booking modification confirmed!`; the card shows the new dates and the same total; the old date's places are free and the new date's are taken |
| TRV-11-MBK25 | Modify | More guests asks for the difference | A paid booking for 1 guest, 20 days away | Click **Modify Booking**; click **+**; click **Review & Confirm →**; click **Confirm & Pay <currency symbol><difference>**; pay with the paid test card | `+<currency symbol><difference> more — you'll review the breakdown before confirming.`; `Additional charge required` and `Extra charge` with `+<currency symbol><difference>`; then `Complete Payment` with `Your booking was updated. The new booking costs <currency symbol><difference> more.` and **Pay <currency symbol><difference>**; after paying, `Booking modification confirmed — <currency symbol><difference> charged to your card.`; the card shows 2 guests and the new total |
| TRV-11-MBK26 | Modify | A difference left unpaid shows on the card | A change for more guests confirmed, its difference not paid | Close the payment window | On the card: `Modification payment of <currency symbol><difference> outstanding · <minutes:seconds> left` with **Pay now →** and **Revert**, **Pay modification (<currency symbol><difference>)** and `Modify unavailable — pay or revert the pending charge first` |
| TRV-11-MBK27 | Modify | The difference can be paid later | A difference left unpaid | Click **Pay modification (<currency symbol><difference>)**; click **Pay <currency symbol><difference>**; pay with the paid test card | `Complete Modification Payment` with `Outstanding payment required`; then the card form; after paying, `Payment successful! Modification fully settled.`; the card no longer asks for the difference and offers **Modify Booking** again |
| TRV-11-MBK28 | Modify | A change left unpaid can be reverted | A difference left unpaid | Click **Revert**; click **Keep modification**; click **Revert**; click **Confirm Revert** | `Revert this modification? Your original booking dates and price will be restored.`; Keep modification brings back the payment reminder; after Confirm Revert, `Modification reverted — your original booking has been restored.` and the card shows the booking's first guests and total again |
| TRV-11-MBK29 | Modify | A promo code is dropped by a change | A paid booking made with a 10% coupon | Click **Modify Booking**; click **+**; click **Review & Confirm →** | `Your promo code will be removed` and `Code <code> (<currency symbol><discount> discount) won't apply to the modified booking. The confirmation step will show your exact new total.`; on the next step, `Promo removed (<code>)` with `+<currency symbol><discount>` |
| TRV-11-MBK30 | Modify | Guests stop at the places left | A paid booking; a date with few places left chosen in the change window | Click **+** until it stops | Guests stop at the date's places left, shown as `<n> slots available` next to Guests |
| TRV-11-MBK31 | Modify | Places taken meanwhile are reported | The change window with more guests; the server replies that only 1 place is left | Confirm the change | `Only 1 slot(s) available for this departure.` in the window; the booking is unchanged |
| TRV-11-MBK32 | Modify | A plan with no dates says so | The change window; a plan with no dates left | Choose that plan | `No available departures for this plan.` |

## Part E — Phone

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-11-MBK33 | Phone | My Bookings fits a phone | Phone-sized window; a paid booking | Look at its card; click **Modify Booking** | The card and the change window fit the screen; nothing is wider than the screen |

## Bugs

| # | Bug | Steps to Reproduce | Cases | Issue |
| --- | --- | --- | --- | --- |
| 1 | Days away are counted one short, so the refund shown can be wrong | Pay for a booking whose departure is exactly 15 days away and click **Cancel booking**: the window says `Your departure is 14 days away — 70% of your booking total will be refunded.`, but cancelling refunds 100%. A paid booking 2 days away reads `Modifications closed — departure in 1 day`. The count is one day short for most of the day (all but the first hours after midnight); the change window's refund line counts the same way | TRV-11-MBK19, TRV-11-MBK21 | — |
| 2 | A part refund's message shows the amount to a tenth of a cent | Pay for a booking of `$307.97` 12 days away, cancel it and confirm: the message reads `Booking cancelled. 70% refund (215.579) will be processed.`, while the cancel window said `$215.58` | TRV-11-MBK17 | — |
