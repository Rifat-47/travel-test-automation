# TRV-9 — Booking and coupons: Test Cases

A signed-in customer books a trip from the panel on a destination's page. After choosing a plan and a departure date (TRV-7), they set the number of guests, may add a message and a promo code, and click **Book Now**. The site creates the booking, waiting for payment, and opens the payment page. A booking waiting for payment holds its places for a time set by the site (15 minutes unless changed), then frees them.

**Applies to:** the booking panel on a destination's page, `/destinations/<address name>`, once a plan is chosen: Guests, Message, the price summary, Promo Code and **Book Now**.

**Global preconditions:**

- The site is running and has a published destination with an active plan that has upcoming departures with places left.
- Signed in as a new customer made for the test, in a desktop-sized window, unless the case says otherwise.
- Expected prices are worked out from the plan's price and the site's service fee at the time of the test, not fixed amounts. Each test books a departure that still has enough places, chosen at the time of the test.
- Each coupon a case needs is made for that test, with its own new code, and removed afterwards.
- Where a case needs a state the site cannot be put into safely (a server failure, places taken at the last moment), the test fakes the server's reply for that page only.
- Bookings made by the tests are left waiting for payment and free their places on their own. Making a booking sends no email. The tests never cancel a booking, since that sends one.
- Plan tabs, the calendar and **Clear** are covered in TRV-7. The payment page is TRV-10. The bookings list is TRV-11.

