import Joi from "joi";
import express from 'express';
import jwt from 'jsonwebtoken';
import fs from 'node:fs/promises';
import path from 'node:path';


export function formatValidationError(joiErr: Joi.ValidationError): any {
    const errors: any = {}
    joiErr.details.forEach((err: any) => {
        if (err?.context && err?.context?.key) {
            errors[err.context.key] = err.message.replaceAll('"', '');
        }
    });

    return errors;
}

export function limitWords(str: string, n: number): string {
    return str.split(" ").slice(0, n).join(" ");
}

export function isUserLoggedIn(req: express.Request) {
    if (!req.session.userData) {
        return false;
    }

    return true;
}

export function generateSlug(str: string): string {
    return str.replaceAll(' ', '-').toLocaleLowerCase();
}

export const generateShortCode = (name: string): string => {
    const nameParts = name.trim().split(' ');
    if (nameParts.length === 1) {
        return nameParts[0].substring(0, 2).toUpperCase();
    } else {
        return (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();
    }
}

export const generateJwtToken = (data: any): string => {
    const secret: string = process.env.JWT_SECRET;

    const token = jwt.sign({
        exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 30),
        // exp: Math.floor(Date.now() / 1000) + (60 * 5),
        data: {
            user_id: data.user_id,
            user_email: data.user_email
        }
    }, secret);

    return token;
}

export const getClientSecret = async (): Promise<string> => {
    const filePath = path.join(process.cwd(), 'google-client-secret.json');
    const jsonString = await fs.readFile(filePath, "utf8");
    const data = JSON.parse(jsonString);
    return data.web?.client_id;
}




