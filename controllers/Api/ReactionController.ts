import express, { request } from 'express';
import Joi from "joi";
import ReactionModel from '../../models/Reaction.ts';
import FeaturedComparisonCommentReactionModel from '../../models/FeaturedComparisonCommentReaction.ts';
import FeaturedComparisonReactionModel from '../../models/FeaturedComparisonReaction.ts';
import FeaturedComparisonCommentsModel from '../../models/FeaturedComparisonComments.ts';
import mongoose from 'mongoose';

export async function reactions(req: express.Request, res: express.Response) {
    const reactions = await ReactionModel.find().lean();

    res.json({
        status: true,
        message: "Reactions fetched successfully",
        data: reactions
    });
}

export async function get_total_comments(req: express.Request, res: express.Response) {
    const comparisonId = req.query?.comparisonId;

    const totalCounts = await FeaturedComparisonCommentsModel.countDocuments({
        comparisonId: comparisonId
    })

    res.json({
        status: true,
        message: "Total comment count fetched successfully",
        data: {
            totalComments: totalCounts
        }
    });
}


export async function add_comment_reaction(req: express.Request, res: express.Response) {

    try {
        const validator = Joi.object({
            reaction_id: Joi.required()
            .messages({
                "any.required": "reaction_id required",
            }),
            comment_id: Joi.required().messages({
                "any.required": "comment_id is required"
            })
        });
        
        const { error, value } = validator.validate(req.body, { abortEarly: false });
        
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

        const {comment_id, reaction_id } = req.body;

        const existingReaction = await FeaturedComparisonCommentReactionModel.findOne({ 
            commentId: comment_id,
            userId: req.user?._id
        });

        if (existingReaction) {
            if (existingReaction.reaction_id.toString() === reaction_id) {
                await existingReaction.deleteOne();
                return res.json({ message: 'Reaction removed successfully' });
            }

            // Otherwise, update with new reaction
            existingReaction.reaction_id = reaction_id;
            await existingReaction.save();
        } else {
            await FeaturedComparisonCommentReactionModel.create({
                reaction_id: reaction_id,
                commentId: comment_id,
                userId: req.user?._id
            });
        }

        return res.status(200).json({
            status: true,
            message: `Comment reacted successfully`
        });
    } catch( e ) {
        return res.status(500).json({
            status: true,
            message: `Server error`
        });
    }
}

export async function add_comparision_reactions(req: express.Request, res: express.Response) {

    try {
        const validator = Joi.object({
            reaction_id: Joi.required().messages({
                "any.required": "reaction_id required",
            }),
            featured_com_id: Joi.required().messages({
                "any.required": "featured_com_id is required"
            })
        });
        
        const { error, value } = validator.validate(req.body, { abortEarly: false });
        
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

        const {featured_com_id, reaction_id } = req.body;

        const existingReaction = await FeaturedComparisonReactionModel.findOne({ 
            featured_com_id: featured_com_id,
            userId: req.user?._id
        });

        if( existingReaction ) {
            if (existingReaction.reaction_id.toString() === reaction_id) {
                await existingReaction.deleteOne();
                return res.json({ message: 'Reaction removed successfully' });
            }

            // Otherwise, update with new reaction
            existingReaction.reaction_id = reaction_id;
            await existingReaction.save();
        } else {
            await FeaturedComparisonReactionModel.create({
                reaction_id: reaction_id,
                featured_com_id: featured_com_id,
                userId: req.user?._id
            });
        }

        return res.status(200).json({
            status: true,
            message: `Comparision reacted successfully`
        });
    } catch( e ) {
        return res.status(500).json({
            status: true,
            message: `Server error`
        });
    }
}

export async function get_comment_reaction_agg(req: express.Request, res: express.Response) {
    
    const commentId = new mongoose.Types.ObjectId(req.query.commentId);

    const result = await ReactionModel.aggregate([
        {
            $lookup: {
                from: 'featuredcomparisoncommentreactions', // collection name in MongoDB (lowercase plural)
                let: { reactionId: '$_id' },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ['$reaction_id', '$$reactionId'] },
                                    { $eq: ['$commentId', commentId] }
                                ]
                            }
                        }
                    }
                ],
                as: 'reactions_used'
            }
        },
        {            $project: {
                _id: 1,
                name: 1,
                imoji: 1,
                count: { $size: '$reactions_used' } // total count for this reaction
            }
        }
    ]);

    return res.status(200).json({
        status: true,
        message: `Comparision reaction aggregation recived successfully`,
        data: result
    });

}


export async function get_com_reaction_agg(req: express.Request, res: express.Response) {

    const featuredComId = new mongoose.Types.ObjectId(req.query.comparisonId);

    const result = await ReactionModel.aggregate([
        {
            $lookup: {
                from: 'featuredcomparisonreactions', // collection name in MongoDB (lowercase plural)
                let: { reactionId: '$_id' },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ['$reaction_id', '$$reactionId'] },
                                    { $eq: ['$featured_com_id', featuredComId] }
                                ]
                            }
                        }
                    }
                ],
                as: 'reactions_used'
            }
        },
        {
            $project: {
                _id: 1,
                name: 1,
                imoji: 1,
                count: { $size: '$reactions_used' } // total count for this reaction
            }
        }
    ]);

    return res.status(200).json({
        status: true,
        message: `Comparision reaction aggregation recived successfully`,
        data: result
    });
}