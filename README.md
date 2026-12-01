# 🐝 EventHive
 
EventHive is a backend-focused event management and ticket booking REST API. Users can register and log in, **organizers** can create and manage events, and **attendees** can browse events, book tickets, and cancel their bookings.
 
## 🔗 Links
 
| | |
|---|---|
| **Live API** | `https://your-live-url.com` *(replace with your deployed URL)* |
| **Base URL** | `https://your-live-url.com/api/v1` |
| **Interview Video** | [Watch here](https://your-video-link.com) *(replace with your video link)* |
| **GitHub Repository** | `https://github.com/Tamim379ta/eventhive` *(replace with your repo link)* |
 
---
 
## ✨ Features
 
- JWT-based authentication with role-based access control (`attendee`, `organizer`)
- Organizers can create, update, and delete their own events
- Public event listing with case-insensitive search on title and description
- Attendees (and organizers) can book tickets with automatic seat management
- Booking cancellation that returns seats to the event
- Business rules enforced: no self-booking, no booking past events, no overselling, no deleting events with confirmed bookings
- Parameterized SQL queries to prevent SQL injection
## 🛠 Tech Stack
 
- **Runtime:** Node.js
- **Language:** TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL
- **Authentication:** JSON Web Tokens (JWT) + password hashing
---
 
## 📁 Project Structure
 
```
EventHive
├── src
│   ├── config
│   │   ├── db.ts                 # Database connection
│   │   └── env.ts                # Environment variable loader
│   ├── middleware
│   │   └── auth.middleware.ts    # JWT verification & role guards
│   ├── modules
│   │   ├── auth                  # Signup & login
│   │   ├── event                 # Event CRUD & search
│   │   └── booking               # Booking & cancellation
│   ├── types
│   │   └── express.d.ts          # Extends Express Request with req.user
│   ├── utils
│   │   └── AppError.ts           # Custom error class
│   ├── app.ts                    # Express app setup & routes
│   └── server.ts                 # Server entry point
├── .env
├── .gitignore
├── package.json
└── package-lock.json
```
 
---
 
## 🚀 Setup Instructions
 
### Prerequisites
 
- Node.js v18 or higher
- PostgreSQL database (local or hosted)
- npm
### 1. Clone the repository
 
```bash
git clone https://github.com/Tamim379ta/eventhive.git
cd eventhive
```
 
### 2. Install dependencies
 
```bash
npm install
```
 
### 3. Configure environment variables
 
Copy the example file and fill in your values:
 
```bash
cp .env.example .env
```
 
### 4. Run the development server
 
```bash
npm run dev
```
 
The API will be available at `http://localhost:5000`.
 
### 5. Build and run for production
 
```bash
npm run build
npm start
```
 
---
 
## 🔐 Environment Variables
 
Create a `.env` file in the project root. Example (`.env.example`):
 
```env
# Server
PORT=5000
NODE_ENV=development
 
# Database (PostgreSQL connection string)
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
 
# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
```
 
> ⚠️ Never commit your real `.env` file. Only `.env.example` should be in version control.
 
---
 
## 🗄 Data Model
 
**users**
 
| Column | Type | Notes |
|---|---|---|
| id | serial, PK | |
| name | string | |
| email | string | unique |
| password | string | hashed, never returned |
| role | enum | `attendee` (default) or `organizer` |
| created_at / updated_at | timestamp | |
 
**events**
 
| Column | Type | Notes |
|---|---|---|
| id | serial, PK | |
| title, description, category, location | string | |
| date | timestamp | |
| total_seats | integer | |
| available_seats | integer | initialized to `total_seats` |
| price | numeric(10,2) | |
| organizer_id | integer, FK → users | |
| created_at / updated_at | timestamp | |
 
**bookings**
 
| Column | Type | Notes |
|---|---|---|
| id | serial, PK | |
| event_id | integer, FK → events | cascade delete |
| attendee_id | integer, FK → users | |
| tickets_booked | integer | |
| total_price | numeric(10,2) | fixed at booking time |
| status | enum | `confirmed` or `cancelled` |
| created_at / updated_at | timestamp | |
 
---
 
## 📚 API Documentation
 
**Base URL:** `/api/v1`
 
### Conventions
 
**Authentication:** Protected routes require a JWT in the header. Both formats are accepted:
 
```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```
 
**Success response shape:**
 
```json
{ "success": true, "message": "...", "data": {} }
```
 
**Error response shape:**
 
```json
{ "success": false, "message": "Description of what went wrong" }
```
 
### Endpoint Summary
 
| # | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| 1 | POST | `/auth/signup` | Public | Register a new user |
| 2 | POST | `/auth/login` | Public | Log in and receive a JWT |
| 3 | POST | `/events` | Organizer | Create an event |
| 4 | GET | `/events` | Public | List all events (optional `?search=`) |
| 5 | GET | `/events/:id` | Public | Get a single event with organizer details |
| 6 | PATCH | `/events/:id` | Organizer (owner) | Update an event |
| 7 | DELETE | `/events/:id` | Organizer (owner) | Delete an event |
| 8 | POST | `/bookings` | Authenticated | Book tickets for an event |
| 9 | GET | `/bookings` | Authenticated | Get the logged-in user's bookings |
| 10 | PATCH | `/bookings/:id/cancel` | Authenticated (owner) | Cancel a booking |
 
---
 
## 🔹 Authentication Module
 
### 1. User Registration
 
**`POST /api/v1/auth/signup`** — Public
 
`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.
 
**Request Body**
 
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```
 
**Success Response — `201 Created`**
 
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```
 
**Error Cases:** `400` validation failure · `409` email already registered
 
---
 
### 2. User Login
 
**`POST /api/v1/auth/login`** — Public
 
**Request Body**
 
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```
 
**Success Response — `200 OK`**
 
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```
 
**Error Cases:** `400` validation failure · `401` invalid email or password (same message for both cases)
 
---
 
## 🔹 Events Module
 
### 3. Create Event
 
**`POST /api/v1/events`** — Protected (organizer only)
 
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
 
**Request Body**
 
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```
 
**Success Response — `201 Created`**
 
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
 
> `organizer_id` is taken from the decoded JWT (`req.user.id`), never from the request body. `available_seats` is initialized to `total_seats`.
 
**Error Cases:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer
 
---
 
### 4. Get All Events (with optional search)
 
**`GET /api/v1/events`** or **`GET /api/v1/events?search=TypeScript`** — Public
 
| Query Param | Required | Description |
|---|---|---|
| `search` | No | Case-insensitive partial match (`ILIKE`) on `title` or `description` |
 
When `search` is omitted, all events are returned ordered by `created_at` descending (newest first).
 
**Success Response — `200 OK`**
 
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```
 
> An empty result returns `200` with `"data": []`.
 
---
 
### 5. Get Single Event by ID
 
**`GET /api/v1/events/:id`** — Public
 
**Success Response — `200 OK`**
 
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
 
**Error Cases:** `400` invalid id · `404` event not found
 
---
 
### 6. Update Event
 
**`PATCH /api/v1/events/:id`** — Protected (organizer who created the event; any other user gets `403`)
 
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
 
**Updatable fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only the fields present in the body are changed.
 
**Request Body**
 
```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```
 
**Business Rules (Seat Adjustment)**
 
- `sold` = sum of `tickets_booked` for the event's bookings with status `confirmed`.
- When `total_seats` is updated: `available_seats = new_total_seats - sold`.
- If `total_seats` is not in the request, `available_seats` stays unchanged.
- If the result would be negative (new total is lower than tickets already sold), the request is rejected with `400`.
- Example: 50 seats with 10 sold → updating `total_seats` to 60 gives `available_seats = 50`.
- Changing `price` affects only future bookings. Existing bookings keep their original `total_price`.
**Success Response — `200 OK`**
 
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```
 
**Error Cases:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found
 
---
 
### 7. Delete Event
 
**`DELETE /api/v1/events/:id`** — Protected (organizer who created the event)
 
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
 
**Business Rule:** If the event has any bookings with status `confirmed`, deletion is prohibited (`400`) to preserve booking history. Otherwise the event is deleted, and any remaining `cancelled` bookings are removed with it (cascade delete).
 
**Success Response — `200 OK`**
 
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```
 
**Error Cases:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found
 
---
 
## 🔹 Bookings Module
 
### 8. Book Event Tickets
 
**`POST /api/v1/bookings`** — Protected (attendee or organizer)
 
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
 
**Request Body**
 
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```
 
**Business Rules**
 
1. Find the event by `event_id`; if not found → `404`.
2. If the event's `organizer_id` equals `req.user.id` → `403` (organizers cannot book their own events).
3. If the event date has already passed → `400`.
4. If `available_seats < tickets_booked` → `400` (sold out / insufficient seats).
5. `total_price = event.price * tickets_booked`.
6. Decrement `available_seats` on the event and insert the booking with status `confirmed`.
**Success Response — `201 Created`**
 
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```
 
**Error Cases:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found
 
---
 
### 9. Get User Bookings
 
**`GET /api/v1/bookings`** — Protected (any authenticated user)
 
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
 
Returns only the bookings of `req.user.id`, newest first.
 
**Success Response — `200 OK`**
 
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```
 
> An empty list returns `200` with `"data": []`.
 
**Error Cases:** `401` missing/invalid token
 
---
 
### 10. Cancel Booking
 
**`PATCH /api/v1/bookings/:id/cancel`** — Protected (any authenticated user who owns the booking)
 
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
 
**Business Rules**
 
1. Booking not found → `404`. Booking exists but `attendee_id` is not `req.user.id` → `403`.
2. Booking already `cancelled` → `409`.
3. Event date has already passed → `400` (cannot cancel after the event has started).
4. Set status to `cancelled` and add `tickets_booked` back to the event's `available_seats`.
**Success Response — `200 OK`**
 
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```
 
**Error Cases:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled
 
---
 
## 📊 HTTP Status Codes Used
 
| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request (validation or business rule failure) |
| 401 | Unauthorized (missing/invalid token or credentials) |
| 403 | Forbidden (wrong role or not the owner) |
| 404 | Not Found |
| 409 | Conflict (duplicate email, already cancelled) |
 
---
 
## 👤 Author
 
**Tamim Tahsan**
 
- GitHub: [Tamim379ta](https://github.com/Tamim379ta)
- LinkedIn: [tamimtahsan](https://www.linkedin.com/in/tamimtahsan/)
- Portfolio: [tamimtahsan.vercel.app](https://tamimtahsan.vercel.app/)
 
