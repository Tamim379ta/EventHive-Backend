import { Router } from "express";
import { bookingsController } from "./booking.controller";
import { auth } from "../../middleware/auth.middleware";

const router = Router()

router.post("/", auth, bookingsController.createABooking)
router.get("/", auth, bookingsController.getUserBookings )
router.patch("/:id/cancel" , auth, bookingsController.cancelUserBookings)


export const bookingsRoute = router