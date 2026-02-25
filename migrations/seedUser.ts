import 'dotenv/config';
import connectDb from "../configs/db.ts";
import UserModel from "../models/User.ts";
import bcrypt from 'bcrypt';

const saltRounds = 10;
const userPass = await bcrypt.hash('admin123', saltRounds);

try {
    await connectDb();

    await UserModel.create({
        name: 'Admin',
        email: 'admin@gmail.com',
        mobile: '9999999999',
        password: userPass,
        is_active: true,
        role: 'admin'
    });
} catch(e) {
    console.log("err-->", e);
}
