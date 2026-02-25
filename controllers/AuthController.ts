import express from 'express';
import Joi from 'joi';
import UserModel from '../models/User.ts';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import nodemailer from 'nodemailer';
import { isUserLoggedIn } from '../helpers/generalHelper.ts';
import { unlinkFile, handleFileUpload } from '../helpers/uploadHelper.ts';

export async function root(req: express.Request, res: express.Response) {
    // Redirect root URL to admin login
    return res.redirect('/admin/login');
}

export async function login(req: express.Request, res: express.Response) {
    if (isUserLoggedIn(req)) {
        return res.redirect('/admin/dashboard');
    }

    res.render("auth/login", {
        title: 'Auth | Login',
        layout: 'layouts/auth',
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function handleLogin(req: express.Request, res: express.Response) {
    const schema = Joi.object({
        email: Joi.string().email().required().messages({
            'string.empty': 'Please enter your email address',
            'string.email': 'Please enter a valid email address',
            'any.required': 'Email address is required'
        }),
        password: Joi.string().min(6).required().messages({
            'string.empty': 'Please enter your password',
            'string.min': 'Password must be at least 6 characters long',
            'any.required': 'Password is required'
        })
    });

    try {
        await schema.validateAsync(req.body, { abortEarly: false });

        const user: any = await UserModel.findOne({
            email: req.body?.email
        });

        if (!user) {
            req.session.oldInput = req.body;
            req.flash('error', 'Invalid email address. Please check your credentials and try again.');
            return res.redirect('/admin/login');
        }

        const passwordStatus = await bcrypt.compare(req.body?.password, user.password);
        if (passwordStatus === false) {
            req.session.oldInput = req.body;
            req.flash('error', 'Incorrect password. Please try again.');
            return res.redirect('/admin/login');
        }

        req.session.userData = user;
        req.flash('success', 'Welcome back! You have been successfully logged in.');
        return res.redirect('/admin/dashboard');
    } catch (e) {
        if (e instanceof Joi.ValidationError) {
            const errors: any = {};
            e.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', '');
                }
            });

            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect('/admin/login');
        }

        // For unexpected errors
        console.error(e);
        req.session.oldInput = req.body;
        req.flash('error', 'An unexpected error occurred. Please try again later.');
        return res.redirect('/admin/login');
    }
}

