# TRV-7 — Destination details, plans and departures: Test Cases

A destination's page shows its photos, name, country, category, rating, starting price, tagline, description and share buttons. Below them are its tour plans as tabs, each with its length, group size, price and a day-by-day itinerary. On the right, a guest is asked to sign in to book. A signed-in customer sees the chosen plan and a calendar of its departures, and picking a date shows when the tour leaves and returns, and how many places are left. Related destinations follow at the bottom.

**Applies to:** the customer site's destination page, `/destinations/<address name>`.

**Global preconditions:**

- The site is running and has published destinations: some with more than one tour plan, some with gallery photos and some without, some with reviews, and some sharing a category or country.
- Not signed in, on a destination's page, in a desktop-sized window, unless the case says otherwise. "Signed in" means a new customer made for the test.
- What a case expects is worked out from the site's own data for that destination at the time of the test, not from fixed names, prices or dates. Where a case needs a state the site does not have (a destination with no plans, a departure with no places left, a server failure), the test fakes the server's reply for that page only. Nothing is changed on the server.
- The top bar, footer, theme and tab title are covered in TRV-4. What a destination card shows is covered in TRV-5. Saving to the wishlist is TRV-8. The number of guests, the message, coupons and **Book Now** are TRV-9. The reviews list is TRV-12.
- No case here expects an email.

## Part A — The page

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET01 | Page | The page opens from its address | None | Open `/destinations/<address name>` | That destination's page; its name as the main heading |
| TRV-7-DET03 | Page | The breadcrumb leads back | None | Look above the photos; click **Destinations**, then go back and click **Home** | `Home / Destinations / <name>`; **Destinations** opens `/destinations`; **Home** opens `/` |
| TRV-7-DET04 | Page | The country and category show under the name | The destination has a category | Look under the name | `<country> · <category>` |
| TRV-7-DET05 | Page | A destination without a category shows only its country | The destination has no category | Look under the name | `<country>` with no `·` |
| TRV-7-DET06 | Page | The tagline shows | The destination has a tagline | Look under the name and price | The tagline |
| TRV-7-DET07 | Page | The description shows in full | None | Look at **About this destination** | The whole description, with its line breaks |
| TRV-7-DET08 | Page | An unknown address is explained | None | Open `/destinations/<an address no destination has>` | `Destination not found` and a **Back to destinations** link to `/destinations` |
| TRV-7-DET09 | Page | A failure to load is reported as a failure | The server fails to send the destination | Open its page | A message that the destination could not be loaded, not `Destination not found` |

## Part B — Rating and price

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET10 | Rating | The rating shows with the number of reviews | The destination has reviews | Look to the right of the name | Its average rating, rounded, in stars, and `(<number of reviews>)` |
| TRV-7-DET11 | Rating | No rating shows without reviews | The destination has no reviews | Look to the right of the name | No stars and no count |
| TRV-7-DET12 | Price | The starting price is the cheapest plan | The destination has more than one plan | Look to the right of the name | `From <currency symbol><lowest plan price> /guest` |
| TRV-7-DET13 | Price | The currency symbol comes from the site settings | None | Look at every price on the page | Each starts with the site's currency symbol |
| TRV-7-DET14 | Price | No starting price without plans | The destination has no plans | Look to the right of the name and at the booking panel | No `From` price anywhere |

## Part C — Photos

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET15 | Photos | A destination without gallery photos shows its main photo | No gallery photos | Look at the photo area | The main photo alone; no arrows, dots or thumbnails |
| TRV-7-DET16 | Photos | The gallery starts with the main photo | Gallery photos | Look at the photo area | The main photo first, then each gallery photo in the site's order, as thumbnails below; dots, one for each photo |
| TRV-7-DET17 | Photos | A thumbnail shows its photo | Gallery photos | Click the third thumbnail | The third photo, with its caption if it has one; that thumbnail and dot marked |
| TRV-7-DET18 | Photos | Next and Previous move through the photos | Gallery photos | Point at the photo; click **Next image**, then **Previous image** | The second photo, then the first again |
| TRV-7-DET19 | Photos | The photos wrap around | Gallery photos | On the first photo, click **Previous image**; then click **Next image** | The last photo; then the first again |
| TRV-7-DET20 | Photos | A dot shows its photo | Gallery photos | Click the last dot | The last photo |
| TRV-7-DET21 | Photos | Clicking the photo opens it full screen | Gallery photos | Click the shown photo | A full-screen view of that photo, with `<position> / <number of photos>`, **Close**, **Previous**, **Next** and the thumbnails |
| TRV-7-DET22 | Photos | The expand button opens the full-screen view | None | Point at the photo; click **Open fullscreen** | The full-screen view of the shown photo |
| TRV-7-DET23 | Photos | The full-screen view moves through the photos | Full screen, gallery photos | Click **Next**; click **Previous**; click the last thumbnail | The count and photo follow each step: `2 / n`, `1 / n`, `n / n` |
| TRV-7-DET24 | Photos | The full-screen view works by keyboard | Full screen, gallery photos | Press the Right arrow, the Left arrow, then Escape | Next photo; back again; the view closes |
| TRV-7-DET25 | Photos | The full-screen view closes | Full screen | Click **Close**; open it again and click the dark area outside the photo | It closes both times; clicking the photo itself does not close it |
| TRV-7-DET26 | Photos | The page does not scroll behind the full-screen view | Full screen | Scroll the mouse wheel | The page behind stays put; after closing, the page scrolls again |

