import Joi from 'joi';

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

const objectIdPattern = /^[a-fA-F0-9]{24}$/;

export const createPlayerSchema = Joi.object({
    name: Joi.string().required().messages({
        "string.empty": "Name is required",
        "string.any": "Name is required",
    }),
    image: imageValidator('image', true).messages({
        'any.required': 'Image is required',
        'any.invalid': 'Only JPG, PNG, or WEBP images are allowed for Image',
        'any.max': 'Image must be less than 2MB'
    }),
    tier: Joi.string().pattern(objectIdPattern).required().messages({
        "string.pattern.base": "Tier must be a valid ObjectId",
        "string:empty": "Please select a Tier",
        "string:any": "Please select a Tier"
    }),
    position: Joi.string().required().messages({
        "string.empty": "Position is required",
        "string.any": "Position is required",
    }),
    team: Joi.string().allow('', null).optional(),
    color_1: Joi.string().allow('', null).optional(),
    color_2: Joi.string().allow('', null).optional(),
    is_active: Joi.boolean().truthy('1').falsy('0')
});

export const updatePlayerSchema = createPlayerSchema.keys({
    image: imageValidator('image', false),
});

export const createRankSchema = Joi.object({
    time_period_id: Joi.string()
        .required(),
    tiers: Joi.array()
        .items(
            Joi.object({
                tierId: Joi.string()
                    .pattern(objectIdPattern)
                    .required()
                    .messages({
                        "string.pattern.base": "Invalid tierId format",
                        "string.empty": "Tier ID is required",
                        "any.required": "Tier ID is required"
                    }),

                players: Joi.array()
                    .items(
                        Joi.object({
                            playerId: Joi.string()
                                .pattern(objectIdPattern)
                                .required()
                                .messages({
                                    "string.pattern.base": "Invalid playerId format",
                                    "string.empty": "Player ID is required",
                                    "any.required": "Player ID is required"
                                }),

                            position: Joi.number()
                                .integer()
                                .min(1)
                                .required()
                                .messages({
                                    "number.base": "Position must be a number",
                                    "number.integer": "Position must be an integer",
                                    "number.min": "Position must be at least 1",
                                    "any.required": "Position is required"
                                })
                        })
                    )
                    .required()
                    .messages({
                        "any.required": "Players field is required"
                    })
            })
        )
        .min(1)
        .required()
        .messages({
            "array.min": "At least one tier is required",
            "any.required": "Tiers field is required"
        }),
    is_submitted: Joi.boolean().truthy('1').falsy('0').required().messages({
        "any.required": "is_submitted is required",
        "boolean.base": "is_submitted must be a boolean"
    })
});
