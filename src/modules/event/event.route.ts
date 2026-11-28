import { Router } from "express";
import { eventController } from "./event.controller";
import { auth } from "../../middleware";

const router = Router()

router.post("/" , auth, eventController.postEvent)
router.get("/" , eventController.getAllEvent)
router.get("/:id", eventController.getEventById)
router.patch("/:id", eventController.updateEventById )


export const eventRoute = router