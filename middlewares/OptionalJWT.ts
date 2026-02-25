import express from 'express';
import jwt from 'jsonwebtoken';
import UserModel from '../models/User.ts';

export default async function OptionalJWT(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;

    if (!token) {
        return next();
    }

    try {
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET ?? 'your_jwt_secret_key_very_secure');
        const userId = decoded.data?.user_id;

        if (userId) {
            const user = await UserModel.findById(userId).exec();
            if (user) {
                (req as any).user = user;
            }
        }
    } catch (err) {
        // token invalid → ignore, don’t block
    }

    return next();
}
