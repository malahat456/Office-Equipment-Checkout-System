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
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── package-lock.json
│   ├── Dockerfile
│   └── .env.example
├── docker-compose.yml
└── README.md
```

## Run with Docker

With Docker Desktop installed and running, start everything from the project folder:

```powershell
docker compose up --build -d
docker compose exec backend python manage.py seed_demo
```

Open `http://localhost:3000/` and sign in with one of the [demo accounts](#demo-accounts).

- Show the backend output, including password reset links: `docker compose logs backend`
- Stop: `docker compose down`
- Stop and delete the Docker database: `docker compose down -v`

To run without Docker, follow the two setup sections below instead.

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

The frontend environment file should contain:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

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
