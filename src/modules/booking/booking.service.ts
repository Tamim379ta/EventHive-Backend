import { pool } from '../../config/db';
import { AppError } from '../../utils/AppError';
import type { IEvent } from '../event/event.interface';
import type { IBooking } from "./booking.interface";

const findEventFromDB = async (payload: { event_id: number }) => {
    const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [payload.event_id]);
    return result;
};

const createABookingInToDB = async (
    payload: IBooking,
    attendee_id: number,
    event: IEvent
) => {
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


const getUserBookingsFromDB = async (attendee_id: number) => {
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

const cancelUserBookingsFromDB = async (userId: number, bookingId: number) => {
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

const getBookingByID = async (bookingId: number) => {
    const result = await pool.query(`
        SELECT * FROM bookings 
        WHERE id=$1
        `, [bookingId])
    return result.rows[0]
}


export const bookingsService = {
    createABookingInToDB,
    findEventFromDB,
    getUserBookingsFromDB,
    cancelUserBookingsFromDB,
    getBookingByID

}