import type { Request, Response } from "express";
import { eventService } from "./event.service";

const postEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.createEventInToDB(req.body, req.user!.id)
        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: result.rows[0],
        });

    } catch (error: any) {
        res.status(500).json({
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

        const event = await eventService.getByEventFromDB(id);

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
        const userRole = req.user?.role
        if(userRole !== "organizer" ){
            return res.status(403).json({
                success: false,
                message: "Unauthorized access"
            })
        }

        if (!Number.isInteger(id)) {
            return res.status(400).json({ success: false, message: "Invalid event id" });
        }

        const result = await eventService.updateEventFromDB(req.body , id);


        res.status(200).json({
            success: true,
            message: "Event update successfully",
            data: result.rows[0],
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
}

const deleteEventById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const userRole = req.user?.role
        
        if(userRole !== "organizer" ){
            return res.status(403).json({
                success: false,
                message: "Unauthorized access"
            })
        }

        if (!Number.isInteger(id)) {
            return res.status(400).json({ success: false, message: "Invalid event id" });
        }

        const result = await eventService.deleteEventFromDB( id);


        res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
}


export const eventController = {
    postEvent,
    getAllEvent,
    getEventById,
    updateEventById,
    deleteEventById
}