## Part D — Share

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET27 | Share | The share buttons follow the site settings | None | Look under the name | `Share:` and a button for each share option turned on in the site settings (WhatsApp, Facebook, Twitter / X, LinkedIn, Copy), and none for those turned off |
| TRV-7-DET28 | Share | A share button shares this page | WhatsApp on | Click **Share on WhatsApp** | A new window opens WhatsApp's share page with `Check out <name>` and this page's address |
| TRV-7-DET29 | Share | Each network gets this page's address | None | Click **Share on Facebook**, **Share on Twitter / X** and **Share on LinkedIn** | Each opens that network's share page in a new window, with this page's address |
| TRV-7-DET30 | Share | Copy puts the address on the clipboard | Copy on | Click **Copy** | `Copied!` for about two seconds, then `Copy` again; the clipboard holds this page's address |
| TRV-7-DET31 | Share | No share row when every option is off | Every share option off in the site settings | Look under the name | No `Share:` row |

## Part E — Tour plans

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET32 | Plans | Each active plan has a tab, shortest first | More than one plan | Look at **Tour Plans** | One tab for each active plan, shortest first; the first one chosen |
| TRV-7-DET33 | Plans | The chosen plan's details show | None | Look under the tabs | `<n> days`, `Max <n> guests`, `<currency symbol><price> / guest` for the chosen plan |
| TRV-7-DET34 | Plans | Another tab shows its plan | More than one plan | Click the second tab | That tab is marked; its length, group size, price and itinerary show |
| TRV-7-DET35 | Plans | One day and one guest are written in the singular | A one-day plan for one guest | Look at its details | `1 day`, `Max 1 guest` |
| TRV-7-DET36 | Plans | A plan turned off is not shown | One of the destination's plans is turned off | Look at the tabs | No tab for it; the starting price ignores it |
| TRV-7-DET37 | Plans | A plan without an itinerary says so | The chosen plan has no days | Look under its details | `No itinerary available for this plan.` |
| TRV-7-DET38 | Plans | No plans section without plans | The destination has no plans | Look below the description | No **Tour Plans** heading or tabs |

## Part F — Itinerary

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET39 | Itinerary | The itinerary lists every day, folded | The chosen plan has days | Look at **Itinerary** | `Itinerary` with `<n> days`; one row per day in order, `Day <number>` and its title, all folded |
| TRV-7-DET40 | Itinerary | The number of meals shows on a folded day | A day with two meals | Look at its row | `2 meals included`; a day with one meal shows `1 meal included`; a day with none shows nothing |
| TRV-7-DET41 | Itinerary | Opening a day shows its details | None | Click a day | Its description; **Meals** with Breakfast, Lunch and Dinner, those not included struck through; **Accommodation** if it has one |
| TRV-7-DET42 | Itinerary | Only one day is open at a time | One day open | Click another day | The new day opens; the first one folds |
| TRV-7-DET43 | Itinerary | A day folds again | One day open | Click it again | It folds |
| TRV-7-DET44 | Itinerary | A long day's description shows in full | A day with a long description and accommodation | Open it | The whole description and the accommodation show, nothing cut off |
| TRV-7-DET45 | Itinerary | Days can be opened by keyboard and announced | None | Tab to a day and press Enter | It opens, and is announced as expanded; Enter again folds it |
| TRV-7-DET46 | Itinerary | Another plan's itinerary starts folded | A day open | Click another plan's tab | That plan's days, all folded |

## Part G — Booking panel for guests

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET47 | Guest | Guests are asked to sign in | Not signed in | Look at the panel on the right | `From <price> /guest`, `Sign in to book this destination`, **Login to Book**, `Don't have an account? Register`; no calendar |
| TRV-7-DET48 | Guest | Login to Book returns to the destination | Not signed in | Click **Login to Book**; sign in | The login page, then this destination's page again, now with the calendar |
| TRV-7-DET49 | Guest | Register opens registration | Not signed in | Click **Register** | `/register` |

