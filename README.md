# Campus Facility Booking System — Complete Project Documentation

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

## 6. Auth Middleware Flow

```mermaid
flowchart TD
    REQ["Incoming Request"] --> CHECK_HEADER{"Authorization<br/>header exists?"}
    CHECK_HEADER -->|No| R401["❌ 401 Unauthorized<br/>'No token provided'"]
    CHECK_HEADER -->|Yes| EXTRACT["Extract token<br/>from 'Bearer xxx'"]
    EXTRACT --> VERIFY{"jwt.verify()<br/>with JWT_SECRET"}
    VERIFY -->|Invalid/Expired| R403["❌ 403 Forbidden<br/>'Invalid or expired token'"]
    VERIFY -->|Valid| DECODE["Decode payload<br/>{id, role_id, role}<br/>→ req.user"]
    DECODE --> IS_ADMIN{"Route requires<br/>Admin?"}
    IS_ADMIN -->|No| NEXT1["✅ next() → Route Handler"]
    IS_ADMIN -->|Yes| CHECK_ROLE{"req.user.role<br/>=== 'ADMIN'?"}
    CHECK_ROLE -->|No| R403_2["❌ 403 Forbidden<br/>'Admin access required'"]
    CHECK_ROLE -->|Yes| NEXT2["✅ next() → Route Handler"]

    style R401 fill:#dc3545,color:#fff
    style R403 fill:#dc3545,color:#fff
    style R403_2 fill:#dc3545,color:#fff
    style NEXT1 fill:#28a745,color:#fff
    style NEXT2 fill:#28a745,color:#fff
```

---

## 7. Frontend Component Hierarchy

```mermaid
graph TD
    MAIN["main.jsx<br/>─────────<br/>ReactDOM.createRoot()<br/>StrictMode"] --> APP

    APP["App.jsx (Root)<br/>━━━━━━━━━━━━━━━━━━━<br/>State: user, token, searchResults,<br/>searchParams, selectedSlots, activeTab<br/>━━━━━━━━━━━━━━━━━━━<br/>Auth gate: if !user → LoginPage<br/>Tab nav: book │ my_bookings │ admin"]

    APP -->|"!user"| LOGIN["LoginPage.jsx<br/>─────────<br/>Email/Password form<br/>POST /auth/login<br/>Inline styles<br/>Stores token in localStorage"]

    APP -->|"activeTab = 'book'"| BOOK_TAB["Book Room Tab"]
    APP -->|"activeTab = 'my_bookings'"| MY["MyBookings.jsx<br/>─────────<br/>GET /my-bookings<br/>Card grid layout<br/>Cancel button → PATCH"]
    APP -->|"activeTab = 'admin'"| ADMIN["AdminDashboard.jsx<br/>─────────<br/>Sub-tabs: stats │ bookings │ rooms"]

    BOOK_TAB --> SF["SearchForm.jsx<br/>─────────<br/>GET /room_types (on mount)<br/>Dropdown + capacity + date<br/>Calls onSearch(formData)"]
    BOOK_TAB --> AG["AvailabilityGrid.jsx<br/>─────────<br/>Rooms × Slots HTML table<br/>Click to select (one room only)<br/>Color: green=selected, red=booked"]
    BOOK_TAB --> SUMMARY["Booking Summary<br/>─────────<br/>Room + Date + Slot count<br/>CONFIRM BOOKING button<br/>POST /bookings"]

    ADMIN --> STATS["Analytics Tab<br/>─────────<br/>Popular rooms<br/>Peak time slots<br/>Bookings per day"]
    ADMIN --> ABOOKINGS["Bookings Tab<br/>─────────<br/>Date picker filter<br/>All bookings table"]
    ADMIN --> ROOMS["Manage Rooms Tab<br/>─────────<br/>Add Room form<br/>Delete Room table<br/>(soft delete)"]

    style APP fill:#61dafb,color:#000
    style LOGIN fill:#667eea,color:#fff
    style ADMIN fill:#ff6b6b,color:#fff
```

---

## 8. Frontend State Flow

```mermaid
stateDiagram-v2
    [*] --> LoggedOut : App mounts

    LoggedOut --> CheckLocalStorage : useEffect
    CheckLocalStorage --> LoggedIn : token + user found
    CheckLocalStorage --> ShowLoginPage : no saved session

    ShowLoginPage --> LoggedIn : onLogin(user, token)

    LoggedIn --> BookRoomTab : default activeTab='book'
    LoggedIn --> MyBookingsTab : click 'My Bookings'
    LoggedIn --> AdminTab : click 'Admin' (ADMIN only)
    LoggedIn --> LoggedOut : handleLogout()

    state BookRoomTab {
        [*] --> SearchForm
        SearchForm --> FetchAvailability : onSearch()
        FetchAvailability --> ShowGrid : setSearchResults
        ShowGrid --> SelectSlots : click cells
        SelectSlots --> ShowSummary : selectedSlots > 0
        ShowSummary --> ConfirmBooking : CONFIRM BOOKING
        ConfirmBooking --> FetchAvailability : re-fetch grid
    }
```

---

