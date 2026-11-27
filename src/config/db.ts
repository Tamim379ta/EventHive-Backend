import { Pool } from "pg";
import config from './env';

export const pool = new Pool({
    connectionString: config.connection_string
})





// Field	Constraint / Rules	Description
// id	Primary Key	Unique identifier for each event
// title	Required	Headline title of the event
// description	Required	Detailed description of the event
// category	Required	Category tag (e.g., tech, music, workshop)
// date	Required	Scheduled date and time
// location	Required	Venue location or online link
// total_seats	Required, must be greater than 0	Maximum ticket capacity
// available_seats	Required, never below 0 and never above total_seats	Current available seats (initialized equal to total_seats on create; recalculated on updates, see Update Event)
// price	Required, must be 0 or greater, decimal with 2 places	Price per single ticket
// organizer_id	Foreign Key (References users.id), Required	Links the event to the organizing user
// created_at	Auto Timestamp	Event creation timestamp
// updated_at	Auto Timestamp	Event update timestamp

export const initDB = async () => {
    try {

        await pool.query(`
            CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(255) NOT NULL,
            date TIMESTAMP NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INTEGER CHECK (total_seats > 0) NOT NULL,
            available_seats INTEGER CHECK (available_seats >= 0) CHECK (available_seats <= total_seats) NOT NULL,
            price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
            organizer_id INTEGER NOT NULL REFERENCES users(id),

            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `)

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
        `)
        console.log("Database connected successfully");
    } catch (error) {
        console.error("Error connecting to database:", error);
    }
}

