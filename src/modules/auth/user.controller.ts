import type { Request, Response } from "express";
import { userService } from "./user.service";

const createUser = async (req: Request, res: Response) => {
    try {
        const users = await userService.getAllUserFromDB()
        const filterUserEmail = users.some(e => e.email === req.body.email)
        if (filterUserEmail) {
            return res.status(409).json({
                success: false,
                message: "email already registered"
            })
        }
        const result = await userService.createUserInToDB(req.body)
        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result.rows[0],
        });

    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: "validation failure",
            error: error?.message,
        });

    }
}


const loginUser = async (req: Request, res: Response) => {
    try {
        const result = await userService.loginUser(req.body)
        res.status(200).json({
            success: true,
            message: " login successfully",
            data: result
        });

    } catch (error: any) {
        res.status((error.statusCode || 500)).json({
            success: false,
            message: "validation failure",
            error: error?.message,
        });

    }

}

export const userController = {
    createUser,
    loginUser
}