## 9. Booking Flow — Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Frontend as React Frontend
    participant API as Express Backend
    participant DB as PostgreSQL

    Note over User,DB: 🔐 Login Flow
    User->>Frontend: Enter email + password
    Frontend->>API: POST /auth/login {email, password}
    API->>DB: SELECT user WHERE email = ?
    DB-->>API: User row (with password_hash)
    API->>API: bcrypt.compare(password, hash)
    API->>API: jwt.sign({id, role_id, role})
    API-->>Frontend: {token, user}
    Frontend->>Frontend: Store in localStorage

    Note over User,DB: 🔍 Search Flow
    User->>Frontend: Select type, capacity, date
    Frontend->>API: GET /rooms/availability?type_id&min_capacity&date
    API->>DB: CTE: RoomSlots CROSS JOIN + BookedSlots LEFT JOIN
    DB-->>API: Flat array [{room, slot, status}]
    API-->>Frontend: Availability grid data
    Frontend->>Frontend: Render Rooms × Slots table

    Note over User,DB: 📅 Booking Flow
    User->>Frontend: Click slots on grid
    Frontend->>Frontend: Update selectedSlots state
    User->>Frontend: Click CONFIRM BOOKING
    Frontend->>API: POST /bookings {room_id, date, slot_ids}<br/>Authorization: Bearer <token>
    API->>API: verifyToken → extract user_id
    API->>DB: CALL sp_create_booking(user_id, room_id, date, slot_ids)
    DB->>DB: INSERT INTO bookings → get booking_id
    DB->>DB: FOREACH slot → INSERT INTO booking_slots
    DB->>DB: ⚡ TRIGGER: check_double_booking()
    alt No Conflict
        DB-->>API: Success
        API-->>Frontend: {message: "Booking successful"}
        Frontend->>Frontend: Alert + re-fetch availability
    else Double Booking Detected
        DB-->>API: RAISE EXCEPTION
        API-->>Frontend: {error: "Double Booking Detected..."}
        Frontend->>Frontend: Alert error
    end
```

---

## 10. Cancellation Flow — Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Frontend as React Frontend
    participant API as Express Backend
    participant DB as PostgreSQL

    User->>Frontend: Go to "My Bookings" tab
    Frontend->>API: GET /my-bookings<br/>Authorization: Bearer <token>
    API->>API: verifyToken → extract user_id
    API->>DB: SELECT bookings with json_agg(slots) WHERE user_id = ?
    DB-->>API: [{booking_id, room_name, date, status, slots}]
    API-->>Frontend: Booking cards data
    Frontend->>Frontend: Render booking cards

    User->>Frontend: Click "Cancel Booking" on a card
    Frontend->>Frontend: window.confirm("Are you sure?")
    User->>Frontend: Confirm YES
    Frontend->>API: PATCH /bookings/:id/cancel<br/>Authorization: Bearer <token>
    API->>API: verifyToken → extract user_id
    API->>DB: CALL sp_cancel_booking(booking_id, user_id)
    DB->>DB: UPDATE status = 'CANCELLED'<br/>WHERE id = ? AND user_id = ? AND status = 'CONFIRMED'
    alt Booking Found & Cancelled
        DB-->>API: Success
        API-->>Frontend: {message: "Booking cancelled"}
        Frontend->>Frontend: Re-fetch bookings list
    else Not Found / Not Owner
        DB-->>API: RAISE EXCEPTION "Cannot cancel"
        API-->>Frontend: {error: "Cannot cancel booking"}
    end
```

---

## 11. Data Flow Diagram (DFD — Level 0)

```mermaid
flowchart LR
    F["👨‍🏫 Faculty"] -->|"Login credentials"| SYS["🖥️ Campus Booking<br/>System"]
    SYS -->|"JWT token<br/>+ user info"| F
    F -->|"Search filters"| SYS
    SYS -->|"Availability grid"| F
    F -->|"Slot selections"| SYS
    SYS -->|"Booking confirmation"| F
    F -->|"Cancel request"| SYS

    A["👨‍💼 Admin"] -->|"Login credentials"| SYS
    SYS -->|"Analytics data"| A
    A -->|"Room CRUD"| SYS
    A -->|"Date filter"| SYS
    SYS -->|"Filtered bookings"| A

    SYS <-->|"SQL queries<br/>Stored procedures<br/>Triggers"| DB[("🗄️ PostgreSQL<br/>campus_booking")]
```

---

## 12. Docker Deployment Diagram

```mermaid
graph TB
    subgraph "Host Machine (Windows)"
        subgraph "Docker Engine"
            subgraph "Network: dbmsproject_default"
                FE["📦 campus_frontend<br/>─────────────<br/>Image: node:20-alpine<br/>Vite 8 Dev Server<br/>Exposed: 5173:5173"]
                BE["📦 campus_backend<br/>─────────────<br/>Image: node:20-alpine<br/>Express 5 API<br/>Exposed: 3000:3000"]
                DB["📦 campus_db<br/>─────────────<br/>Image: postgres:16-alpine<br/>Healthcheck: pg_isready<br/>Exposed: 5433:5432"]
            end

            VOL["💾 Volume: pgdata<br/>/var/lib/postgresql/data"]
            INIT["📄 init.sql<br/>Mounted → /docker-entrypoint-initdb.d/"]
        end
    end

    BE -->|"DB_HOST=db:5432"| DB
    DB --- VOL
    INIT -.->|"Auto-runs on<br/>first start"| DB
    FE -.->|"depends_on: backend"| BE
    BE -.->|"depends_on: db<br/>(service_healthy)"| DB

    style FE fill:#61dafb,color:#000
    style BE fill:#68a063,color:#fff
    style DB fill:#336791,color:#fff
    style VOL fill:#f0ad4e,color:#000
```

---

## 13. API Endpoint Summary Table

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
