# 💸 ExpenseSplit

A full-stack Splitwise-like expense splitting web application built with **HTML/CSS/JS**, **Python Flask**, and **MongoDB**.

---

## 📁 Project Structure

```
Split Expense/
├── backend/
│   ├── app.py              # Flask entry point
│   ├── db.py               # MongoDB connection
│   ├── routes/
│   │   ├── groups.py       # Group CRUD endpoints
│   │   ├── expenses.py     # Expense CRUD endpoints
│   │   └── balances.py     # Balance calculation endpoint
│   ├── requirements.txt
│   └── .env                # MongoDB config (edit this)
├── frontend/
│   ├── index.html          # Home page (groups list)
│   ├── group.html          # Group detail page
│   ├── style.css           # Full dark-theme design system
│   ├── script.js           # Home page logic
│   └── group.js            # Group page logic
└── README.md
```

---

## ⚙️ Prerequisites

- Python 3.9+
- MongoDB running locally (default: `mongodb://localhost:27017`)
- A modern browser (Chrome, Firefox, Edge)

---

## 🚀 Setup Instructions

### 1. Start MongoDB

Make sure MongoDB is running locally. On Windows:

```powershell
# If installed as a service:
net start MongoDB

# Or start manually:
"C:\Program Files\MongoDB\Server\<version>\bin\mongod.exe"
```

---

### 2. Set Up the Backend

Open a terminal in the `backend/` directory:

```powershell
cd "c:\Users\vrraj\Split Expense\backend"

# Create a virtual environment
python -m venv venv
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# (Optional) Edit .env to change MongoDB URI or DB name
# MONGO_URI=mongodb://localhost:27017
# DB_NAME=expense_split

# Start the Flask server
python app.py
```

The API will be available at **http://127.0.0.1:5000**

---

### 3. Open the Frontend

No build step needed — just open the HTML file directly:

```powershell
# Option 1: Open in default browser
start "c:\Users\vrraj\Split Expense\frontend\index.html"

# Option 2: Use VS Code Live Server extension for auto-reload
```

Or navigate to the `frontend/` folder and double-click `index.html`.

---

## 🌐 API Reference

### Groups

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/groups` | List all groups |
| POST | `/groups` | Create a new group |
| GET | `/groups/<id>` | Get single group |
| DELETE | `/groups/<id>` | Delete a group |

**POST /groups body:**
```json
{
  "name": "Weekend Trip",
  "members": ["Alice", "Bob", "Charlie"]
}
```

### Expenses

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/expenses/<group_id>` | Get all expenses in a group |
| POST | `/expenses` | Add a new expense |
| PUT | `/expenses/<id>` | Mark expense as settled |
| DELETE | `/expenses/<id>` | Delete an expense |

**POST /expenses body:**
```json
{
  "title": "Hotel",
  "amount": 300.00,
  "paid_by": "Alice",
  "group_id": "<group_id>"
}
```

### Balances

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/balances/<group_id>` | Get who owes whom |

**Response:**
```json
[
  { "from": "Bob", "to": "Alice", "amount": 50.00 },
  { "from": "Charlie", "to": "Alice", "amount": 50.00 }
]
```

---

## 💡 Features

- **Groups** — Create groups with any number of members
- **Expenses** — Add expenses; amount splits equally among all members
- **Balances** — Simplified debt settlement (minimizes number of transactions)
- **Settle Up** — Mark individual expenses as settled (turns green)
- **Delete** — Remove groups or expenses
- **Toast Notifications** — Success/error feedback for every action
- **Loading States** — Skeleton screens while data loads
- **Dark Theme** — Modern glassmorphism design with smooth animations
- **Responsive** — Works on mobile and desktop

---

## 🎨 Design Highlights

- Dark theme with purple accent (`#6c63ff`)
- Inter font (Google Fonts)
- Glassmorphism cards with hover animations
- Color-coded balances: 🔴 red = owes, 🟢 green = gets paid
- Toast notifications with slide-in animation
- Emoji auto-assigned per expense category

---

## 🛠️ Troubleshooting

**"Could not load groups"** — Make sure Flask is running on port 5000 and MongoDB is connected.

**CORS errors** — Flask has CORS enabled globally. Check that you're accessing the frontend from `file://` or a local server.

**MongoDB connection failed** — Verify `MONGO_URI` in `backend/.env` and that `mongod` is running.
