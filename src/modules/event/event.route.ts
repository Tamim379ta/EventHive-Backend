import { Router } from "express";
import { eventController } from "./event.controller";
import { auth } from "../../middleware/auth.middleware";

const router = Router()

router.post("/" , auth, eventController.postEvent)
router.get("/" , eventController.getAllEvent)
router.get("/:id", eventController.getEventById)
router.patch("/:id",auth, eventController.updateEventById )
router.delete("/:id" , auth ,eventController.deleteEventById)


export const eventRoute = router