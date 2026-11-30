import { pool } from "../../config/db";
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

const updateEventFromDB = async (payload: any, id: number) => {
    const { title, description, category, date, location, total_seats, price, available_seats } = payload
    const result = await pool.query(`

        UPDATE events 
        SET 
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6::int, total_seats),
        available_seats = COALESCE($6::int, total_seats),
        price = COALESCE($7, price),
        updated_at = Now()

        WHERE id=$8 RETURNING *
        ` , [title ?? null, description ?? null, category ?? null, date ?? null, location ?? null, total_seats ?? null, price ?? null, id])

    return result

}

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