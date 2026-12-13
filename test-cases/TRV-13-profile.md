# TRV-13 — Profile and change password: Test Cases

**Profile** greets the customer by first name, shows their username, and has three tabs. **Profile** holds their details (first and last name, email, phone and a short bio) and their picture, which they can upload or remove; the initials stand in for a missing picture. **Password** changes their password, after asking for the current one. **My Bookings** is TRV-11.

**Applies to:** `/profile`, on **Profile** and **Password**.

**Global preconditions:**

- Signed in as a new customer made for the test, named `Nora Vance` where a case shows the name, in a desktop-sized window, on Profile, unless the case says otherwise. The customer's username is their email before the `@`.
- A picture uploaded in a test is removed afterwards. Pictures are small images drawn for the test.
- Nothing here sends an email.
- A server failure is faked in the page only.
- Opening Profile from the account menu, and the menu itself, are TRV-4. A guest being sent to Login is TRV-2.

## Part A — Details

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-13-PRF01 | Details | Profile opens on the details | None | Open `/profile` | `Hello, Nora` and `@<username>`; the tabs **Profile** (chosen), **My Bookings** and **Password**; `Nora`, `Vance` and the customer's email in their boxes; an empty phone box showing `+1 234 567 8900`, an empty bio with `0/500`, and **Save Changes** |
| TRV-13-PRF02 | Details | New names are saved and shown | None | Change the names to `Iris` and `Holt`; click **Save Changes**; open the account menu; reload | `Profile updated!`; `Hello, Iris`; the menu shows `IH`, `Iris Holt` and the email; after reloading, the boxes hold `Iris` and `Holt` |
| TRV-13-PRF03 | Details | Phone and bio are saved | None | Type `+44 20 7946 0958` as the phone and a bio; click **Save Changes**; reload | `Profile updated!`; after reloading, the phone and bio are there, and the bio's count is its length |
| TRV-13-PRF04 | Details | Last name, phone and bio can be emptied | A saved phone and bio | Empty the last name, phone and bio; click **Save Changes**; reload | `Profile updated!`; after reloading, those three are empty and the first name is still `Nora` |
| TRV-13-PRF05 | Details | The first name cannot be emptied | None | Empty the first name; click **Save Changes** | `First name is required` under it, and no `Profile updated!`; the name stays `Nora` |
| TRV-13-PRF06 | Details | The email is required | None | Empty the email; click **Save Changes** | `Email is required` under it |
| TRV-13-PRF07 | Details | The email must look like an email | None | Type `nora@site` as the email; click **Save Changes** | `Enter a valid email address` under it |
| TRV-13-PRF08 | Details | A new email is saved | None | Type an unused email; click **Save Changes**; reload | `Profile updated!`; after reloading, the box holds the new email |
| TRV-13-PRF09 | Details | The names stop at 50 characters | None | Type 49 characters in the first name, then 3 more; the same in the last name | No message at 49; then the box holds 50 characters and `Maximum 50 characters reached` shows under it |
| TRV-13-PRF10 | Details | The phone stops at 20 characters | None | Type `+1 234 567 8900 12345` (21 characters) as the phone | The box holds the first 20; `Maximum 20 characters reached` |
| TRV-13-PRF11 | Details | The email stops at 100 characters | None | Type 99 characters as the email, then 3 more | No message at 99; then the box holds 100 characters; `Maximum 100 characters reached` |
| TRV-13-PRF12 | Details | The bio counts its characters and stops at 500 | None | Type `Hiker` as the bio; then 499 characters, then 3 more | `5/500`; no message at 499; then the bio holds 500 characters, `500/500` and `Maximum 500 characters reached` |
| TRV-13-PRF13 | Details | A failure to save keeps what was typed | The server fails | Change the first name to `Iris` and type a bio; click **Save Changes** | `Update failed`; the boxes keep what was typed, the greeting stays `Hello, Nora`, and **Save Changes** can be clicked again |

