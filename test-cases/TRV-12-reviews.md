# TRV-12 — Reviews: Test Cases

Each destination's page ends with its **Reviews**: every review shows who wrote it, a rating of one to five stars, the date, a title and the review itself, newest first, with the number of reviews in the heading. A signed-in customer whose trip to the destination has ended can write one review of it, and change or delete it later. A customer who has not been there is told reviews are for verified travellers, and one whose trip is still ahead is told the date they can review from.

**Applies to:** `/destinations/<address name>`, under **Reviews**.

**Global preconditions:**

- The site is running with reviews open only to customers whose trip has ended (a confirmed or completed booking of the destination whose return date has passed), as it is set at the time of writing.
- A guest, in a desktop-sized window, unless the case says otherwise. A signed-in customer is a new one made for the test, with a name no other customer has, so their review can be found in the list.
- A finished trip is made for the test: a booking of a departure made for it, then moved into the past and marked completed in the admin, which emails the customer `Booking Completed`. Only the cases that need a finished trip send that email. Each booking, departure and review a test makes is removed afterwards.
- Other tests may post reviews of the same destination at the same time, so cases look for the customer's own review by name. Lists of a set size (none, three, thirteen) and states the site cannot be put into safely (a server failure, an answer that the customer may review when the server would refuse) are faked in the page only.
- Dates are as a browser set to US English shows them: `11/20/2026` in the list, `December 20, 2026` in a notice.
- The rating by the destination's name is covered in TRV-7, and on its card in TRV-5. Booking is TRV-9.

## Part A — The list

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-12-REV01 | List | No reviews is explained | A destination with no reviews | Open its page; look at Reviews | The heading reads `Reviews`, with no count, and `No reviews yet. Be the first to share your experience!` |
| TRV-12-REV02 | List | A review shows who wrote it, the rating and what they wrote | A destination with one review: 4 stars, by `Morgan Lee` | Look at the review | `Morgan Lee`, five stars with the first four lit, the date it was written, its title and the review |
| TRV-12-REV03 | List | The heading counts the reviews | A destination with three reviews | Look at Reviews | `Reviews (3)`, and the three reviews in the server's order, newest first |
| TRV-12-REV04 | List | More than twelve reviews are all counted and shown | A destination with thirteen reviews | Look at Reviews | `Reviews (13)`, and the thirteenth review can be reached |
| TRV-12-REV05 | List | A guest is not asked to write a review | A destination with a review | Look at Reviews | The review; no form and no notice about who can review |
| TRV-12-REV06 | List | A guest cannot change or delete a review | A destination with a review | Look at the review | No **Edit** or **Delete**; its stars cannot be clicked |

## Part B — Who can write a review

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-12-REV07 | Who | A customer without a trip there is told who can review | Signed in; no booking of the destination | Open its page; look at Reviews | `Reviews are for verified travellers`, `Book this destination and complete your trip to share your experience.` and **View tour plans →**; no form |
| TRV-12-REV08 | Who | View tour plans goes to the plans | As TRV-12-REV07 | Click **View tour plans →** | The address ends in `#tour-plans` and the page scrolls to **Tour Plans** |
| TRV-12-REV09 | Who | A customer whose trip is still ahead is told when they can review | Signed in; a booking of the destination, waiting for payment | Open its page; look at Reviews | `You're all booked!` and `You can leave a review after your trip ends on <return date>.`, the return date being the departure date plus the plan's days; no form |
| TRV-12-REV10 | Who | A customer whose trip there has ended can write a review | Signed in; a finished trip to the destination | Open its page; look at Reviews | **Write a Review**: five unlit stars, empty `Review title` and `Share your experience...` boxes, `0/100` and `0/2000`, and **Submit Review**; no notice |
| TRV-12-REV11 | Who | A trip to another destination does not count | Signed in; a finished trip to another destination only | Open this destination's page; look at Reviews | `Reviews are for verified travellers`; no form |

## Part C — Writing a review

