
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var import_express5 = __toESM(require("express"), 1);

// src/modules/auth/user.route.ts
var import_express = require("express");

// src/modules/auth/user.service.ts
var import_bcryptjs = __toESM(require("bcryptjs"), 1);

// src/config/db.ts
var import_pg = require("pg");

// src/config/env.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL_POOLED,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d"
};
var env_default = config;

// src/config/db.ts
var pool = new import_pg.Pool({
  connectionString: env_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
       CREATE TABLE IF NOT EXISTS users (
       id SERIAL PRIMARY KEY,
       name VARCHAR(255) NOT NULL,
       email VARCHAR(255) UNIQUE NOT NULL,
       password VARCHAR(255) NOT NULL,
       role VARCHAR(20) DEFAULT 'attendee' NOT NULL,
       
       
       created_at TIMESTAMP DEFAULT NOW(),
       updated_at TIMESTAMP DEFAULT NOW()
       )
        `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(255) NOT NULL,
            date TIMESTAMP NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INTEGER NOT NULL CHECK (total_seats > 0),
            available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
            CONSTRAINT available_within_total CHECK (available_seats <= total_seats),
            price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
            organizer_id INTEGER NOT NULL REFERENCES users(id),

            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings(
            id SERIAL PRIMARY KEY,
            event_id INTEGER NOT NULL REFERENCES events(id),
            attendee_id INTEGER NOT NULL REFERENCES users(id),
            tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
            total_price NUMERIC(10,2) NOT NULL ,
            status VARCHAR(20) DEFAULT 'confirmed' NOT NULL,
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
    console.log("Database connected successfully");
  } catch (error) {
    console.error("Error connecting to database:", error);
  }
};

// src/modules/auth/user.service.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
};

// src/modules/auth/user.service.ts
var createUserInToDB = async (payload) => {
  const { name, email, password, role } = payload;
  const hashPass = await import_bcryptjs.default.hash(password, 10);
  const result = await pool.query(`
        INSERT INTO
         users (name,email,password, role) 
         VALUES ($1,$2,$3,  COALESCE($4, 'attendee')) RETURNING *
        `, [name, email, hashPass, role ?? null]);
  delete result.rows[0].password;
  return result;
};
var loginUser = async (payload) => {
  const { email, password } = payload;
  const invalid = new AppError("Invalid email or password", 401);
  const user = await pool.query(`
        SELECT * FROM users WHERE email = $1
        `, [email]);
  if (user.rowCount === 0) {
    throw invalid;
  }
  const matchPassword = await import_bcryptjs.default.compare(password, user.rows[0].password);
  if (!matchPassword) {
    throw invalid;
  }
  const jwtPayload = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role
  };
  const token = import_jsonwebtoken.default.sign(jwtPayload, env_default.jwt_secret, {
    expiresIn: env_default.jwt_expires_in
  });
  delete user.rows[0].password;
  return { token, user: user.rows[0] };
};
var getAllUserFromDB = async () => {
  const result = await pool.query(`
        SELECT * FROM users
        `);
  return result.rows;
};
var userService = {
  createUserInToDB,
  loginUser,
  getAllUserFromDB
};

// src/modules/auth/user.controller.ts
var createUser = async (req, res) => {
  try {
    const users = await userService.getAllUserFromDB();
    const filterUserEmail = users.some((e) => e.email === req.body.email);
    if (filterUserEmail) {
      return res.status(409).json({
        success: false,
        message: "email already registered"
      });
    }
    const result = await userService.createUserInToDB(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "validation failure",
      error: error?.message
    });
  }
};
var loginUser2 = async (req, res) => {
  try {
    const result = await userService.loginUser(req.body);
    res.status(200).json({
      success: true,
      message: " login successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: "validation failure",
      error: error?.message
    });
  }
};
var userController = {
  createUser,
  loginUser: loginUser2
};

// src/modules/auth/user.route.ts
var router = (0, import_express.Router)();
router.post("/signup", userController.createUser);
router.post("/login", userController.loginUser);
var userRoute = router;

// src/modules/event/event.route.ts
var import_express3 = require("express");

// src/modules/event/event.service.ts
var createEventInToDB = async (payload, organizer_id) => {
  const { price, total_seats, location, date, category, description, title } = payload;
  const result = await pool.query(
    `
        INSERT INTO events
      (price, total_seats, available_seats, location, date, category, description, title, organizer_id)
    VALUES
      ($1, $2, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
    `,
    [price, total_seats, location, date, category, description, title, organizer_id]
  );
  return result;
};
var getAllEventFromDB = async () => {
  const result = await pool.query(`
        SELECT * FROM events
        `);
  return result.rows;
};
var getEventByIdFromDB = async (id) => {
  const result = await pool.query(`
      SELECT
      e.*,
      json_build_object(
      'id', u.id,
      'name', u.name,
      'email', u.email
      ) AS organizer
      FROM events e
      JOIN users u ON u.id = e.organizer_id
      WHERE e.id = $1
  `, [id]);
  return result.rows[0];
};
var updateEventFromDB = async (payload, id, userId) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE`,
      [id]
    );
    if (eventResult.rowCount === 0) {
      throw new AppError("Event not found", 404);
    }
    if (eventResult.rows[0].organizer_id !== userId) {
      throw new AppError("You are not the owner of this event", 403);
    }
    let newAvailableSeats = null;
    if (total_seats !== void 0 && total_seats !== null) {
      const soldResult = await client.query(
        `
                SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
                FROM bookings
                WHERE event_id = $1 AND status = 'confirmed'
                `,
        [id]
      );
      const sold = soldResult.rows[0].sold;
      newAvailableSeats = total_seats - sold;
      if (newAvailableSeats < 0) {
        throw new AppError(
          `total_seats cannot be lower than the ${sold} tickets already sold`,
          400
        );
      }
    }
    const result = await client.query(
      `
            UPDATE events
            SET
                title = COALESCE($1, title),
                description = COALESCE($2, description),
                category = COALESCE($3, category),
                date = COALESCE($4, date),
                location = COALESCE($5, location),
                total_seats = COALESCE($6::int, total_seats),
                available_seats = COALESCE($7::int, available_seats),
                price = COALESCE($8, price),
                updated_at = NOW()
            WHERE id = $9
            RETURNING *
            `,
      [
        title ?? null,
        description ?? null,
        category ?? null,
        date ?? null,
        location ?? null,
        total_seats ?? null,
        newAvailableSeats,
        price ?? null,
        id
      ]
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var deleteEventFromDB = async (id) => {
  const result = await pool.query(`
        DELETE FROM events WHERE id=$1
        `, [id]);
  return result;
};
var eventService = {
  createEventInToDB,
  getAllEventFromDB,
  getEventByIdFromDB,
  updateEventFromDB,
  deleteEventFromDB
};

// src/modules/event/event.controller.ts
var postEvent = async (req, res) => {
  try {
    const userRole = req.user.role;
    if (userRole !== "organizer") {
      throw new AppError("Caller is not an organizer", 403);
    }
    const result = await eventService.createEventInToDB(req.body, req.user.id);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(error.statusCode || 400).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getAllEvent = async (req, res) => {
  try {
    const result = await eventService.getAllEventFromDB();
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getEventById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid event id" });
    }
    const event = await eventService.getEventByIdFromDB(id);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};
var updateEventById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const userId = req.user.id;
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Invalid event id", 400);
    }
    if (req.user.role !== "organizer") {
      throw new AppError("Unauthorized access", 403);
    }
    const { total_seats } = req.body;
    if (total_seats !== void 0 && (!Number.isInteger(total_seats) || total_seats <= 0)) {
      throw new AppError("total_seats must be a positive integer", 400);
    }
    const result = await eventService.updateEventFromDB(req.body, id, userId);
    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Something went wrong"
    });
  }
};
var deleteEventById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const userId = req.user.id;
    const event = await eventService.getEventByIdFromDB(id);
    const userRole = req.user?.role;
    if (userId !== event?.organizer_id) {
      throw new AppError("You are not the owner", 403);
    }
    if (userRole !== "organizer") {
      throw new AppError("Unauthorized access", 403);
    }
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid event id" });
    }
    const result = await eventService.deleteEventFromDB(id);
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    console.error(error);
    res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Something went wrong"
    });
  }
};
var eventController = {
  postEvent,
  getAllEvent,
  getEventById,
  updateEventById,
  deleteEventById
};

