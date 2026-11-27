import { pool } from '../../config/db';
import type { IUser } from "./user.interface";

const createUserInToDB = async (payload: IUser) => {
    const { name, email, password, role } = payload

    const result = await pool.query(`
        INSERT INTO users (name,email,password,role) VALUES ($1,$2,$3,$4) RETURNING *
        `, [name, email, password, role])

    return result
}


const loginUser = async (payload: {
    email: string,
    password: string
}) => {


    const { email, password } = payload

    const user = await pool.query(`
        SELECT * FROM users WHERE email = $1
        `, [email])

    if (user.rowCount === 0) {
        return "Invalid credentials"
    }

    if (password !== user.rows[0].password) {
        return "Invalid Password"
    }
    return user
}



export const userService = {
    createUserInToDB,
    loginUser
}