The form shows because the answer to "may this customer review?" is faked to yes; posting still goes to the server.

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-12-REV12 | Form | Clicking a star lights it and those before it | The form | Click the fourth star; then the second | Four stars lit; then two |
| TRV-12-REV13 | Form | A review needs a rating | The form | Type a title and a review, choose no stars; click **Submit Review** | `Please select a rating`; nothing is posted and what was typed stays |
| TRV-12-REV14 | Form | A review needs a title and some words | The form | Choose 5 stars, leave both boxes empty; click **Submit Review** | `Title is required` and `Review body is required`; nothing is posted |
| TRV-12-REV15 | Form | The counters follow what is typed | The form | Type `Sunny` as the title and `Great food` as the review; delete a letter of the title | `5/100` and `10/2000`; then `4/100` |
| TRV-12-REV16 | Form | The title stops at 100 characters | The form | Type 99 characters in the title; then 3 more | No message at 99; then the title holds 100 characters, `100/100` and `Maximum 100 characters reached` |
| TRV-12-REV17 | Form | The review stops at 2000 characters | The form | Type 1999 characters in the review; then 3 more | No message at 1999; then the review holds 2000 characters, `2000/2000` and `Maximum 2000 characters reached` |
| TRV-12-REV18 | Form | A title of only spaces is not a title | The form | Choose 3 stars, type three spaces as the title and a review; click **Submit Review** | `Title is required` under the title |
| TRV-12-REV19 | Form | The server's reason for refusing a review is shown | The form; the customer has no trip there, so the server refuses | Choose 5 stars, type a title and a review; click **Submit Review** | `You can only review a destination after completing a booking there.`; what was typed stays |
| TRV-12-REV20 | Form | A failure to post keeps what was written | The form; the server fails | Choose 4 stars, type a title and a review; click **Submit Review** | `Failed to submit review`; the stars, title and review stay, and **Submit Review** can be clicked again |

## Part D — Posting, changing and deleting a review

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-12-REV21 | Own review | Posting a review adds it to the top of the list | A finished trip to the destination; its page open | Choose 5 stars, type a title and a review; click **Submit Review** | `Review submitted!`; at the top of the list, the review with the customer's name, five lit stars, today's date, the title and the review; the form is gone |
| TRV-12-REV22 | Own review | Posting a review updates the destination's rating | As TRV-12-REV21 | Post a review | The number of reviews by the destination's name counts the new one, without reloading |
| TRV-12-REV23 | Own review | A customer can change or delete their own review | The customer's review of the destination | Open its page; look at the review | **Edit** and **Delete** on it; no form and no notice |
| TRV-12-REV24 | Own review | Changing a review saves the new rating and words | The customer's 4-star review | Click **Edit**; choose 2 stars, change the title and the review; click **Save** | The boxes hold the review's rating, title and words when opened; `Review updated!`; the review shows 2 stars and the new title and words, also after reloading |
| TRV-12-REV25 | Own review | Cancel gives up the changes | The customer's review | Click **Edit**; choose 1 star and change the title; click **Cancel**; click **Edit** again | The review shows its rating and title as saved, and the boxes hold them again |
| TRV-12-REV26 | Own review | A changed review needs a title | The customer's review | Click **Edit**; empty the title; click **Save** | `Update failed`; after reloading, the review keeps its title |
| TRV-12-REV27 | Own review | Deleting a review removes it and brings back the form | The customer's review | Click **Delete** | `Review deleted`; the review is gone, also after reloading, and **Write a Review** shows again |
| TRV-12-REV28 | Own review | A customer cannot change another customer's review | Signed in; a review by another customer | Look at the review | No **Edit** or **Delete** |

## Part E — Phone

| ID | Feature | Title | Precondition | Steps | Expected Outcome |
| --- | --- | --- | --- | --- | --- |
| TRV-12-REV29 | Phone | The reviews and the form fit a phone | Phone-sized window; the form and a long review | Scroll to Reviews | The form and the review fit the screen's width; nothing is wider than the screen |

## Bugs

| # | Bug | Steps to Reproduce | Cases | Issue |
| --- | --- | --- | --- | --- |
| 1 | Only the first twelve reviews can be seen, and the heading counts only those | Open a destination with thirteen reviews: the heading reads `Reviews (12)` and the thirteenth review cannot be reached (the list has no more pages). A customer whose own review is not among the first twelve is shown the form again, and posting gets `You have already reviewed this destination.` | TRV-12-REV04 | — |
| 2 | A title of only spaces passes the form, and the server's refusal shows as a vague message | Choose a rating, type three spaces as the title and a review, click **Submit Review**: no message under the title, and `Failed to submit review` shows (the server answered that the title may not be blank) | TRV-12-REV18 | — |
| 3 | Changes given up with Cancel come back when Edit is clicked again | On your own review click **Edit**, change the title, click **Cancel**, then **Edit** again: the title box holds the changed title, not the saved one; **Save** would save it | TRV-12-REV25 | — |
