import Joi from "joi";
import mongoose from "mongoose";

const objectId = Joi.string()
    .custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("any.invalid");
        }
        return value;
    }, "ObjectId Validation");

export const registerSchema = Joi.object({
    firstName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.base": "First name must be a string",
            "string.empty": "First name is required",
            "string.min": "First name must be at least 2 characters",
            "string.max": "First name must be at most 100 characters",
            "any.required": "First name is required",
        }),

    lastName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.base": "Last name must be a string",
            "string.empty": "Last name is required",
            "string.min": "Last name must be at least 2 characters",
            "string.max": "Last name must be at most 100 characters",
            "any.required": "Last name is required",
        }),

    username: Joi.string()
        .alphanum()
        .trim()
        .min(3)
        .max(30)
        .required()
        .messages({
            "string.base": "Username must be a string",
            "string.alphanum": "Username can only contain letters and numbers",
            "string.empty": "Username is required",
            "string.min": "Username must be at least 3 characters",
            "string.max": "Username must be at most 30 characters",
            "any.required": "Username is required",
        }),

    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.base": "Email must be a string",
            "string.empty": "Email is required",
            "string.email": "Email must be a valid email",
            "any.required": "Email is required",
        }),

    dob: Joi.date()
        .less("now")
        .required()
        .messages({
            "date.base": "Date of Birth must be a valid date",
            "date.less": "Date of Birth must be in the past",
            "date.empty": "Date of Birth is required",
            "any.required": "Date of Birth is required",
        }),

    gender: Joi.string()
        .valid("male", "female", "other")
        .required()
        .messages({
            "string.base": "Gender must be a string",
            "string.empty": "Gender is required",
            "any.required": "Gender is required",
            "any.only": "Gender must be one of 'male', 'female', or 'other'",
        }),

    city: Joi.string()
        .trim()
        .required()
        .messages({
            "string.empty": "City is required",
            "any.required": "City is required",
            "string.base": "City must be a string",
        }),

    state: Joi.string()
        .trim()
        .required()
        .messages({
            "string.empty": "State is required",
            "any.required": "State is required",
            "string.base": "State must be a string",
        }),

    zip: Joi.string()
        .trim()
        .pattern(/^[0-9]{4,10}$/)
        .required()
        .messages({
            "string.empty": "Zip is required",
            "any.required": "Zip is required",
            "string.base": "Zip must be a string",
            "string.pattern.base": "Zip must be a valid postal code (4–10 digits)",
        }),
    favoriteTeam: objectId
        .optional()
        .allow(null, "")
        .messages({
            "string.base": "Favorite Team must be a string",
            "any.invalid": "Favorite Team must be a valid Team ID",
        }),
    password: Joi.string()
        .min(6)
        .max(16)
        .pattern(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]+$/)
        .required()
        .messages({
            "string.base": "Password must be a string",
            "string.empty": "Password is required",
            "string.min": "Password must be at least 6 characters",
            "string.max": "Password must be at most 16 characters",
            "string.pattern.base": "Password must contain at least one letter and one number",
            "any.required": "Password is required",
        }),

    confirmPassword: Joi.string()
        .required()
        .valid(Joi.ref("password"))
        .messages({
            "any.only": "Confirm password must match the password",
            "string.empty": "Confirm password is required",
            "any.required": "Confirm password is required",
        }),
    frontend_base_url: Joi.string()
        .uri()
        .required()
        .messages({
            "string.base": "Frontend base URL must be a string",
            "string.empty": "Frontend base URL is required",
            "any.required": "Frontend base URL is required",
        }),
});

export const loginSchema = Joi.object({
    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.base": "Email must be a string",
            "string.empty": "Email is required",
            "string.email": "Email must be a valid email",
            "any.required": "Email is required",
        }),

    password: Joi.string().required().messages({
        "string.base": "Password must be a string",
        "string.empty": "Password is required",
        "any.required": "Password is required",
    }),
});
