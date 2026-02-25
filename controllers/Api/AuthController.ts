import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import UserModel from '../../models/User.ts';
import TeamModel from '../../models/Team.ts';
import { generateJwtToken, getClientSecret } from '../../helpers/generalHelper.ts';
import { registerSchema, loginSchema } from '../../validations/userValidation.ts';
import { sendVerificationEmail } from '../../services/MailerServices.ts';

export async function validateIdToken(req: express.Request, res: express.Response) {
    try {
        const { token: idToken, username, favoriteTeam } = req.body;

        if (!idToken) {
            return res.status(400).json({ message: 'Token is required' });
        }

        const client_id = await getClientSecret();

        const client = new OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken: idToken,
            audience: client_id // Your WEB_CLIENT_ID 
        });

        const payload: any = ticket.getPayload();
        if (!payload) {
            return res.status(401).json({ message: 'Invalid Google ID token' });
        }

        const googleSub = payload["sub"];
        const email = payload["email"];
        const fullName = payload["name"] || "";
        const [firstName, ...rest] = fullName.split(" ");
        const lastName = rest.join(" ");

        let favTeamId: mongoose.Types.ObjectId | null = null;
        if (favoriteTeam && mongoose.isValidObjectId(favoriteTeam)) {
            const team = await TeamModel.findById(favoriteTeam).exec();
            if (team) favTeamId = team._id;
            else {
                return res.status(400).json({
                    status: false,
                    message: "Invalid favorite team ID provided.",
                });
            }
        }

        // check if user exists
        let user = await UserModel.findOne({ googleSub }).exec();

        if (!user) {
            if (!username || username.trim() === "") {
                return res.status(400).json({
                    status: false,
                    message: "Username is required for first-time Google login.",
                });
            }

            // Check unique username
            const existingUsername = await UserModel.findOne({ username }).exec();
            if (existingUsername) {
                return res.status(400).json({
                    status: false,
                    message: "Username is already taken.",
                });
            }

            const existingEmail = await UserModel.findOne({ email }).exec();
            if (existingEmail) {
                return res.status(400).json({
                    status: false,
                    message: "An account with this email already exists. Please log in normally.",
                });
            }

            user = await UserModel.create({
                firstName,
                lastName,
                name: fullName,
                username: username.trim(),
                email,
                role: "user",
                googleSub,
                favoriteTeam: favTeamId || null,
                is_active: true,
                emailVerified: true,
            });
        } else {
            let updated = false;

            if (!user.username && username) {
                const usernameTaken = await UserModel.findOne({ username }).exec();
                if (usernameTaken && usernameTaken._id.toString() !== user._id.toString()) {
                    return res.status(400).json({
                        status: false,
                        message: "Username is already taken.",
                    });
                }
                user.username = username.trim();
                updated = true;
            }

            if (!user.favoriteTeam && favTeamId) {
                user.favoriteTeam = favTeamId;
                updated = true;
            }

            if (updated) await user.save();
        }

        const token = generateJwtToken({
            user_id: user._id,
            user_email: user.email
        });

        return res.status(200).json({
            status: true,
            data: {
                token,
                user: {
                    id: user._id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    name: user.name,
                    username: user.username,
                    email: user.email,
                    favoriteTeam: user.favoriteTeam,
                    role: user.role,
                }
            }
        });

    } catch (error: any) {
        return res.status(500).json({
            status: false,
            message: 'Something went wrong. Please try again later.',
            error: (error as Error).message || error,
        });
    }
}

export async function getClientID(req: express.Request, res: express.Response) {
    const client_id = await getClientSecret();

    if (!client_id) {
        return res.status(404).json({
            status: false,
            message: 'No Client ID found',
            data: null,
        });
    }

    return res.status(200).json({
        status: true,
        message: "Client ID fetched successfully.",
        data: client_id
    })
}

