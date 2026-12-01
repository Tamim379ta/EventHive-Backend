import type { Request, Response } from "express";
import { eventService } from "./event.service";
import { AppError } from "../../utils/AppError";

const postEvent = async (req: Request, res: Response) => {
    try {
        const userRole = req.user!.role
        if (userRole !== "organizer") {
            throw new AppError("Caller is not an organizer", 403)
        }
        const result = await eventService.createEventInToDB(req.body, req.user!.id)

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: result.rows[0],
        });

    } catch (error: any) {
        res.status(error.statusCode || 400).json({
            success: false,
            message: error?.message,
            error: error,
        });

    }
}

const getAllEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.getAllEventFromDB()
        res.status(200).json({
            success: true,
            message: "Events retrieved successfully",
            data: result,
        });

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error,
        });

    }

}
const getEventById = async (req: Request, res: Response) => {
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
            data: event,
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};

const updateEventById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const userId = req.user!.id;

        if (!Number.isInteger(id) || id <= 0) {
            throw new AppError("Invalid event id", 400);
        }

        if (req.user!.role !== "organizer") {
            throw new AppError("Unauthorized access", 403);
        }

        const { total_seats } = req.body;
        if (total_seats !== undefined && (!Number.isInteger(total_seats) || total_seats <= 0)) {
            throw new AppError("total_seats must be a positive integer", 400);
        }

        const result = await eventService.updateEventFromDB(req.body, id, userId);

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: result,
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Something went wrong",
        });
    }
};

const deleteEventById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const userId = req.user!.id
        const event = await eventService.getEventByIdFromDB(id);

        const userRole = req.user?.role

        if (userId !== event?.organizer_id) {
            throw new AppError("You are not the owner", 403)
        }

        if (userRole !== "organizer") {
            throw new AppError("Unauthorized access", 403)
        }

        if (!Number.isInteger(id)) {
            return res.status(400).json({ success: false, message: "Invalid event id" });
        }

        const result = await eventService.deleteEventFromDB(id);


        res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    } catch (error: any) {
        console.error(error);
        res.status(error.statusCode || 400).json({
            success: false,
            message: error.message || "Something went wrong"
        });
    }
}


export const eventController = {
    postEvent,
    getAllEvent,
    getEventById,
    updateEventById,
    deleteEventById
}