// src/middleware/auth.middleware.ts
var import_express2 = require("express");
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var auth = (req, res, next) => {
  const header = req.headers.authorization?.trim();
  const token = header?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }
  try {
    const decoded = import_jsonwebtoken2.default.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

// src/modules/event/event.route.ts
var router2 = (0, import_express3.Router)();
router2.post("/", auth, eventController.postEvent);
router2.get("/", eventController.getAllEvent);
router2.get("/:id", eventController.getEventById);
router2.patch("/:id", auth, eventController.updateEventById);
router2.delete("/:id", auth, eventController.deleteEventById);
var eventRoute = router2;

// src/app.ts
var import_cookie_parser = __toESM(require("cookie-parser"), 1);

// src/modules/booking/booking.route.ts
var import_express4 = require("express");

// src/modules/booking/booking.service.ts
var findEventFromDB = async (payload) => {
  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [payload.event_id]);
  return result;
};
var createABookingInToDB = async (payload, attendee_id, event) => {
  const { tickets_booked, event_id } = payload;
  const total_price = tickets_booked * Number(event.price);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const seatResult = await client.query(
      `
            UPDATE events
            SET available_seats = available_seats - $1,
                updated_at = NOW()
            WHERE id = $2 AND available_seats >= $1
            `,
      [tickets_booked, event_id]
    );
    if (seatResult.rowCount === 0) {
      throw new AppError("Not enough seats available", 400);
    }
    const bookingResult = await client.query(
      `
            INSERT INTO bookings (tickets_booked, event_id, total_price, attendee_id)
            VALUES ($1, $2, $3, $4)
            RETURNING *
            `,
      [tickets_booked, event_id, total_price, attendee_id]
    );
    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookingsFromDB = async (attendee_id) => {
  const result = await pool.query(
    `
        SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        `,
    [attendee_id]
  );
  return result.rows;
};
var cancelUserBookingsFromDB = async (userId, bookingId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const cancelled = await client.query(
      `
            UPDATE bookings
            SET status = 'cancelled'
            WHERE id = $1 AND attendee_id = $2 AND status <> 'cancelled'
            RETURNING *
            `,
      [bookingId, userId]
    );
    if (cancelled.rowCount === 0) {
      throw new AppError("Already cancelled", 409);
    }
    const booking = cancelled.rows[0];
    await client.query(
      `
            UPDATE events
            SET available_seats = available_seats + $1,
                updated_at = NOW()
            WHERE id = $2
            `,
      [booking.tickets_booked, booking.event_id]
    );
    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getBookingByID = async (bookingId) => {
  const result = await pool.query(`
        SELECT * FROM bookings 
        WHERE id=$1
        `, [bookingId]);
  return result.rows[0];
};
var bookingsService = {
  createABookingInToDB,
  findEventFromDB,
  getUserBookingsFromDB,
  cancelUserBookingsFromDB,
  getBookingByID
};

// src/modules/booking/booking.controller.ts
var createABooking = async (req, res) => {
  try {
    const { tickets_booked } = req.body;
    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
      throw new AppError("tickets_booked must be a positive integer", 400);
    }
    const eventResult = await bookingsService.findEventFromDB(req.body);
    if (eventResult.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }
    const event = eventResult.rows[0];
    const userId = req.user.id;
    if (event.organizer_id === userId) {
      throw new AppError("organizers cannot book their own events", 403);
    }
    if (event.date < /* @__PURE__ */ new Date()) {
      throw new AppError("Event date has already passed", 400);
    }
    if (event.available_seats === 0) {
      throw new AppError("Sold out", 400);
    }
    if (tickets_booked > event.available_seats) {
      throw new AppError(`Only ${event.available_seats} seats available`, 400);
    }
    const result = await bookingsService.createABookingInToDB(req.body, userId, event);
    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "something went wrong"
    });
  }
};
var getUserBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await bookingsService.getUserBookingsFromDB(userId);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid token"
    });
  }
};
var cancelUserBookings = async (req, res) => {
  try {
    const bookingId = Number(req.params.id);
    const userId = req.user.id;
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError("Invalid booking id", 400);
    }
    const booking = await bookingsService.getBookingByID(bookingId);
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }
    if (booking.attendee_id !== userId) {
      throw new AppError("Booking belongs to another user", 403);
    }
    if (booking.status === "cancelled") {
      throw new AppError("Already cancelled", 409);
    }
    const eventResult = await bookingsService.findEventFromDB({ event_id: booking.event_id });
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError("Event not found", 404);
    }
    if (new Date(event.date) < /* @__PURE__ */ new Date()) {
      throw new AppError("Event already passed", 400);
    }
    const result = await bookingsService.cancelUserBookingsFromDB(userId, bookingId);
    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "something went wrong"
    });
  }
};
var bookingsController = {
  createABooking,
  getUserBookings,
  cancelUserBookings
};

// src/modules/booking/booking.route.ts
var router3 = (0, import_express4.Router)();
router3.post("/", auth, bookingsController.createABooking);
router3.get("/", auth, bookingsController.getUserBookings);
router3.patch("/:id/cancel", auth, bookingsController.cancelUserBookings);
var bookingsRoute = router3;

// src/app.ts
var app = (0, import_express5.default)();
app.use((0, import_cookie_parser.default)());
app.use(import_express5.default.json());
app.use(import_express5.default.text());
app.use("/api/v1/auth", userRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingsRoute);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "welcome to the EventHive API",
    author: "Tamim Tahsan"
  });
});
var app_default = app;

// src/server.ts
var main = async () => {
  app_default.listen(env_default.port, () => {
    initDB();
    console.log(`Server is running on port ${env_default.port}`);
  });
};
main();
//# sourceMappingURL=server.cjs.map