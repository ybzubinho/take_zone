import Joi from "joi";

// Common image validator (optional by default)
const imageValidator = (field: string, required = false) =>
    Joi.any().custom((value, helpers) => {
        const file = helpers.state.ancestors[0].files?.[field];
        if (!file) {
            if (required) return helpers.error('any.required'); // only enforce if required
            return value; // optional
        }

        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
            return helpers.error('any.invalid');
        }
        if (file.size > 2 * 1024 * 1024) {
            return helpers.error('any.max');
        }
        return value;
    });


// ============================
// Create schema (require images)
// ============================
export const createFeaturedComparisonSchema = Joi.object({
    category: Joi.string().required().messages({
        'string.empty': 'Please select a category',
        'any.required': 'Category is required'
    }),
    title: Joi.string().trim().min(2).required().messages({
        'string.empty': 'Please enter a title',
        'string.min': 'Title must be at least 2 characters',
        'any.required': 'Title is required'
    }),
    subtitle: Joi.string().allow('', null).optional(),
    player_a: Joi.string().required().messages({
        'string.empty': 'Player A is required',
        'any.required': 'Player A is required'
    }),
    player_a_image: imageValidator('player_a_image', true).messages({
        'any.required': 'Player A image is required',
        'any.invalid': 'Only JPG, PNG, or WEBP images are allowed for Player A',
        'any.max': 'Player A image must be less than 2MB'
    }),
    player_b: Joi.string().required().disallow(Joi.ref('player_a')).messages({
        'string.empty': 'Player B is required',
        'any.required': 'Player B is required',
        'any.invalid': 'Player B must be different from Player A'
    }),
    player_b_image: imageValidator('player_b_image', true).messages({
        'any.required': 'Player B image is required',
        'any.invalid': 'Only JPG, PNG, or WEBP images are allowed for Player B',
        'any.max': 'Player B image must be less than 2MB'
    }),
    player_c: Joi.string().allow('', null).optional(),
    player_c_image: imageValidator('player_c_image', false).messages({
        'any.invalid': 'Only JPG, PNG, or WEBP images are allowed for Player C',
        'any.max': 'Player C image must be less than 2MB'
    }),
    player_d: Joi.string().allow('', null).optional(),
    player_d_image: imageValidator('player_d_image', false).messages({
        'any.invalid': 'Only JPG, PNG, or WEBP images are allowed for Player D',
        'any.max': 'Player D image must be less than 2MB'
    }),
    is_active: Joi.boolean().truthy('1').falsy('0'),
    schedule_post_time: Joi.string().allow('', null).optional()
});

// ============================
// Update schema (images optional)
// ============================
export const updateFeaturedComparisonSchema = createFeaturedComparisonSchema.keys({
    player_a_image: imageValidator('player_a_image', false),
    player_b_image: imageValidator('player_b_image', false)
});


const objectIdPattern = /^[a-fA-F0-9]{24}$/;

export const createCommentSchema = Joi.object({
    comparisonId: Joi.string().pattern(objectIdPattern).required().messages({
        "string.empty": "comparisonId is required",
        "string.pattern.base": "comparisonId must be a valid ObjectId",
    }),
    comment: Joi.string().trim().min(1).required().messages({
        "string.empty": "comment is required",
    }),
    parentId: Joi.string().pattern(objectIdPattern).allow(null, "").optional().messages({
        "string.pattern.base": "parentId must be a valid ObjectId",
    }),
});

// vote validation schema

export const createVoteSchema = Joi.object({
    comparisonId: Joi.string().pattern(objectIdPattern).required().messages({
        "string.empty": "comparisonId is required",
        "string.pattern.base": "comparisonId must be a valid ObjectId",
    }),

    votedFor: Joi.string()
        .valid("playerA", "playerB", "playerC", "playerD")
        .required()
        .messages({
            "any.only": "votedFor must be one of: playerA, playerB, playerC, playerD",
            "string.empty": "votedFor is required",
        })
});