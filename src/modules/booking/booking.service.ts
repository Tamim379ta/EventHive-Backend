import { pool } from '../../config/db';
import type { IEvent } from '../event/event.interface';
import type { IBooking } from "./booking.interface";

const findEventFromDB = async (payload: IBooking) => {
    const { event_id } = payload

    const result = await pool.query(`
        SELECT * FROM events WHERE id = $1
        `, [event_id])

    return result
}

const createABookingInToDB = async (payload: IBooking, attendee_id: number, event: IEvent) => {
    const { tickets_booked, event_id } = payload
    const { price } = event

    const total_price = tickets_booked * price

    const result = await pool.query(`
    INSERT INTO bookings  (
    tickets_booked, event_id, total_price, attendee_id
    ) VALUES ($1, $2, $3 , $4) RETURNING *
    ` , [tickets_booked, event_id, total_price, attendee_id])

    return result.rows[0]
}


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

const cancelUserBookingsFromDB = async (attendee_id: number, booking_id: number) => {
    const result = await pool.query(
        `
        UPDATE bookings
        SET status = 'cancelled',
            updated_at = NOW()
        WHERE id = $1 AND attendee_id = $2
        RETURNING *
        `,
        [booking_id, attendee_id]
    );

    return result.rows[0];
};

export const bookingsService = {
    createABookingInToDB,
    findEventFromDB,
    getUserBookingsFromDB,
    cancelUserBookingsFromDB
}