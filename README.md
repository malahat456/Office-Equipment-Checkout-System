# Office Equipment Checkout System

## Project Overview

The Office Equipment Checkout System is a web-based application that allows employees to request office equipment and enables staff members to manage equipment inventory, approve requests, track checkouts, and process returns.

## Technologies Used

**Backend**
- Python
- Django
- Django REST Framework
- SQLite

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS
- Motion

## Main Features

### Authentication
- Employee registration and login
- Staff and employee roles
- Token-based authentication
- Logout

### Employee
- Browse available equipment
- Search equipment
- Submit equipment requests
- View personal requests
- Track request status

### Staff
- Manage equipment inventory
- Add and update equipment
- Search and filter equipment
- Mark equipment for maintenance
- Retire equipment
- Approve or reject requests
- Process equipment pickup and returns
- Track equipment checkout activity

## Project Structure

```text
EquipmentCheckout/
│
├── backend/
│   ├── accounts/
│   ├── inventory/
│   ├── loans/
│   ├── config/
│   ├── manage.py
│   └── requirements.txt
│
└── frontend/
    ├── src/
    ├── public/
    ├── package.json
    └── ...
```

## Backend Setup

1. Open the backend directory:

```bash
cd backend
```

2. Create a virtual environment:

```bash
python -m venv venv
```

3. Activate it on Windows:

```bash
venv\Scripts\activate
```

4. Install dependencies:

```bash
pip install -r requirements.txt
```

5. Apply migrations:

```bash
python manage.py migrate
```

6. Start the backend:

```bash
python manage.py runserver
```

Backend URL:

`http://127.0.0.1:8000/`

## Frontend Setup

1. Open a second terminal:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

4. Start the frontend:

```bash
npm run dev
```

Frontend URL:

`http://localhost:3000/`

## Demo Accounts

Add the actual credentials used in your local database before submission.

| Role | Name | Email | Password |
|---|---|---|---|
| Employee 1 | Amna | amna@gmail.com | Amna123. |
| Employee 2 | Ali | ali@gmail.com | Ahmed123.|
| Staff | Malahat | batoolmalahat@gmail.com | Batool123!|

## Sample Equipment

Add sample equipment through the staff account before the demonstration.

Examples:
- Dell Latitude Laptop
- HP ProBook Laptop
- Dell Monitor

## Testing

Refer to the submission scenario checklist.

## Repository

GitHub: [Add your repository URL here]
