# Scenario checklist

Checked on 28 December 2026 in Google Chrome, using the production frontend build, a fresh SQLite database and the `seed_demo` sample data.

## New employee

- [x] Sign up, then get directed to sign in
- [x] The same email in different capitals is refused
- [x] Sign in and request an available laptop; the request shows as Pending
- [x] After signing out, the employee area requires sign-in again
- [x] Reset the password from the emailed link; the new password works and the old one does not

## Two requests, one item

- [x] Two employees request the same laptop
- [x] Staff approve one request; the laptop becomes Reserved
- [x] The second approval is refused with an explanation, and that request stays Pending
- [x] Each employee sees only their own request, including through direct API links
- [x] An employee with the item page already open is told why the request failed and sees the new availability

## Pickup and return

- [x] Staff record pickup with a due time; a past due time is refused
- [x] The employee sees the due time
- [x] An overdue loan appears in the staff overdue view with borrower and due time, and in the employee's requests
- [x] Recording the return clears the overdue flag and makes the item available
- [x] The next pending request can then be approved

## Cancellation and repair

- [x] Staff cancel an uncollected reservation with a reason; the item is released and the employee sees the reason
- [x] An employee cancels their own request
- [x] A damaged return sends the item to maintenance, where it cannot be requested
- [x] After staff put it back into service, it can be requested again

## Inventory and history

- [x] Add, edit, search and filter items; a duplicate asset tag is refused
- [x] Retiring is blocked while a request is open; retired items leave the employee catalog
- [x] Staff can look up an item's full history
- [x] Rejection requires a reason, which the employee can see

## Automated checks

- Backend tests: 20 passed
- Frontend production build and TypeScript check: passed
- Two actions sent at the same moment (approve/approve, approve/reject, cancel/pickup, retire/request), 20 rounds each: only one succeeded every time
