# Campus Facility Booking System — Complete Project Documentation

## Team Members

| Name | Roll Number |
|---|---|
| Abhishek Batra | 1024030463 |
| Shaurya Sangwan | 1024030462 |
| Ankit Rath | 1024030458 |

---

## 1. Project Structure (Directory Tree)

```
dbmsProject/
├── 📄 docker-compose.yml            # Orchestrates DB + Backend + Frontend
├── 📄 README.md                      # Full project specification
│
├── 📁 database/
│   └── 📄 init.sql                   # DDL: tables, triggers, stored procedures
│
├── 📁 backend/
│   ├── 📄 Dockerfile                 # Node.js 20 Alpine image
│   ├── 📄 .dockerignore              # Excludes node_modules, .env
│   ├── 📄 .env                       # Environment variables (DB creds, JWT secret)
│   ├── 📄 package.json               # Dependencies: express, pg, bcryptjs, jwt
│   ├── 📄 package-lock.json
│   ├── 📄 db.js                      # PostgreSQL Pool connection wrapper
│   ├── 📄 authMiddleware.js          # verifyToken + verifyAdmin middleware
│   ├── 📄 index.js                   # Express app — all 15 API routes
│   ├── 📄 seed.js                    # Populates DB with 100 users, 100 rooms, 200 bookings
│   └── 📁 node_modules/
│
└── 📁 frontend/
    ├── 📄 Dockerfile                 # Vite dev server image
    ├── 📄 .dockerignore              # Excludes node_modules
    ├── 📄 index.html                 # HTML entry point
    ├── 📄 package.json               # Dependencies: react 19, vite 8
    ├── 📄 package-lock.json
    ├── 📄 vite.config.js             # Vite config (host: 0.0.0.0 for Docker)
    ├── 📄 eslint.config.js
    ├── 📁 public/
    ├── 📁 node_modules/
    └── 📁 src/
        ├── 📄 main.jsx               # React entry — renders <App />
        ├── 📄 index.css              # Base reset + dark/light mode support
        ├── 📄 App.css                # All application styles (single file)
        ├── 📄 App.jsx                # Root component — auth, tabs, state management
        ├── 📄 LoginPage.jsx          # Email/password login form
        ├── 📄 SearchForm.jsx         # Room search filters (type, capacity, date)
        ├── 📄 AvailabilityGrid.jsx   # Rooms × Slots interactive grid table
        ├── 📄 MyBookings.jsx         # User's booking cards with cancel
        ├── 📄 AdminDashboard.jsx     # Admin: analytics, bookings viewer, room CRUD
        └── 📁 assets/
```

---

## 2. ER Diagram (Entity-Relationship)

```mermaid
erDiagram
    ROLES {
        SERIAL id PK
        VARCHAR role_name UK "CHECK: ADMIN or FACULTY"
    }

    USERS {
        SERIAL id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        INTEGER role_id FK
        TIMESTAMP created_at
    }

    ROOM_TYPES {
        SERIAL id PK
        VARCHAR type_name UK
    }

    ROOMS {
        SERIAL id PK
        VARCHAR name UK
        INTEGER room_type_id FK
        INTEGER capacity "CHECK: > 0"
        BOOLEAN is_active "Default: TRUE"
    }

    TIME_SLOTS {
        SERIAL id PK
        TIME start_time
        TIME end_time
    }

    BOOKINGS {
        SERIAL id PK
        INTEGER user_id FK
        INTEGER room_id FK
        DATE booking_date
        VARCHAR status "CHECK: CONFIRMED or CANCELLED"
        TIMESTAMP created_at
    }

    BOOKING_SLOTS {
        INTEGER booking_id PK_FK
        INTEGER slot_id PK_FK
    }

    ROLES ||--o{ USERS : "has many"
    ROOM_TYPES ||--o{ ROOMS : "categorizes"
    USERS ||--o{ BOOKINGS : "creates"
    ROOMS ||--o{ BOOKINGS : "is booked in"
    BOOKINGS ||--|{ BOOKING_SLOTS : "contains"
    TIME_SLOTS ||--o{ BOOKING_SLOTS : "is used in"
```

---

## 3. Database Schema Detail Diagram

```mermaid
graph TB
    subgraph "Reference Tables"
        R["🏷️ roles<br/>───────────<br/>id SERIAL PK<br/>role_name VARCHAR(50) UK<br/>───────────<br/>Values: ADMIN, FACULTY"]
        RT["🏷️ room_types<br/>───────────<br/>id SERIAL PK<br/>type_name VARCHAR(50) UK<br/>───────────<br/>Values: Lecture Hall,<br/>Lab, Classroom,<br/>Meeting Room"]
        TS["🕐 time_slots<br/>───────────<br/>id SERIAL PK<br/>start_time TIME<br/>end_time TIME<br/>───────────<br/>12 slots: 08:00–18:00<br/>(50 min each)"]
    end

    subgraph "Core Tables"
        U["👤 users<br/>───────────<br/>id SERIAL PK<br/>name VARCHAR(100)<br/>email VARCHAR(100) UK<br/>password_hash VARCHAR(255)<br/>role_id → roles(id)<br/>created_at TIMESTAMP"]
        RM["🏢 rooms<br/>───────────<br/>id SERIAL PK<br/>name VARCHAR(50) UK<br/>room_type_id → room_types(id)<br/>capacity INTEGER<br/>is_active BOOLEAN"]
    end

    subgraph "Transaction Tables"
        B["📋 bookings<br/>───────────<br/>id SERIAL PK<br/>user_id → users(id)<br/>room_id → rooms(id)<br/>booking_date DATE<br/>status: CONFIRMED/CANCELLED<br/>created_at TIMESTAMP"]
        BS["🔗 booking_slots<br/>───────────<br/>booking_id → bookings(id) PK<br/>slot_id → time_slots(id) PK<br/>───────────<br/>Junction Table"]
    end

    R --> U
    RT --> RM
    U --> B
    RM --> B
    B --> BS
    TS --> BS

    subgraph "Database Objects"
        TR["⚡ TRIGGER<br/>trg_prevent_double_booking<br/>───────────<br/>BEFORE INSERT ON booking_slots<br/>Checks for conflicting<br/>CONFIRMED bookings on<br/>same room + date + slot"]
        SP1["⚙️ PROCEDURE<br/>sp_create_booking<br/>───────────<br/>Params: user_id, room_id,<br/>booking_date, slot_ids[]<br/>───────────<br/>Atomic: INSERT booking +<br/>INSERT all slots in loop"]
        SP2["⚙️ PROCEDURE<br/>sp_cancel_booking<br/>───────────<br/>Params: booking_id, user_id<br/>───────────<br/>UPDATE status → CANCELLED<br/>Only if owner + CONFIRMED"]
    end

    BS -.-> TR
    SP1 -.-> B
    SP1 -.-> BS
    SP2 -.-> B
```