export async function forgotPassword(req: express.Request, res: express.Response) {
    res.render("auth/forgot-password", {
        title: 'Auth | Forgot Password',
        layout: 'layouts/auth',
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function handleForgotPassword(req: express.Request, res: express.Response) {
    const schema = Joi.object({
        email: Joi.string().email().required().messages({
            "string.empty": "Please enter your email address",
            "string.email": "Please enter a valid email address",
            "any.required": "Email address is required"
        })
    });

    try {
        await schema.validateAsync(req.body, { abortEarly: false });

        const user: any = await UserModel.findOne({ email: req.body?.email.toLowerCase().trim() });
        if (!user) {
            // Security best practice: always show same response
            req.flash("success", "If an account with that email exists, a password reset link has been sent.");
            return res.redirect("/admin/forgot-password");
        }

        // Generate secure token
        const token = crypto.randomBytes(32).toString("hex");
        const tokenHash = await bcrypt.hash(token, 12);

        user.resetPasswordToken = tokenHash;
        user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
        await user.save();

        // Configure transporter (matching your PHP config)
        const transporter = nodemailer.createTransport({
            host: "mail.ehostingguru.com",
            port: 465,
            secure: true, // SSL
            auth: {
                user: "noreply@ehostingguru.com",
                pass: "b&vBH^ynlZ!x"
            },
            tls: { rejectUnauthorized: false },
            logger: true,  // logs to console
            debug: true    // show SMTP traffic
        });

        const resetLink = `${req.protocol}://${req.get("host")}/admin/reset-password/${token}`;
        try {
            const info = await transporter.sendMail({
                from: "noreply@ehostingguru.com",
                to: user.email,
                subject: "Password Reset Request",
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h3 style="color: #333;">Password Reset Request</h3>
                        <p>You requested to reset your password for your admin account.</p>
                        <p>Click the link below to reset your password:</p>
                        <p style="margin: 20px 0;">
                            <a href="${resetLink}" 
                               style="background-color: #007bff; color: white; padding: 10px 20px; 
                                      text-decoration: none; border-radius: 5px; display: inline-block;">
                                Reset Password
                            </a>
                        </p>
                        <p>Or copy and paste this link in your browser:</p>
                        <p style="word-break: break-all; color: #666;">${resetLink}</p>
                        <p style="color: #999; font-size: 12px;">
                            This link will expire in 1 hour. If you didn't request this, please ignore this email.
                        </p>
                    </div>
                `,
                text: `Password Reset Request\n\n
                You requested to reset your password. Click this link to reset it:\n
                ${resetLink}\n\n
                This link expires in 1 hour. If you didn't request this, please ignore this email.`
            });
            
            req.flash("success", "Password reset link sent! Please check your email.");
            return res.redirect("/admin/forgot-password");

        } catch (emailError) {
            console.error("Email sending failed:", emailError);
            // cleanup token if email fails
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;
            await user.save();

            req.flash("error", "Failed to send email. Please try again later.");
            return res.redirect("/admin/forgot-password");
        }

    } catch (e: any) {
        if (e instanceof Joi.ValidationError) {
            const errors: any = {};
            e.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', "");
                }
            });
            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect("/admin/forgot-password");
        }

        console.error("Unexpected error in forgot password:", e);
        req.flash("error", "An unexpected error occurred. Please try again later.");
        return res.redirect("/admin/forgot-password");
    }
}

export async function resetPassword(req: express.Request, res: express.Response) {
    const { token } = req.params;

    const user: any = await UserModel.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() } // not expired
    });

    if (!user) {
        req.flash('error', 'Password reset token is invalid or has expired.');
        return res.redirect('/admin/forgot-password');
    }
}

export async function handleResetPassword(req: express.Request, res: express.Response) {
}

export async function profile(req: express.Request, res: express.Response) {
    let userData = req.session.userData;

    let user = await UserModel.findOne({
        _id: userData._id
    });

    if (!user) {
        req.flash('error', 'User not found. Please log in again.');
        return res.redirect('/admin/login');
    }

    res.render("auth/profile", {
        title: 'Profile',
        layout: 'layouts/main',
        user: user,
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function updateProfile(req: express.Request, res: express.Response) {
    const schema = Joi.object({
        name: Joi.string().required().messages({
            'string.empty': 'Name is required',
            'any.required': 'Name is required'
        }),
        email: Joi.string().email().required().messages({
            'string.empty': 'Email is required',
            'string.email': 'Please enter a valid email address',
            'any.required': 'Email is required'
        }),
        mobile: Joi.string().required().messages({
            'string.empty': 'Mobile number is required',
            'any.required': 'Mobile number is required'
        })
    });

    try {
        // Validate request body
        await schema.validateAsync(req.body, { abortEarly: false });

        let userData = req.session.userData;
        let user = await UserModel.findOne({ _id: userData._id });

        if (!user) {
            req.flash('error', 'User not found. Please log in again.');
            return res.redirect('/admin/profile');
        }

        // Check if email is already taken by another user
        if (req.body.email !== user.email) {
            const existingUser = await UserModel.findOne({
                email: req.body.email,
                _id: { $ne: userData._id }
            });

            if (existingUser) {
                req.session.oldInput = req.body;
                req.flash('error', 'Email is already taken by another user.');
                return res.redirect('/admin/profile');
            }
        }


        let imageName: string | null | undefined = user.image;
        if (req.file) {
            if (user.image) {
                unlinkFile(user.image);
            }
            const { uploadToImageKit } = await import('../helpers/imagekitUploadHelper.ts');
            imageName = await uploadToImageKit(req.file.path, req.file.filename);
        }

        const updatedUser = await UserModel.findOneAndUpdate(
            { _id: userData._id },
            {
                name: req.body.name,
                email: req.body.email,
                mobile: req.body.mobile,
                image: imageName
            },
            { new: true }
        );

        if (!updatedUser) {
            req.flash('error', 'Failed to update profile. Please try again.');
            return res.redirect('/admin/profile');
        }

        // Update session data
        req.session.userData = updatedUser;
        req.flash('success', 'Profile updated successfully.');
        return res.redirect('/admin/profile');

    } catch (e) {
        if (e instanceof Joi.ValidationError) {
            const errors: any = {};
            e.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', '');
                }
            });

            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect('/admin/profile');
        }

        // For unexpected errors
        console.error(e);
        req.flash('error', 'An unexpected error occurred while updating your profile. Please try again later.');
        return res.redirect('/admin/profile');
    }
}