## Part A — Guests and message

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-9-BKG01 | Form | The form starts with one guest and no message | On a destination's page | Look at the panel under the calendar | **Guests** set to `1`; **Message (optional)** empty, with `Any special requests or notes…` and `0/500`; **Book Now**; `You'll be taken to the payment page to complete your booking.` |
| TRV-9-BKG02 | Guests | The places left show next to Guests | None | Pick a date | `<n> slots available` next to **Guests**, the date's places left |
| TRV-9-BKG03 | Guests | More guests than places left is refused | A date with `<n>` places left picked | Enter `<n>` + 1 guests; click **Book Now** | `Only <n> slot(s) available for this departure` under **Guests**; the places left turn red; no booking is made |
| TRV-9-BKG04 | Guests | Zero guests is refused | A date picked | Enter `0` guests; click **Book Now** | `Min 1 guest`; no booking is made |
| TRV-9-BKG05 | Guests | Guests must be filled in | A date picked | Empty **Guests**; click **Book Now** | `Required`; no booking is made |
| TRV-9-BKG06 | Form | A date must be picked | No date picked | Click **Book Now** | `Please select a departure date`; no booking is made |
| TRV-9-BKG07 | Message | The message counts its characters | None | Type 20 characters in **Message** | `20/500` |
| TRV-9-BKG08 | Message | The message stops at 500 characters | None | Type 501 characters in **Message** | Only the first 500 are kept; `500/500` and `Maximum 500 characters reached` |

## Part B — Price summary

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-9-BKG09 | Price | No price summary before a date is picked | No date picked | Look above **Book Now** | No `Estimated total` |
| TRV-9-BKG10 | Price | The summary shows the price for the guests | A date with at least three places picked | Enter `3` guests | `<currency symbol><price> × 3 guests` with three times the price; `Estimated total` with the same amount; `Service fee calculated at checkout` |
| TRV-9-BKG11 | Price | One guest is written in the singular | A date picked | Look at the summary with `1` guest | `<currency symbol><price> × 1 guest` |

## Part C — Promo code

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-9-BKG12 | Coupon | The promo code box shows once a date is picked | None | Look above **Book Now**; pick a date | No **Promo Code** before; after, **Promo Code** with an empty box, `Enter promo code`, and **Apply** greyed out until something is typed |
| TRV-9-BKG13 | Coupon | A percentage coupon is applied | A 10% coupon; a date picked | Type its code; click **Apply** | The code and `−<currency symbol><saving> saved`, the saving 10% of the price plus service fee; a **Remove coupon** button; the box goes |
| TRV-9-BKG14 | Coupon | A flat coupon is applied | A coupon for a flat 25 off; a date picked | Apply it | `−<currency symbol>25.00 saved` |
| TRV-9-BKG15 | Coupon | The cap limits a percentage coupon | A 50% coupon capped at 10; a date picked | Apply it | `−<currency symbol>10.00 saved` |
| TRV-9-BKG16 | Coupon | A flat coupon above the price saves the whole price | A flat coupon worth more than the price plus service fee; a date picked | Apply it | The saving equals the price plus service fee, no more |
| TRV-9-BKG17 | Coupon | Codes are made capitals and spaces dropped | A coupon; a date picked | Type its code in small letters with spaces before and after; press Enter | The box shows capitals while typing; Enter applies it; the code shows in capitals without the spaces |
| TRV-9-BKG18 | Coupon | An unknown code is refused | A date picked | Type a code no coupon has; click **Apply** | `Invalid coupon code.` under the box, outlined red; typing again removes the message |
| TRV-9-BKG19 | Coupon | A turned-off coupon is refused | A coupon that is turned off; a date picked | Apply it | `Coupon is inactive.` |
| TRV-9-BKG20 | Coupon | A coupon not yet started is refused | A coupon that starts tomorrow; a date picked | Apply it | `Coupon is not yet valid.` |
| TRV-9-BKG21 | Coupon | An expired coupon is refused | A coupon that ended yesterday; a date picked | Apply it | `Coupon has expired.` |
| TRV-9-BKG22 | Coupon | A used-up coupon is refused | A coupon with no uses left; a date picked | Apply it | `Coupon usage limit reached.` |
| TRV-9-BKG23 | Coupon | A coupon below its minimum is refused | A coupon whose minimum is above one guest's price plus service fee but below two guests'; a date with two places picked | Apply it with `1` guest; then set `2` guests and apply it again | `Minimum booking amount of <minimum> required for this coupon.`; with two guests it is applied |
| TRV-9-BKG24 | Coupon | A coupon can be removed | A coupon applied | Click **Remove coupon** | The code and saving go; the empty box and **Apply** are back |
| TRV-9-BKG25 | Coupon | The saving follows the number of guests | A 10% coupon applied with `1` guest; a date with two places | Set `2` guests | The saving shown is 10% of two guests' price plus service fee |
| TRV-9-BKG26 | Coupon | Another plan drops the coupon | Two plans with departures; a coupon applied | Click the other plan's tab; pick a date | No coupon applied; the promo code box is empty |

## Part D — Book Now

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-9-BKG27 | Book | Book Now makes the booking and opens payment | A date with two places | Pick it; set `2` guests; type a message; click **Book Now** | `Booking created! Complete your payment to confirm.`; the payment page for the new booking, `/checkout/<booking number>`; the booking is the customer's, for that date and plan, 2 guests, with the message, waiting for payment, its total twice the price plus service fee |
| TRV-9-BKG28 | Book | The coupon goes into the booking | A 10% coupon applied | Click **Book Now** | The booking has the coupon's code, a discount equal to the saving shown, and a total of the price plus service fee less the discount |
| TRV-9-BKG29 | Book | A booking holds its places | A date with `<n>` places, at least two | Book it for `2` guests; open the destination again and pick the same date | `<n − 2> slots available` |
| TRV-9-BKG30 | Book | Booking uses up a coupon's last use | A coupon with one use left | Book with it; then, as another customer, apply it | The first booking has the coupon; the second customer sees `Coupon usage limit reached.` |
| TRV-9-BKG31 | Book | A coupon that stops working before Book Now is refused | A coupon applied, then turned off | Click **Book Now** | `Coupon is inactive.` under the promo code and as a message; no booking is made; the page stays |
| TRV-9-BKG32 | Book | Places taken at the last moment are reported | A date picked; the places are taken before **Book Now** (the server replies `Only 1 slot(s) available for this departure.`) | Click **Book Now** | `Only 1 slot(s) available for this departure.` under **Guests** and as a message; the page stays |
| TRV-9-BKG33 | Book | A departure no longer offered is reported | A date picked; the server replies `This departure is not available.` | Click **Book Now** | `This departure is not available.` under the calendar and as a message; the page stays |
| TRV-9-BKG34 | Book | Book Now cannot be sent twice | A date picked | Click **Book Now**; look at it while the booking is made | It reads `Booking…` and is greyed out; only one booking is made |
| TRV-9-BKG35 | Book | A failure to book is reported | A date picked; the server fails to make the booking | Click **Book Now** | `Booking failed` or a message that the booking could not be made; the page stays with the form as it was |

## Part E — Phone

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-9-BKG36 | Phone | Booking works on a phone | Phone-sized window | Pick a date; set guests; apply nothing; click **Book Now** | The panel fits the screen, nothing wider; the payment page for the new booking |

## Bugs

| # | Bug | Steps to Reproduce | Cases | Issue |
| --- | --- | --- | --- | --- |
| 1 | The coupon saving does not follow the number of guests | Pick a date, apply a 10% coupon with 1 guest, then set 2 guests. The panel still shows one guest's saving (for example `−$56.55 saved` instead of `−$113.09 saved`) | TRV-9-BKG25 | — |
| 2 | A failure to book shows `<` as its message | Make the server fail to make the booking (500) and click **Book Now**. The message at the top reads only `<`, the first character of the server's error page, instead of `Booking failed` | TRV-9-BKG35 | — |
| 3 | A coupon refused at Book Now shows one letter as its message | Apply a coupon, turn it off in the admin, then click **Book Now**. Under the promo code it says `Coupon is inactive.`, but the message at the top reads only `C` | TRV-9-BKG31 | — |
