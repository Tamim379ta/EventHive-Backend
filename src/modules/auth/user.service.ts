import bcrypt from 'bcryptjs';
import { pool } from '../../config/db';
import type { IUser } from "./user.interface";
import jwt, { type SignOptions } from "jsonwebtoken"
import config from '../../config/env';
import { AppError } from '../../utils/AppError';

const createUserInToDB = async (payload: IUser) => {
    const { name, email, password, role } = payload


    const hashPass = await bcrypt.hash(password, 10)

    const result = await pool.query(`
        INSERT INTO
         users (name,email,password, role) 
         VALUES ($1,$2,$3,  COALESCE($4, 'attendee')) RETURNING *
        `, [name, email, hashPass, role ?? null])

    delete result.rows[0].password

    return result
}


const loginUser = async (payload: {
    email: string,
    password: string
}) => {


    const { email, password } = payload
    const invalid = new AppError("Invalid email or password", 401)
    const user = await pool.query(`
        SELECT * FROM users WHERE email = $1
        `, [email])

    if (user.rowCount === 0) {
        throw invalid
    }
    const matchPassword = await bcrypt.compare(password, user.rows[0].password);
    if (!matchPassword) {

        throw invalid
    }

    const jwtPayload = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role
    }

    const token = jwt.sign(jwtPayload, config.jwt_secret, {
        expiresIn: config.jwt_expires_in ,
        
    } as SignOptions);
    delete user.rows[0].password
    return { token, user: user.rows[0] }
}

const getAllUserFromDB = async () => {
    const result = await pool.query(`
        SELECT * FROM users
        `)
    return result.rows
}


export const userService = {
    createUserInToDB,
    loginUser,
    getAllUserFromDB
}