## Part H — Departures

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET50 | Departures | The panel shows the chosen plan | Signed in | Look at the panel | The chosen plan's name, `<n> days · <price> /guest`; **Pick a Departure**; `Select a highlighted date to book.` |
| TRV-7-DET51 | Departures | The calendar opens on the first departure | Signed in; the plan's first departure is in a later month | Look at the calendar | The month of the first departure, with that date highlighted |
| TRV-7-DET52 | Departures | Only departures with places can be picked | Signed in | Look at the dates of the shown month | The plan's upcoming departure dates that have places are highlighted and can be clicked; every other date is greyed out and does nothing when clicked |
| TRV-7-DET53 | Departures | Past dates cannot be picked | Signed in | Go back to earlier months | No date before today can be picked |
| TRV-7-DET54 | Departures | Picking a date shows the trip | Signed in | Click a highlighted date | **Departure** with that date, **Return** with the departure date plus the plan's length in days (a 5-day plan leaving 1 March returns 6 March), and `<n> slots available` |
| TRV-7-DET55 | Departures | One place left is written in the singular | Signed in; a departure with one place left | Pick it | `1 slot available` |
| TRV-7-DET56 | Departures | A full departure is not offered | Signed in; a departure with no places left | Look at its date | It is greyed out and cannot be picked |
| TRV-7-DET57 | Departures | Clear removes the picked date | Signed in; a date picked | Click **Clear** | The **Departure** and **Return** boxes go; `Select a highlighted date to book.` again |
| TRV-7-DET58 | Departures | Another plan has its own departures | Signed in; two plans; a date picked | Click the other plan's tab | The panel shows the other plan; the picked date is cleared; the calendar shows that plan's departures |
| TRV-7-DET59 | Departures | A plan without departures says so | Signed in; the chosen plan has no upcoming departures | Look at the panel | `No upcoming departures available.`; no calendar |
| TRV-7-DET60 | Departures | A destination without plans says so | Signed in; the destination has no plans | Look at the panel | `No tours available yet`, a note to check back soon, and a **contact us** link to the site's contact email; **Book Now** disabled |
| TRV-7-DET61 | Departures | A failure to load departures is reported | Signed in; the server fails to send the departures | Look at the panel | A message that the dates could not be loaded, not `No upcoming departures available.` |

## Part I — Related destinations

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET62 | Related | Related destinations show at the bottom | None | Scroll to the bottom | `You might also like` with up to the number of cards set in the site settings |
| TRV-7-DET63 | Related | Same category first, then same country | None | Look at the cards | Destinations in the same category first, highest rated first; then ones in the same country to fill the rest; never this destination |
| TRV-7-DET64 | Related | A related card opens its destination | None | Click a card | That destination's page, with its own details and related destinations |
| TRV-7-DET65 | Related | Nothing related hides the section | No other destination shares its category or country | Scroll to the bottom | No `You might also like` |
| TRV-7-DET66 | Related | The section can be turned off | Related count set to 0 in the site settings | Scroll to the bottom | No `You might also like` |

## Part J — Phone

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-7-DET67 | Phone | The page fits a phone | Phone-sized window | Scroll down the page | Photos, details, plans, booking panel and reviews one below the other; nothing wider than the screen |
| TRV-7-DET68 | Phone | Photos change with a swipe | Phone-sized window; gallery photos | Swipe left on the photo, then right | The next photo, then the first again |
| TRV-7-DET69 | Phone | The full-screen view works by swiping | Phone-sized window; full screen | Swipe left | The next photo; `Swipe to navigate` shows; no arrow buttons |
| TRV-7-DET70 | Phone | Related destinations scroll sideways | Phone-sized window | Scroll the related cards sideways | The cards move in one row |

## Bugs

| # | Bug | Steps to Reproduce | Cases | Issue |
| --- | --- | --- | --- | --- |
| 1 | A failure to load the destination says it does not exist | Make the server fail to send a destination (500). After about 8 seconds the page shows `Destination not found`, as for an address that does not exist | TRV-7-DET09 | — |
| 2 | A plan turned off still shows as a tab | Turn off one of a destination's plans. Its page still shows a tab for it with its price and itinerary. The site does not send departures for it (404), so its calendar says `No upcoming departures available.` | TRV-7-DET36 | — |
| 3 | A failure to load departures says there are none | Signed in, make the server fail to send a plan's departures (500). After about 8 seconds the panel shows `No upcoming departures available.` | TRV-7-DET61 | — |
| 4 | Login to Book does not return to the destination | Signed out, on a destination's page, click **Login to Book** and sign in. The site opens Home (`/`), not the destination | TRV-7-DET48 | — |
| 5 | A long itinerary day is cut off | Open a day whose description and accommodation are taller than about 600 pixels (for example 40 short lines). The bottom of the day is cut off and cannot be scrolled to | TRV-7-DET44 | — |
| 6 | An open day stays open on another plan | Open Day 1 of the first plan's itinerary, then click the second plan's tab. Day 1 of the second plan is already open | TRV-7-DET46 | — |