export async function changePassword(req: express.Request, res: express.Response) {
    res.render("auth/change-password", {
        title: 'Change Password',
        layout: 'layouts/main',
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function updatePassword(req: express.Request, res: express.Response) {
    const schema = Joi.object({
        current_password: Joi.string()
            .required()
            .messages({
                "string.empty": "Current password is required",
                'any.required': 'Current password is required'
            }),

        new_password: Joi.string()
            .min(8)
            .max(32)
            .required()
            .messages({
                "string.empty": "New password is required",
                "any.required": "New Password is required",
                "string.min": "New password must be at least 8 characters",
                "string.max": "New password must not exceed 32 characters"
            }),

        confirm_password: Joi.any()
            .equal(Joi.ref("new_password"))
            .required()
            .messages({
                "any.only": "Confirm password must match new password",
                "any.required": "Confirm password is required"
            })
    });

    try {
        // Validate request body
        const value = await schema.validateAsync(req.body, { abortEarly: false });

        let userData = req.session.userData;
        let user = await UserModel.findOne({ _id: userData._id });

        if (!user) {
            req.flash('error', 'User not found. Please log in again.');
            return res.redirect('/admin/change-password');
        }

        const validPassword = await bcrypt.compare(value.current_password, user.password);
        if (!validPassword) {
            req.session.oldInput = req.body;
            req.flash('error', 'Current password is incorrect.');
            return res.redirect('/admin/change-password');
        }

        // Check if new password is same as current password
        const isSamePassword = await bcrypt.compare(value.new_password, user.password);
        if (isSamePassword) {
            req.session.oldInput = req.body;
            req.flash('error', 'New password cannot be the same as your current password.');
            return res.redirect('/admin/change-password');
        }

        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(value.new_password, saltRounds);

        const updatedUser = await UserModel.findOneAndUpdate(
            { _id: userData._id },
            { password: hashedPassword },
            { new: true }
        );

        if (!updatedUser) {
            req.flash("error", "Failed to change password. Please try again.");
            return res.redirect("/admin/change-password");
        }

        // Update session data if needed
        req.session.userData = updatedUser;

        // Clear old input and errors
        req.session.oldInput = null;
        req.session.errors = null;

        req.flash("success", "Password changed successfully.");
        return res.redirect("/admin/change-password");

    } catch (e: any) {
        if (e instanceof Joi.ValidationError) {
            const errors: any = {};
            e.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', '');
                }
            });

            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect('/admin/change-password');
        }

        // For unexpected errors
        console.error(e);
        req.flash('error', 'An unexpected error occurred while changing your password. Please try again later.');
        return res.redirect('/admin/change-password');
    }
}

export async function logout(req: express.Request, res: express.Response) {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
            req.flash('error', 'Failed to log out properly. Please try again.');
            return res.redirect('/admin/dashboard');
        }
        res.redirect('/admin/login');
    });
}