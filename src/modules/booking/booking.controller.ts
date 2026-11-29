import type { Request, Response } from "express";
import { bookingsService } from "./booking.service";

const createABooking = async (req: Request, res: Response) => {

    try {
        const eventResult = bookingsService.findEventFromDB(req.body)
        if ((await eventResult).rows.length === 0) {
            res.status(404).json({
                success: false,
                message: "Event not found"
            })

        }
        const event = (await eventResult).rows[0]

        const userId = req.user!.id

        const result = await bookingsService.createABookingInToDB(req.body, userId, event)


        res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: result
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "something went wrong",
            error: error
        })

    }
}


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
        const bookingId = Number(req.params.id)
        const userId = req.user!.id
        
        const result = await bookingsService.cancelUserBookingsFromDB(userId ,bookingId)
        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: result
        })
        
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "invalid id",
        })
    }
}

export const bookingsController = {
    createABooking,
    getUserBookings,
    cancelUserBookings
}