export async function register(req: express.Request, res: express.Response) {
    try {
        const { error, value } = registerSchema.validate(req.body, { abortEarly: false });

        if (error) {
            const errors = error.details.map((err) => ({
                field: err.path.join("."),
                message: err.message
            }));

            return res.status(400).json({
                status: false,
                message: "Validation error",
                errors
            });
        }

        const {
            firstName,
            lastName,
            username,
            email,
            dob,
            gender,
            city,
            state,
            zip,
            favoriteTeam,
            password,
            frontend_base_url
        } = value;

        // Check if user already exists
        const existingUser = await UserModel.findOne({ email }).exec();
        if (existingUser) {
            return res.status(400).json({
                status: false,
                message: "User with this email already exists.",
            });
        }

        // Check if username is already taken
        const existingUsername = await UserModel.findOne({ username }).exec();
        if (existingUsername) {
            return res.status(400).json({
                status: false,
                message: "Username is already taken.",
            });
        }

        const fullName = `${firstName} ${lastName}`.trim();

        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const emailVerificationToken = crypto.randomBytes(32).toString("hex");
        const emailVerificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const newUser = new UserModel({
            firstName,
            lastName,
            name: fullName,
            username,
            email,
            dob,
            gender,
            city,
            state,
            zip,
            favoriteTeam: favoriteTeam || null,
            password: hashedPassword,
            role: "user",
            is_active: true,
            emailVerified: false,
            emailVerificationToken,
            emailVerificationTokenExpires,
        });

        await newUser.save();

        try {
            await sendVerificationEmail(email, emailVerificationToken, frontend_base_url);
        } catch (emailError) {
            throw new Error("Failed to send verification email:" + emailError);
        }

        return res.status(201).json({
            status: true,
            message: "User registered successfully.",
            data: {
                id: newUser._id,
                userId: newUser.userId,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                name: newUser.name,
                username: newUser.username,
                email: newUser.email,
                role: newUser.role,
                favoriteTeam: newUser.favoriteTeam,
                dob: newUser.dob,
                gender: newUser.gender,
                city: newUser.city,
                state: newUser.state,
                zip: newUser.zip,
                is_active: newUser.is_active,
            }
        });

    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Something went wrong. Please try again later.",
            error: (error as Error).message || error,
        });
    }
}

export async function verifyEmail(req: express.Request, res: express.Response) {
    try {
        const { token } = req.query;
        if (!token) {
            return res.status(400).json({
                status: false,
                message: "Verification token is required.",
            });
        }
        const user = await UserModel.findOne({ emailVerificationToken: token }).exec();
        if (!user) {
            return res.status(400).json({
                status: false,
                message: "Invalid verification token.",
            });
        }
        if (user.emailVerificationTokenExpires! < new Date()) {
            return res.status(400).json({
                status: false,
                message: "Verification token has expired.",
            });
        }
        user.emailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationTokenExpires = null;
        await user.save();
        return res.status(200).json({
            status: true,
            message: "Email verified successfully.",
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Something went wrong. Please try again later.",
            error: (error as Error).message || error,
        });
    }
}

export async function login(req: express.Request, res: express.Response) {
    try {
        const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
        const { email, password } = value;

        const user = await UserModel.findOne({ email }).exec();

        
        if (!user) {
            return res.status(401).json({
                status: false,
                message: "Invalid email or password",
            });
        }

        if (!user.emailVerified) {
            return res.status(403).json({
                status: false,
                message: "Please verify your email before logging in.",
            });
        }
        
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                status: false,
                message: "Invalid email or password.",
            });
        }



        const token = generateJwtToken({
            user_id: user._id,
            user_email: user.email
        });

        return res.status(200).json({
            status: true,
            message: "Login successful.",
            data: {
                token,
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            }
        });

    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Something went wrong. Please try again later.",
            error: (error as Error).message || error,
        });
    }
}

export async function getUserProfile(req: express.Request, res: express.Response) {
    try {
        const userId = (req as any).user?._id;

        if (!userId) {
            return res.status(401).json({
                status: false,
                message: "Unauthorized",
            });
        }

        const user = await UserModel.findById(userId).select("-password").exec();

        if (!user) {
            return res.status(404).json({
                status: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            status: true,
            message: "User profile fetched successfully.",
            data: user,
        });

    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Something went wrong. Please try again later.",
            error: (error as Error).message || error,
        });
    }
}