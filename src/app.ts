import express, { type Request, type Response } from "express";
import { userRoute } from "./modules/auth/user.route";
import { eventRoute } from "./modules/event/event.route";
import cookieParser from "cookie-parser";
import { bookingsRoute } from "./modules/booking/booking.route";

const app = express();

app.use(cookieParser())
app.use(express.json())
app.use(express.text())

app.use("/api/v1/auth", userRoute )
app.use("/api/v1/events", eventRoute )
app.use("/api/v1/bookings", bookingsRoute )



app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "welcome to the EventHive API",
        author: "Tamim Tahsan"

    })
})

export default app