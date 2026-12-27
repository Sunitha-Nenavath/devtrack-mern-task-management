# DevTrack – Developer Task Management System

**DevTrack** is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application built for the **Frigga Cloud Labs Software Developer Intern** technical assessment. It helps individual developers and small engineering teams create, organize, prioritize, search, filter, and track development tasks with live database statistics.

### Live Demo
- **Frontend (Vercel):** https://devtrack-mern-task.vercel.app
- **Backend API (Render):** https://devtrack-mern-task-management-1.onrender.com
- **Health Check:** https://devtrack-mern-task-management-1.onrender.com/api/health

*(Note: Render's free tier sleeps after inactivity, so the first request may take ~30–50 seconds to wake up.)*

---

## 1. Problem Statement

Developers often juggle bugs, feature tickets, code reviews, and documentation tasks across scattered notes or heavy enterprise tools. DevTrack provides a clean, fast, focused task workspace where developers can capture actionable tasks, assign priorities and due dates, monitor live workflow metrics, and keep blockers visible without unnecessary complexity.

---

## 2. Features

- **Dynamic Dashboard** — Live statistics for Total, Pending, In Progress, Completed, and High-Priority tasks plus an overall completion progress bar, all backed by MongoDB queries.
- **Full Task CRUD** — Create, view list, inspect individual task details (including timestamps and ID), edit existing tasks, and delete tasks with a confirmation dialog.
- **Combined Search & Filtering** — Search by title (with debouncing and safe regex escaping on the backend) and filter by status and priority individually or together.
- **Dual-Layer Validation** — Friendly inline frontend validation plus independent backend validation covering trimmed required titles, max lengths, valid priority/status enums, and real calendar due dates (rejects rollover dates like `2026-02-30`).
- **Responsive Developer UI** — Dark slate sidebar, sticky top navbar with live API status indicator, task cards with semantic status/priority badges, overdue warnings, loading spinners, error banners with retry, empty states, success toast feedback, and keyboard-accessible (`Escape`) modals.

---

## 3. Technologies Used

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 6, Axios, custom CSS + inline SVG icons |
| **Backend** | Node.js (ES Modules, built-in `--watch` & `node:test`), Express 4, CORS, dotenv |
| **Database** | MongoDB Atlas with Mongoose 9 (`9.13.6`, 0 vulnerabilities) |
| **Version Control** | Git & GitHub |

---

## 4. Architecture

```text
React + Vite (client/, port 5173)
   │  Axios HTTP client (src/services/taskApi.js)
   ▼
Express REST API (server/, port 5000)
   ├── server.js          (entry point, DB connect, graceful shutdown)
   ├── app.js             (Express middleware, CORS, /api/health, routes)
   ├── routes/            (URL mapping; /stats registered before /:id)
   ├── controllers/       (input validation, business logic, responses)
   ├── middleware/        (AppError, 404 handler, safe error responses)
   ├── models/            (Mongoose Task schema + indexes)
   └── config/            (MongoDB Atlas connection helper)
   │
   ▼
MongoDB Atlas (cloud database storing Task documents)
```

**Consistent API response format:**
- Success: `{ "success": true, "data": ..., "message": "..." }`
- Error: `{ "success": false, "message": "...", "errors": [...] }` *(internal stack traces and secrets are never returned)*

---

## 5. Folder Structure

```text
devtrack-mern-task-management/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── DeleteConfirmation.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ErrorMessage.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── SummaryCard.jsx
│   │   │   ├── TaskCard.jsx
│   │   │   ├── TaskForm.jsx
│   │   │   └── TaskList.jsx
│   │   ├── services/
│   │   │   └── taskApi.js
│   │   ├── styles/
│   │   │   └── global.css
│   │   ├── utils/
│   │   │   └── taskUtils.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── taskController.js
│   ├── middleware/
│   │   └── errorMiddleware.js
│   ├── models/
│   │   └── Task.js
│   ├── routes/
│   │   └── taskRoutes.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── docs/
│   └── screenshots/
├── .gitignore
└── README.md
```

---

## 6. Installation

### Prerequisites
- Node.js (v18+ recommended; built using Node `v25.2.1`)
- npm (on Windows PowerShell with restricted script policy, use `npm.cmd`)
- A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster

### Install dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

*(On Windows PowerShell, substitute `npm.cmd` if `npm.ps1` is blocked by execution policy.)*

---

## 7. Environment Configuration

Copy the template files and fill in your real values locally. **Never commit `.env` files to Git.**

### Backend (`server/.env`)
```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/devtrack?retryWrites=true&w=majority
```

### Frontend (`client/.env` — optional)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 8. Running Frontend and Backend

Open two terminals from the repository root:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

To build the frontend for production:
```bash
cd client
npm run build
```

---

## 9. API Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success |
|---|---|---|---|
| `GET` | `/health` | Check API & MongoDB status | `200 OK` |
| `GET` | `/tasks/stats` | Get dashboard task counts | `200 OK` |
| `GET` | `/tasks` | List tasks (`?search=&status=&priority=`) | `200 OK` |
| `GET` | `/tasks/:id` | Get a single task by ObjectId | `200 OK` |
| `POST` | `/tasks` | Create a new task | `201 Created` |
| `PUT` | `/tasks/:id` | Update an existing task | `200 OK` |
| `DELETE` | `/tasks/:id` | Delete a task by ObjectId | `200 OK` |

### Sample Request — `POST /api/tasks`
```json
{
  "title": "Implement rate limiting",
  "description": "Add basic request throttling on public API routes.",
  "priority": "High",
  "status": "In Progress",
  "dueDate": "2026-12-31"
}
```

### Sample Response — `GET /api/tasks/stats`
```json
{
  "success": true,
  "data": {
    "total": 12,
    "pending": 4,
    "inProgress": 5,
    "completed": 3,
    "highPriority": 4
  }
}
```

### Error Status Codes
- `400 Bad Request` — Missing/empty title, invalid enum, invalid due date, invalid ObjectId, malformed JSON, or invalid query filter.
- `404 Not Found` — Task ID does not exist or unknown route.
- `500 Internal Server Error` — Unexpected server/database failure (generic message only).

---

## 10. Testing

### Automated Backend Tests
Run the built-in Node test suite (`node:test`):
```bash
cd server
npm test
```

**Verified live test run (with MongoDB Atlas):**
- `10` passed, `0` failed, `0` skipped (`npm --prefix server test`, duration `4.85s`) — covering health check, 404, empty title, rollover due date (`2026-02-30`), invalid enums, invalid ObjectId, invalid filter query, malformed JSON, `connectDB` guard, and full live MongoDB CRUD/search/filter/stats workflow.
- Mongoose 9 `Task` schema validation checks passed (required trimmed title, enum checks, 120-char max length).
- Frontend production build (`npm run build`) passed (`100` modules transformed).
- Both `server/` and `client/` reported `0` vulnerabilities via `npm audit`.

### Verification Checklist (15 Required Workflows)
1. Create a valid task (`POST /api/tasks` → `201`)
2. Create a task with an empty/whitespace title (`400`)
3. Retrieve all tasks (`GET /api/tasks` → `200`)
4. Retrieve one existing task (`GET /api/tasks/:id` → `200`)
5. Retrieve a nonexistent valid ObjectId (`GET /api/tasks/:id` → `404`)
6. Update a task (`PUT /api/tasks/:id` → `200`)
7. Delete a task (`DELETE /api/tasks/:id` → `200`)
8. Submit an invalid MongoDB ID (`400`)
9. Filter tasks by status (`?status=Pending`)
10. Filter tasks by priority (`?priority=High`)
11. Search tasks by title (`?search=...`)
12. Check dashboard statistics (`GET /api/tasks/stats`)
13. Test invalid due dates (e.g., `2026-02-30` → `400`)
14. Test database connection failure (`connectDB("")` / placeholder URI)
15. Test frontend error banner when backend is unavailable

*(Update each row with your executed Postman/Thunder Client/`npm test` results and screenshots before final submission.)*

---

## 11. Screenshots / Demonstration

### Dashboard Overview
![DevTrack Dashboard](docs/screenshots/dashboard.png)

### Dashboard View
![DevTrack Dashboard View](docs/screenshots/dashboard1.png)

### All Tasks
![All Tasks View](docs/screenshots/alltask.png)

### Create Task & Validation
![Create Task Modal and Validation](docs/screenshots/create-task.png)

### Search & Filter
![Combined Search and Filtering](docs/screenshots/search-filter.png)

### Automated API & MongoDB Atlas Tests (`10/10` Passed)
![Backend API Tests](docs/screenshots/api-tests.png)

---

## 12. Code0 AI Development Experience

Below are genuine, verified sessions where **Code0** analyzed the DevTrack repository, along with my independent code checks and screenshot evidence:

| # | Activity | Prompt Used | Code0 Response / Summary | What I Independently Checked | Outcome | Evidence |
|---|---|---|---|---|---|---|
| 1 | Architecture mapping | `Explain my DevTrack project architecture. Identify the frontend, backend, database, entry points, major folders and how they communicate. Cite the relevant file paths.` | Mapped the MERN layout (`client/`, `server/`, MongoDB Atlas), entry points (`client/src/main.jsx`, `server/server.js`), request flow, `/stats` route order, and centralized error middleware | Verified every cited path against the repository; caught that `const app = createApp()` runs on line 9 of `server/server.js` **before** `await connectDB()` inside `startServer()` (line 13) | Accurate architecture reference verified against source | [Part 1](docs/screenshots/code0-architecture-1.png), [Part 2](docs/screenshots/code0-architecture-2.png) |
| 2 | End-to-end data flow audit | `Analyze the complete data flow of my DevTrack MERN application... Do not modify any files. Base your analysis only on the actual repository code.` | Traced React → Axios → Express → Mongoose → Atlas → state refresh; flagged unused `fetchTaskById()`, silent `loadStats()` catch block, missing `AbortController`, and 3-layer validation | Checked `client/src/App.jsx` (lines 80–130) and `client/src/services/taskApi.js` (lines 64–71) to confirm each finding; noted that 3-layer validation (`taskUtils.js`, `taskController.js`, `Task.js`) is intentional defense-in-depth | Confirmed accurate findings and logged future improvements (`AbortController`, stats error feedback) | [Part 1](docs/screenshots/code0-data-flow-1.png), [Part 2](docs/screenshots/code0-data-flow-2.png) |

### Code0 Evidence Screenshots

#### Activity 1: Architecture Mapping
![Code0 Architecture Part 1](docs/screenshots/code0-architecture-1.png)
![Code0 Architecture Part 2](docs/screenshots/code0-architecture-2.png)

#### Activity 2: Complete Data Flow Analysis
![Code0 Data Flow Part 1](docs/screenshots/code0-data-flow-1.png)
![Code0 Data Flow Part 2](docs/screenshots/code0-data-flow-2.png)

---

## 13. Security Practices

- No credentials, passwords, or `.env` files committed to Git (`.gitignore` excludes `.env` and `.env.*` while tracking `.env.example`).
- User search input is regex-escaped before building MongoDB `$regex` queries.
- Strict canonical ObjectId checking prevents invalid ID casting bugs.
- Explicit CORS origin restriction and `100kb` JSON body limit.
- Generic `500` responses never leak internal stack traces or database URIs.

---

## 14. Known Limitations & Future Improvements

- Single-workspace app without user authentication or team roles (could be extended with JWT auth and task assignment).
- Pagination is not yet added for very large task collections.
- Subtasks, tags, comments, and drag-and-drop Kanban columns are future enhancement candidates.