## Part B — Picture

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-13-PRF14 | Picture | Without a picture the initials show | No picture | Look above the details | `NV` in a circle, the **Change profile picture** button and no **Remove profile picture** |
| TRV-13-PRF15 | Picture | A PNG picture is saved and shown | No picture | Click **Change profile picture**; choose a PNG; reload | `Profile picture updated!`; the picture in the circle and on the account menu button, and **Remove profile picture**; it stays after reloading |
| TRV-13-PRF16 | Picture | JPG and WebP pictures are taken too | None | Choose a JPG; remove it; choose a WebP | `Profile picture updated!` each time, and the site keeps each one |
| TRV-13-PRF17 | Picture | Removing the picture brings back the initials | A picture | Click **Remove profile picture**; reload | `Profile picture removed.`; `NV` in the circle and on the account menu button; no **Remove profile picture**; still so after reloading |
| TRV-13-PRF18 | Picture | Only JPG, PNG and WebP pictures are taken | No picture | Choose a GIF | `Only JPG, PNG, and WebP images are allowed.`; nothing is sent and the initials stay |
| TRV-13-PRF19 | Picture | A picture over 2 MB is refused | No picture | Choose a 3 MB PNG | `Image must be smaller than 2 MB.`; nothing is sent and the initials stay |
| TRV-13-PRF20 | Picture | A failure to upload leaves the initials | No picture; the server fails | Choose a PNG | `Failed to upload image. Please try again.`; the initials stay |

## Part C — Password

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-13-PRF21 | Password | Password shows three hidden boxes | None | Click **Password** | **Password** chosen; `Current password *`, `New password *` and `Confirm new password *`, each empty and hiding what is typed; **Change Password** |
| TRV-13-PRF22 | Password | The eye shows and hides a password | Password | In each box type a password; click its eye twice | The eye reads `Show password`; the password shows and the eye reads `Hide password`; then it is hidden again |
| TRV-13-PRF23 | Password | All three passwords are needed | Password | Click **Change Password** with the boxes empty | `Current password is required`, `New password is required` and `Please confirm your new password` |
| TRV-13-PRF24 | Password | The new password needs 8 characters | Password | Type 7 characters as the new password and leave the box; then type 8 | `Password must be at least 8 characters`; then it goes |
| TRV-13-PRF25 | Password | The new password cannot be only numbers | Password | Type `48151623` as the new password and leave the box | `Password cannot be entirely numeric` |
| TRV-13-PRF26 | Password | The confirmation must match | Password | Type a new password and a different confirmation; leave the box | `Passwords do not match` under the confirmation |
| TRV-13-PRF27 | Password | A wrong current password is refused | Password | Type a wrong current password and a strong new one twice; click **Change Password** | `Incorrect password.` under the current password; no `Password changed!` |
| TRV-13-PRF28 | Password | A common password is refused | Password | Type the current password and `password123` twice; click **Change Password** | `This password is too common.` under the new password |
| TRV-13-PRF29 | Password | A changed password is the one that signs in | Password | Type the current password and a strong new one twice; click **Change Password**; log out; sign in with the old password, then the new one | `Password changed!`, the boxes empty and the customer still signed in; then `Invalid credentials.` with the old password, and `Welcome back!` with the new one |
| TRV-13-PRF30 | Password | A failure to change the password is reported | Password; the server fails | Type the current password and a strong new one twice; click **Change Password** | `Password change failed`; the boxes keep what was typed |

## Part D — Phone

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-13-PRF31 | Phone | Profile fits a phone | Phone-sized window | Look at the details; tap **Password** | The boxes and buttons fit the screen's width on both tabs; nothing is wider than the screen |

## Bugs

| # | Bug | Steps to Reproduce | Cases | Issue |
| --- | --- | --- | --- | --- |
| 1 | A new email is not saved, though the page says it is | On Profile, type another email and click **Save Changes**: `Profile updated!` shows, but after reloading the old email is back. The server does not take a new email from Profile, and the page does not say so | TRV-13-PRF08 | — |
| 2 | An emptied first name is not saved, though the page says it is | On Profile, empty the first name and click **Save Changes**: `Profile updated!` shows and no message asks for a name; the server keeps the old name, so the greeting and, after reloading, the box show it again | TRV-13-PRF05 | — |
