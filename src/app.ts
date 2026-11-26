import express, { type Request, type Response } from "express";
import { userRoute } from "./modules/auth/user.route";

const app = express();

app.use(express.json())
app.use(express.text())

app.use("/api/v1/auth/signup", userRoute )


app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "welcome to the EventHive API",
        author: "Tamim Tahsan"

    })
})

export default app