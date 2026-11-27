import type { Request, Response } from "express";
import { userService } from "./user.service";

const createUser = async (req: Request, res: Response) => {
    try {
        const result = await userService.createUserInToDB(req.body)
        res.status(201).json({
            success: true,
            message: "User registered successfully",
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


const loginUser = async (req: Request, res: Response) => {
    try {
        const result = await userService.loginUser(req.body)
        res.status(200).json({
            success: true,
            message: " login successfully",
            data: result
        });

    } catch (error: any) {
        res.status(401).json({
            success: false,
            message: error?.message,
            error: error,
        });

    }

}

export const userController = {
    createUser,
    loginUser
}