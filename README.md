# EquipTrack — Office Equipment Checkout System

## Project overview

EquipTrack is a web application for employee equipment requests and staff inventory management. Employees can browse equipment, submit requests, cancel their own requests before pickup, and track request status. Staff can manage inventory, approve or reject requests, cancel reservations before pickup, issue equipment, process returns, search requests, and review action history.

## Technology stack

- Backend: Python, Django, Django REST Framework, SQLite
- Frontend: Next.js, React, TypeScript, Tailwind CSS, Motion
- Authentication: DRF token authentication

## Project structure

```text
EquipTrack/
├── backend/
│   ├── accounts/
│   ├── inventory/
│   ├── loans/
│   ├── config/
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
└── README.md
```

## Backend setup (Windows PowerShell)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

Backend API base URL: `http://127.0.0.1:8000/api/`

For local password-reset testing, the example environment uses Django's console email backend. After a reset request, look for the `PASSWORD RESET LINK:` line in the backend terminal. Configure SMTP only when you want real email delivery.

### Demo accounts

`seed_demo` creates these accounts, six sample items and one overdue loan. It only runs in debug mode and is safe to run again; doing so resets these three passwords. They are for local demos only.

| Role | Email | Password |
|---|---|---|
| Employee | `sara.employee@example.com` | `Demo-Pass-2026` |
| Employee | `bilal.employee@example.com` | `Demo-Pass-2026` |
| Staff | `staff@example.com` | `Demo-Pass-2026` |

## Frontend setup (Windows PowerShell)

Open a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Frontend URL: `http://localhost:3000/`

The results of the demo scenarios are in [SCENARIO_CHECKLIST.md](SCENARIO_CHECKLIST.md).

The frontend environment file should contain:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

## Reviewer issue implementation notes

1. The sign-in page is wrapped in `Suspense`, and the root layout uses an explicit `ReactNode` type instead of an unavailable `LayoutProps` type.
2. Password-reset email links open `/reset-password/<uid>/<token>/`; the page reads both values from the path and submits the new password to the confirmation endpoint.
3. Logout revokes the DRF token on the server. If the server cannot confirm logout, the frontend retains the local token and displays an error so the user can retry.
4. Approval uses a conditional database update from `available` to `reserved`, updates only a still-pending request, and returns HTTP 409 for competing approvals. SQLite's write timeout is increased to reduce transient lock failures.
5. Employees can cancel their own `pending` or `approved` requests. Staff can cancel any request before pickup and must give a reason, which the employee can see. Cancelling a reservation makes the item available again and is recorded in the request history.
6. Equipment retirement is blocked while pending, approved, or checked-out requests exist. The equipment update endpoint cannot change status, so it cannot bypass this rule.
7. The employee catalog includes all non-retired equipment, including unavailable statuses, with category and availability filters. The catalog refreshes after failed request submission.
8. Request notes and return-condition notes are optional.
9. Staff request search includes employee name/email and asset tag.
10. Staff can open request history showing the action, actor, timestamp, and details.

## Tests

Backend tests are included in `backend/accounts/tests.py`, `backend/loans/tests.py` and `backend/inventory/tests.py`.

Run them from the backend directory:

```powershell
python manage.py test
```

Check frontend TypeScript:

```powershell
cd frontend
npx tsc --noEmit
```

Run a production build before submission:

```powershell
npm run build
```

## Security note

Do not commit `.env`, `.env.local`, database files, access tokens, email app passwords, or real demo-account passwords. Use local-only credentials for your own test database.
