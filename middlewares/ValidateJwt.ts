import express from 'express';
import jwt from 'jsonwebtoken';
import UserModel from '../models/User.ts';

export default async function ValidateJWT(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
        res.status(401).json({ status: false, message: 'Unauthorized: No token provided' });
        return;
    }

    try {
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET ?? 'your_jwt_secret_key_very_secure');
        const userId = decoded.data.user_id;

        const user = await UserModel.findOne({ _id: userId }).exec();
        if (!user) {
            res.status(401).json({ status: false, message: 'Unauthorized: Invalid token' });
            return;
        }

        req.user = user;
        next();
    } catch (e) {
        res.status(401).json({ status: false, message: 'Unauthorized: Invalid token', error: e });
        return;
    }
}