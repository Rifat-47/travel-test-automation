# TRV-8 — Wishlist: Test Cases

A signed-in customer saves destinations with the heart button, which appears on every destination card and next to the name on a destination's page. The top bar shows how many destinations are saved. **My Wishlist** (`/wishlist`) lists them, newest saved first, and a destination can be removed from there or from any heart. Guests see no hearts.

**Applies to:** the heart buttons on destination cards (Home, Destinations, a destination's related destinations, My Wishlist) and on a destination's page; the wishlist count in the top bar; My Wishlist, `/wishlist`.

**Global preconditions:**

- The site is running and has published destinations, more than ten of them, some featured.
- Signed in as a new customer made for the test, with an empty wishlist, in a desktop-sized window, unless the case says otherwise. Each test has its own customer, so no test sees another test's saves.
- Expected lists are worked out from the site's own destination data at the time of the test, not fixed names. Where a case needs a state the site does not have (a server failure), the test fakes the server's reply for that page only.
- A guest opening `/wishlist` is sent to Login: covered in TRV-0 and TRV-2. The wishlist button in the top bar is covered in TRV-4. What a card shows is covered in TRV-5.
- No case here expects an email.

## Part A — Saving and removing

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-8-WSH01 | Hearts | Guests see no hearts | Not signed in | Look at the cards on Destinations and on Home, and next to a destination's name on its page | No **Save to wishlist** button anywhere |
| TRV-8-WSH02 | Hearts | Every card has a heart for a customer | None | Open Destinations | Each card has a **Save to wishlist** button, its heart empty |
| TRV-8-WSH03 | Hearts | Save from a card | On Destinations | Click a card's **Save to wishlist** | `Saved to wishlist`; the button becomes **Remove from wishlist** with a filled heart; the page stays on Destinations; the top bar count shows `1` |
| TRV-8-WSH04 | Hearts | Remove from a card | One destination saved, on Destinations | Click its card's **Remove from wishlist** | `Removed from wishlist`; the button becomes **Save to wishlist**; no count in the top bar |
| TRV-8-WSH05 | Hearts | Save from a destination's page | On a destination's page | Click **Save to wishlist** next to the name | `Saved to wishlist`; the button becomes **Remove from wishlist**; the top bar count shows `1` |
| TRV-8-WSH06 | Hearts | Remove from a destination's page | The destination saved, on its page | Click **Remove from wishlist** next to the name | `Removed from wishlist`; the button becomes **Save to wishlist** |
| TRV-8-WSH07 | Hearts | A save shows everywhere | None | Save a destination on its page; open Destinations | Its card shows **Remove from wishlist**; the other cards still show **Save to wishlist** |
| TRV-8-WSH08 | Hearts | Save from Home and from related destinations | None | Save a featured card on Home; then, on a destination's page, save a card under `You might also like` | Both saved: `Saved to wishlist` each time, and the count shows `2` |
| TRV-8-WSH09 | Hearts | Hearts work by keyboard | On Destinations | Tab to a card's heart and press Enter; then press Space | Enter saves it and Space removes it again, without opening the destination |
| TRV-8-WSH10 | Hearts | A failed save is undone | The server fails to save | Click a card's **Save to wishlist** | `Something went wrong. Please try again.`; the heart is empty again; no count in the top bar |
| TRV-8-WSH11 | Hearts | A failed removal is undone | One destination saved; the server fails to remove | Click its **Remove from wishlist** | `Something went wrong. Please try again.`; the heart stays filled; the count stays `1` |
| TRV-8-WSH12 | Keeping | Saves are kept | Two destinations saved | Reload; then log out and sign in again | Both still saved after each step: their hearts filled, the count `2` |
| TRV-8-WSH13 | Keeping | Each customer has their own wishlist | Customer A has saved a destination | Log out; sign in as customer B in the same browser, without reloading | B's hearts are empty, no count in the top bar, and My Wishlist shows `No saved destinations yet` |

## Part B — The count in the top bar

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-8-WSH14 | Count | No count for an empty wishlist | Nothing saved | Look at the wishlist button in the top bar | No number on it |
| TRV-8-WSH15 | Count | The count shows how many are saved | None | Save three destinations | `3` on the wishlist button |
| TRV-8-WSH16 | Count | More than nine shows 9+ | None | Save ten destinations | `9+` on the wishlist button |
| TRV-8-WSH17 | Count | The phone menu shows the count | Two destinations saved; phone-sized window | Open the menu | `2` next to **My Wishlist** |

## Part C — My Wishlist

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-8-WSH18 | Page | An empty wishlist is explained | Nothing saved | Open `/wishlist` | `My Wishlist`, `0 saved destinations`, `No saved destinations yet`, `Browse destinations and tap the heart icon to save them here for later.` and **Browse Destinations** |
| TRV-8-WSH19 | Page | Browse Destinations opens Destinations | Nothing saved, on `/wishlist` | Click **Browse Destinations** | `/destinations` |
| TRV-8-WSH20 | Page | Saved destinations are listed, newest saved first | None | Save destination A, then B, then C; open `/wishlist` | Cards for C, B and A, in that order; `3 saved destinations` |
| TRV-8-WSH21 | Page | One saved destination is counted in the singular | One destination saved | Open `/wishlist` | `1 saved destination` |
| TRV-8-WSH22 | Page | The cards show the destinations' details | One destination saved | Open `/wishlist` | Its card shows its photo, name, country, category, tagline and `From` price, as on Destinations, with a filled heart |
| TRV-8-WSH23 | Page | A card opens its destination | One destination saved, on `/wishlist` | Click its card | That destination's page, its heart filled |
| TRV-8-WSH24 | Page | Removing a card takes it off the list | Two destinations saved, on `/wishlist` | Click one card's **Remove from wishlist** | `Removed from wishlist`; that card goes; `1 saved destination`; the count shows `1` |
| TRV-8-WSH25 | Page | Removing the last card shows the empty wishlist | One destination saved, on `/wishlist` | Click its **Remove from wishlist** | `0 saved destinations` and `No saved destinations yet` |
| TRV-8-WSH26 | Page | A failure to load is reported | One destination saved; the server fails to send the wishlist | Open `/wishlist` | A message that the wishlist could not be loaded, not `No saved destinations yet` |
| TRV-8-WSH27 | Page | The wishlist fits a phone | Two destinations saved; phone-sized window | Open `/wishlist` | The cards one below the other; nothing wider than the screen |

## Bugs

| # | Bug | Steps to Reproduce | Cases | Issue |
| --- | --- | --- | --- | --- |
| 1 | A failure to load the wishlist shows it as empty | Make the server fail to send the wishlist (500) and open `/wishlist`. After about 8 seconds the page shows `0 saved destinations` and `No saved destinations yet` | TRV-8-WSH26 | — |
| 2 | The next customer on the same browser sees the last customer's wishlist | Customer A saves a destination, then logs out. Customer B signs in on the same browser without reloading. B's top bar count shows `1`, the destination's heart is filled, and My Wishlist lists A's destination | TRV-8-WSH13 | — |
| 3 | A heart loses keyboard focus once it is clicked | On Destinations, Tab to a card's heart and press Enter. It saves, but focus moves to the page itself, so pressing Space next scrolls the page instead of removing the save | TRV-8-WSH09 | — |
