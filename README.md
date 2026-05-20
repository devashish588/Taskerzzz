# ⚡ Taskerzz — Enterprise Task Management Platform

A full-stack, production-ready task management platform built with a **3-tier role hierarchy** (Super Admin → Admin → Tasker). Features real-time analytics, role-scoped data isolation, and a modern glassmorphism UI.

![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-18+-61DAFB?style=flat-square&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma&logoColor=white)
![Railway](https://img.shields.io/badge/Deployed_on-Railway-0B0D0E?style=flat-square&logo=railway&logoColor=white)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                   SUPER ADMIN                       │
│          (1 per system — seeded in DB)               │
│     Sees ALL data · Creates/Manages Admins          │
├──────────────────────┬──────────────────────────────┤
│      ADMIN #1        │        ADMIN #2              │
│   (max 5 taskers)    │     (max 5 taskers)          │
│  Sees only their     │   Sees only their            │
│  team's data         │   team's data                │
├───┬───┬───┬───┬──────┼───┬───┬───┬───┬──────────────┤
│ T1│ T2│ T3│ T4│ T5   │ T1│ T2│ T3│ T4│ T5           │
│   Taskers see only   │   Taskers see only           │
│   their own tasks    │   their own tasks            │
└───┴───┴───┴───┴──────┴───┴───┴───┴───┴──────────────┘
```

## ✨ Key Features

### Role-Based Access Control
- **Super Admin** — Global dashboard, create/deactivate admins, view all analytics across every admin and tasker
- **Admin** — Manage up to 5 taskers, create projects/tasks, review submissions, scoped analytics
- **Tasker** — View assigned tasks, update status, submit for review, add comments

### Task Workflow
```
ASSIGNED → IN_PROGRESS → IN_REVIEW → COMPLETED ✅
                              ↓
                          FLAGGED 🚩 → (revision) → IN_REVIEW
```
- Quality scores and time scores on review
- Status history audit trail
- Overdue task tracking
- Comment threads on tasks

### Analytics & Dashboards
- Completion trends (30-day line charts)
- Status distribution (pie charts)
- Per-project progress bars
- Per-tasker performance comparison
- Review metrics (approval rate, most flagged)
- Productivity tracking

### Security
- JWT access + refresh token rotation
- HTTP-only cookie authentication
- bcrypt password hashing (12 rounds)
- Role-based middleware guards (`superAdminOnly`, `adminOrAbove`, `scopeGuard`)
- Email normalization on all auth flows
- No self-registration — invite-only system

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, TailwindCSS, Zustand, React Hook Form, Recharts |
| **Backend** | Node.js, Express.js, Prisma ORM |
| **Database** | PostgreSQL (Railway) |
| **Auth** | JWT (access + refresh), bcryptjs, HTTP-only cookies |
| **Deployment** | Railway (auto-deploy from GitHub) |

---

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 20.x
- PostgreSQL database
- npm

### 1. Clone & Install

```bash
git clone https://github.com/devashish588/Taskerzzz.git
cd Taskerzzz
npm run install:all
```

### 2. Environment Variables

Create `backend/.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/taskerzz"
JWT_SECRET="your-secret-key-min-32-chars"
JWT_REFRESH_SECRET="another-secret-key-min-32-chars"
FRONTEND_URL="http://localhost:5173"
PORT=5000
NODE_ENV=development
```

### 3. Setup Database & Seed

```bash
cd backend
npx prisma generate
npx prisma db push
node prisma/seed.js
```

### 4. Run Development Server

```bash
# From root directory
npm run dev
```

This starts both backend (`:5000`) and frontend (`:5173`) concurrently.

---

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Super Admin** | `superadmin@taskflow.com` | `SuperAdmin@123` |
| **Admin 1** | `admin@taskerzz.com` | `admin123` |
| **Admin 2** | `priya.admin@taskerzz.com` | `admin123` |
| **Tasker** | `alice@taskerzz.com` | `tasker123` |

> All 10 taskers use password `tasker123`. Emails: alice, bob, charlie, diana, ethan, fiona, george, hannah, ivan, julia `@taskerzz.com`

---

## 📁 Project Structure

```
Taskerzz/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema with Role enum
│   │   └── seed.js                # Seeds 13 users, 5 projects, 32+ tasks
│   └── src/
│       ├── app.js                 # Express server + CORS + routes
│       ├── controllers/
│       │   ├── authController.js       # Login, logout, refresh, invite
│       │   ├── superAdminController.js # CRUD admins, global analytics
│       │   ├── adminController.js      # Invite taskers, scoped analytics
│       │   ├── taskController.js       # Role-scoped CRUD
│       │   ├── projectController.js    # Role-scoped projects
│       │   ├── analyticsController.js  # Role-scoped analytics
│       │   ├── userController.js       # User management
│       │   └── commentController.js    # Task comments
│       ├── middleware/
│       │   └── auth.js            # authenticate, superAdminOnly, adminOrAbove, scopeGuard
│       ├── routes/
│       │   ├── superAdminRoutes.js     # /api/super-admin/*
│       │   ├── adminRoutes.js          # /api/admin/*
│       │   ├── authRoutes.js           # /api/auth/*
│       │   ├── taskRoutes.js           # /api/tasks/*
│       │   ├── projectRoutes.js        # /api/projects/*
│       │   ├── analyticsRoutes.js      # /api/analytics/*
│       │   └── userRoutes.js           # /api/users/*
│       └── utils/
│           ├── prisma.js          # Prisma client instance
│           ├── jwt.js             # Token generation/verification
│           └── email.js           # Email utilities
├── frontend/
│   └── src/
│       ├── App.jsx                # 3-role routing
│       ├── api/
│       │   ├── axios.js           # Axios instance with interceptors
│       │   └── modules.js         # API modules (superAdminApi, adminApi, etc.)
│       ├── components/
│       │   ├── Layout.jsx         # App shell (sidebar + header + content)
│       │   ├── Sidebar.jsx        # Role-based navigation
│       │   ├── ProtectedRoute.jsx # Route guards
│       │   └── Header.jsx         # Top bar
│       ├── pages/
│       │   ├── superadmin/        # Super Admin pages
│       │   │   ├── Dashboard.jsx       # Global KPIs + admin comparison chart
│       │   │   ├── AdminList.jsx       # All admins table
│       │   │   ├── CreateAdmin.jsx     # Create admin form
│       │   │   └── AdminDetail.jsx     # Admin detail + tasker table
│       │   ├── admin/             # Admin pages
│       │   │   ├── Dashboard.jsx       # Scoped analytics dashboard
│       │   │   ├── Tasks.jsx           # Task management
│       │   │   ├── Projects.jsx        # Project management
│       │   │   ├── Team.jsx            # Tasker management + invite
│       │   │   └── Analytics.jsx       # Detailed analytics
│       │   └── tasker/            # Tasker pages
│       │       ├── Dashboard.jsx       # Personal stats
│       │       └── MyTasks.jsx         # Assigned tasks
│       └── store/
│           ├── authStore.js       # Zustand auth state
│           └── themeStore.js      # Dark/light theme
└── package.json                   # Root scripts (dev, build, start)
```

---

## 🔌 API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/login` | Login (all roles) |
| POST | `/logout` | Logout + clear tokens |
| POST | `/refresh` | Rotate refresh token |
| POST | `/forgot-password` | Send reset email |
| POST | `/reset-password` | Reset with token |
| POST | `/accept-invite` | Accept tasker invite |
| GET | `/me` | Get current user |

### Super Admin (`/api/super-admin`) — 🔒 Super Admin only
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/admins` | Create admin account |
| GET | `/admins` | List all admins + stats |
| GET | `/admins/:id` | Admin detail + taskers |
| DELETE | `/admins/:id` | Deactivate admin |
| GET | `/analytics` | Global analytics |

### Admin (`/api/admin`) — 🔒 Admin or above
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/invite-tasker` | Invite tasker (max 5) |
| GET | `/taskers` | List managed taskers |
| GET | `/taskers/:id` | Tasker detail + stats |
| DELETE | `/taskers/:id` | Deactivate tasker |
| GET | `/analytics` | Scoped analytics |
| GET | `/analytics/tasker/:id` | Tasker timeline |

### Tasks, Projects, Analytics, Users
All endpoints are **role-scoped** automatically:
- **Super Admin** → sees everything
- **Admin** → sees only their managed taskers' data
- **Tasker** → sees only their own data

---

## 🚢 Railway Deployment

### Environment Variables (set in Railway)

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | `postgresql://...?sslmode=require` |
| `JWT_SECRET` | Random 32+ char string |
| `JWT_REFRESH_SECRET` | Random 32+ char string |
| `FRONTEND_URL` | Your Railway app URL |
| `NODE_ENV` | `production` |
| `PORT` | `5000` |

### Build & Start Commands
- **Build**: `cd backend && npm install --include=dev && npx prisma generate && cd ../frontend && npm install --include=dev && npm run build`
- **Start**: `cd backend && npx prisma generate && npx prisma db push && (node prisma/seed.js || true) && node src/app.js`

---

## 📊 Seed Data Overview

The seed script creates a complete demo environment:

- **13 users**: 1 Super Admin, 2 Admins, 10 Taskers
- **5 projects**: Split across both admin teams
- **32+ tasks**: All 6 statuses represented with realistic dates
- **Status history**: Full audit trail for every task
- **Comments**: Threaded discussions on tasks
- **Scores**: Quality and time scores on completed tasks

---

## 📝 License

MIT

---

Built with ❤️ by [Devashish](https://github.com/devashish588)
