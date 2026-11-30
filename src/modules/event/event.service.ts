import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { IEvent } from "./event.interface";

const createEventInToDB = async (payload: IEvent, organizer_id: number) => {

    const { price, total_seats, location, date, category, description, title } = payload

    const result = await pool.query(`
        INSERT INTO events
      (price, total_seats, available_seats, location, date, category, description, title, organizer_id)
    VALUES
      ($1, $2, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
    `,
        [price, total_seats, location, date, category, description, title, organizer_id]
    );
    return result
}

const getAllEventFromDB = async () => {
    const result = await pool.query(`
        SELECT * FROM events
        `)
    return result.rows
}

const getByEventFromDB = async (id: number) => {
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
  `, [id])

    return result.rows[0]
}

const updateEventFromDB = async (payload: any, id: number, userId: number) => {
    const { title, description, category, date, location, total_seats, price } = payload;

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Lock the event row so bookings can't change seats while we calculate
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

        let newAvailableSeats: number | null = null; // null = leave unchanged

        if (total_seats !== undefined && total_seats !== null) {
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
                id,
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

const deleteEventFromDB = async (id: number) => {
    const result = await pool.query(`
        DELETE FROM events WHERE id=$1
        `, [id])

    return result
}

export const eventService = {
    createEventInToDB,
    getAllEventFromDB,
    getByEventFromDB,
    updateEventFromDB,
    deleteEventFromDB
}