---

## 4. System Architecture Diagram

```mermaid
graph TB
    subgraph "Client (Browser)"
        BROWSER["🌐 Browser<br/>localhost:5173"]
    end

    subgraph "Docker Network"
        subgraph "Frontend Container"
            VITE["📦 campus_frontend<br/>━━━━━━━━━━━━━━━<br/>Node 20 Alpine<br/>Vite 8 Dev Server<br/>React 19 SPA<br/>━━━━━━━━━━━━━━━<br/>Port: 5173"]
        end

        subgraph "Backend Container"
            EXPRESS["📦 campus_backend<br/>━━━━━━━━━━━━━━━<br/>Node 20 Alpine<br/>Express 5 API<br/>JWT Auth<br/>━━━━━━━━━━━━━━━<br/>Port: 3000"]
        end

        subgraph "Database Container"
            PG["📦 campus_db<br/>━━━━━━━━━━━━━━━<br/>PostgreSQL 16 Alpine<br/>campus_booking DB<br/>Triggers + Procedures<br/>━━━━━━━━━━━━━━━<br/>Port: 5432 (internal)<br/>Port: 5433 (host)"]
        end
    end

    BROWSER -->|"HTTP GET/POST<br/>localhost:5173"| VITE
    BROWSER -->|"REST API calls<br/>localhost:3000"| EXPRESS
    EXPRESS -->|"pg Pool<br/>TCP :5432"| PG
    VITE -.->|"Serves React SPA<br/>to browser"| BROWSER

    style VITE fill:#61dafb,color:#000
    style EXPRESS fill:#68a063,color:#fff
    style PG fill:#336791,color:#fff
```

---

## 5. Backend API Route Map

```mermaid
graph LR
    subgraph "🔓 Public Routes (No Auth)"
        A1["POST /auth/login"]
        A2["GET /room_types"]
        A3["GET /users"]
        A4["GET /rooms/availability"]
        A5["GET /rooms"]
        A6["GET /rooms/:id/schedule"]
    end

    subgraph "🔐 Auth Required (verifyToken)"
        B1["POST /bookings"]
        B2["GET /my-bookings"]
        B3["PATCH /bookings/:id/cancel"]
    end

    subgraph "👑 Admin Only (verifyAdmin)"
        C1["GET /bookings/date/:date"]
        C2["GET /bookings"]
        C3["GET /admin/stats/rooms"]
        C4["GET /admin/stats/slots"]
        C5["GET /admin/stats/days"]
        C6["POST /rooms"]
        C7["DELETE /rooms/:id"]
    end
```

---


## 6. API Endpoint Summary Table

| # | Method | Path | Auth | DB Operation | Response |
|---|--------|------|------|-------------|----------|
| 1 | `POST` | `/auth/login` | None | `SELECT` user + bcrypt compare | `{token, user}` |
| 2 | `GET` | `/room_types` | None | `SELECT` all room types | `[{id, type_name}]` |
| 3 | `GET` | `/users` | None | `SELECT` users + roles | `[{id, name, role_name}]` |
| 4 | `GET` | `/rooms/availability` | None | 2 CTEs + `LEFT JOIN` | `[{room, slot, status}]` |
| 5 | `GET` | `/rooms` | None | `SELECT` active rooms | `[{id, name, type, capacity}]` |
| 6 | `GET` | `/rooms/:id/schedule` | None | `LEFT JOIN` slots | `[{slot, status}]` |
| 7 | `POST` | `/bookings` | Token | `CALL sp_create_booking()` | `{message}` |
| 8 | `GET` | `/my-bookings` | Token | `SELECT` + `json_agg()` | `[{booking + slots}]` |
| 9 | `PATCH` | `/bookings/:id/cancel` | Token | `CALL sp_cancel_booking()` | `{message}` |
| 10 | `GET` | `/bookings/date/:date` | Admin | `SELECT` + `json_agg()` | `[{booking + slots}]` |
| 11 | `GET` | `/bookings` | Admin | Dynamic `WHERE` filter | `[{booking + slots}]` |
| 12 | `GET` | `/admin/stats/rooms` | Admin | `GROUP BY` + `COUNT` | `[{name, total}]` |
| 13 | `GET` | `/admin/stats/slots` | Admin | `GROUP BY` + `COUNT` | `[{slot, usage}]` |
| 14 | `GET` | `/admin/stats/days` | Admin | `GROUP BY` + `COUNT` | `[{date, total}]` |
| 15 | `POST` | `/rooms` | Admin | `INSERT` room | `{room}` |
| 16 | `DELETE` | `/rooms/:id` | Admin | `UPDATE is_active=FALSE` | `{message}` |
