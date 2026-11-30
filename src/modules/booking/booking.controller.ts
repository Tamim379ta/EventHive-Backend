import type { Request, Response } from "express";
import { bookingsService } from "./booking.service";
import { AppError } from "../../utils/AppError";

const createABooking = async (req: Request, res: Response) => {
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
        const userId = req.user!.id;

        if (event.organizer_id === userId) {
            throw new AppError("organizers cannot book their own events", 403);
        }

        if (event.date < new Date()) {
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
            data: result,
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "something went wrong",
        });
    }
};

const getUserBookings = async (req: Request, res: Response) => {
    try {
        const userId = req.user!.id
        const result = await bookingsService.getUserBookingsFromDB(userId)
        res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        })
    } catch (error) {
        res.status(401).json({
            success: false,
            message: "Invalid token"
        })
    }
}

const cancelUserBookings = async (req: Request, res: Response) => {
    try {
        const bookingId = Number(req.params.id);
        const userId = req.user!.id;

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

        if (new Date(event.date) < new Date()) {
            throw new AppError("Event already passed", 400);
        }

        const result = await bookingsService.cancelUserBookingsFromDB(userId, bookingId);

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: result,
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "something went wrong",
        });
    }
};
export const bookingsController = {
    createABooking,
    getUserBookings,
    cancelUserBookings
}
