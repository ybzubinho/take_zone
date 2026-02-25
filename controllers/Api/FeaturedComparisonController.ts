import express from 'express';
import FeaturedComparisonModel from '../../models/FeaturedComparison.ts';
import FeaturedComparisonCommentsModel from '../../models/FeaturedComparisonComments.ts';
import FeaturedComparisonVotesModel from '../../models/FeaturedComparisonVotes.ts';
import { createCommentSchema, createVoteSchema } from '../../validations/featuredComparisonValidations.ts';
import FeaturedComparisonCommentReactionModel from '../../models/FeaturedComparisonCommentReaction.ts';
import { getVoteCounts } from '../../services/voteService.ts';

export async function index(req: express.Request, res: express.Response) {
    try {
        let userId: string | null = null;
        if ((req as any).user) {
            userId = (req as any).user._id.toString();
        }

        let featuredComparison = await FeaturedComparisonModel
            .findOne({
                is_active: true,
                is_featured: true
            })
            .populate('categoryId', 'name')
            .sort({ createdAt: -1 });

        if (!featuredComparison) {
            return res.status(404).json({
                status: false,
                message: 'No featured comparison found',
                data: null,
            });
        }

        const { voteCounts, totalVotes, votingPercent } = await getVoteCounts(featuredComparison._id);

        let isVoted = false;
        let votedFor = null;
        if (userId) {
            const vote = await FeaturedComparisonVotesModel.findOne({
                comparisonId: featuredComparison._id,
                userId: userId
            });
            if (vote) {
                isVoted = true;
                votedFor = vote.votedFor;
            }
        }

        return res.status(200).json({
            status: true,
            message: 'Featured comparison fetched successfully',
            data: featuredComparison,
            voteCounts,
            totalVotes,
            votingPercent,
            isVoted,
            votedFor
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: 'Internal Server Error',
            error: (error as Error).message || error,
            data: null
        });
    }
}

export async function list(req: express.Request, res: express.Response) {
    try {
        let userId: string | null = null;
        if ((req as any).user) {
            userId = (req as any).user._id.toString();
        }

        let comparisons = await FeaturedComparisonModel
            .find({
                is_active: true,
                is_featured: false
            })
            .populate("categoryId", "name")
            .sort({ createdAt: -1 })
            .lean();

        if (!comparisons || comparisons.length === 0) {
            return res.status(404).json({
                status: false,
                message: "No published comparisons found",
                data: [],
            });
        }

        const enhancedComparisons = await Promise.all(comparisons.map(async (comparison) => {
            const { voteCounts, totalVotes, votingPercent } = await getVoteCounts(comparison._id);
            let isVoted = false;
            let votedFor = null;
            if (userId) {
                const vote = await FeaturedComparisonVotesModel.findOne({
                    comparisonId: comparison._id,
                    userId: userId
                });
                if (vote) {
                    isVoted = true;
                    votedFor = vote.votedFor;
                }
            }
            return {
                ...comparison,
                voteCounts,
                totalVotes,
                votingPercent,
                isVoted,
                votedFor
            };
        }));

        return res.status(200).json({
            status: true,
            message: "Published comparisons fetched successfully",
            data: enhancedComparisons,
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Internal Server Error",
            error: (error as Error).message || error,
            data: null
        });
    }
}

export async function createComment(req: express.Request, res: express.Response) {
    try {
        const { error, value } = createCommentSchema.validate(req.body, { abortEarly: false });
        if (error) {
            return res.status(400).json({
                status: false,
                message: error.details.map(detail => detail.message).join(', '),
            });
        }

        const { comparisonId, comment, parentId } = value;

        // Check if comparison exists
        const comparison = await FeaturedComparisonModel.findById(comparisonId);
        if (!comparison) {
            return res.status(404).json({
                status: false,
                message: 'Featured comparison not found',
            });
        }

        // Create new comment
        const newComment = new FeaturedComparisonCommentsModel({
            comparisonId,
            parentId: parentId || null,
            userId: req?.user?._id,
            text: comment
        });

        // Save the new comment
        await newComment.save();

        await FeaturedComparisonModel.findByIdAndUpdate(comparisonId, {
            $inc: { commentsCount: 1 }
        });

        res.status(201).json({
            status: true,
            message: 'Comment created successfully',
            data: newComment,
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: 'Internal Server Error',
            error: (error as Error).message || error
        });
    }
}

export async function getComments(req: express.Request, res: express.Response) {
    try {
        const { comparisonId } = req.query;

        if (!comparisonId) {
            return res.status(400).json({
                status: false,
                message: 'Comparison ID is required',
            });
        }

        const comparison = await FeaturedComparisonModel.findById(comparisonId);
        if (!comparison) {
            return res.status(404).json({
                status: false,
                message: 'Featured comparison not found',
                data: null
            });
        }

        const comments = await FeaturedComparisonCommentsModel.find({ comparisonId })
            .populate('userId', 'name')
            .populate('parentId');

        let userId: string | null = null;
        if ((req as any).user) {
            userId = (req as any).user._id.toString();
        }

        const REACTION_TYPES = ['like', 'dislike', 'fire', 'trash'];

        const commentsWithReactions = await Promise.all(comments.map(async (comment) => {
            // Fetch reaction counts
            const reactions = await FeaturedComparisonCommentReactionModel.aggregate([
                { $match: { commentId: comment._id } },
                { $group: { _id: "$reaction", count: { $sum: 1 } } }
            ]);

            // Initialize reaction counts with 0
            const reactionCounts: Record<string, number> = {};
            REACTION_TYPES.forEach(type => {
                reactionCounts[type] = 0;
            });

            // Fill in actual counts
            reactions.forEach(r => {
                reactionCounts[r._id] = r.count;
            });

            // Fetch current user's reaction
            let userReaction = null;
            if (userId) {
                const found = await FeaturedComparisonCommentReactionModel.findOne({
                    commentId: comment._id,
                    userId: userId
                });
                if (found) userReaction = found.reaction;
            }

            return {
                ...comment.toObject(),
                reactions: reactionCounts,
                userReaction
            };
        }));

        // Sort comments: top 2 most liked first, rest by createdAt descending
        const sortedComments = commentsWithReactions.sort((a, b) => {
            const aLikes = a.reactions?.like || 0;
            const bLikes = b.reactions?.like || 0;

            if (aLikes !== bLikes) return bLikes - aLikes;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        // Ensure only top 2 most liked comments are at the top
        const topLiked = sortedComments.filter(c => (c.reactions?.like || 0) > 0).slice(0, 2);
        const others = sortedComments.filter(c => !topLiked.includes(c));

        const finalList = [...topLiked, ...others];

        res.status(200).json({
            status: true,
            message: 'Comments fetched successfully',
            data: finalList,
        });

    } catch (error) {
        return res.status(500).json({
            status: false,
            message: 'Internal Server Error',
            error: (error as Error).message || error,
            data: null
        });
    }
}

export async function reactComment(req: express.Request, res: express.Response) {
    try {
        const { commentId, reaction } = req.body;
        const validReactions = ['like', 'dislike', 'fire', 'trash'];

        if (!commentId || !validReactions.includes(reaction)) {
            return res.status(400).json({
                status: false,
                message: `commentId and valid reaction (${validReactions.join('/')}) are required`,
            });
        }

        const comment = await FeaturedComparisonCommentsModel.findById(commentId);
        if (!comment) {
            return res.status(404).json({
                status: false,
                message: 'Comment not found',
            });
        }

        const userId = req?.user?._id;
        const prevReaction = await FeaturedComparisonCommentReactionModel.findOne({ commentId, userId });

        const updated = await FeaturedComparisonCommentReactionModel.findOneAndUpdate(
            { commentId, userId },
            { reaction },
            { upsert: true, new: true }
        );

        const inc: any = { likes: 0, dislikes: 0, fires: 0, trashs: 0 };

        if (!prevReaction) {
            if (reaction === 'like') inc.likes = 1;
            else if (reaction === 'dislike') inc.dislikes = 1;
            else if (reaction === 'fire') inc.fires = 1;
            else if (reaction === 'trash') inc.trashs = 1;
        } else if (prevReaction.reaction !== reaction) {
            if (prevReaction.reaction === 'like') inc.likes = -1;
            else if (prevReaction.reaction === 'dislike') inc.dislikes = -1;
            else if (prevReaction.reaction === 'fire') inc.fires = -1;
            else if (prevReaction.reaction === 'trash') inc.trashs = -1;

            if (reaction === 'like') inc.likes = 1;
            else if (reaction === 'dislike') inc.dislikes = 1;
            else if (reaction === 'fire') inc.fires = 1;
            else if (reaction === 'trash') inc.trashs = 1;
        }

        // ✅ Check all reaction fields, not just likes/dislikes
        if (Object.values(inc).some(value => value !== 0)) {
            await FeaturedComparisonCommentsModel.findByIdAndUpdate(commentId, {
                $inc: inc
            });
        }

        return res.status(200).json({
            status: true,
            message: `Comment reacted with ${reaction} successfully`,
            data: updated,
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: 'Internal Server Error',
            error: (error as Error).message || error,
        });
    }
}

export async function deleteComment(req: express.Request, res: express.Response) {
    try {
        const { commentId } = req.query;
        const userId = req?.user?._id;

        const comment = await FeaturedComparisonCommentsModel.findById(commentId);
        if (!comment) {
            return res.status(404).json({
                status: false,
                message: 'Comment not found',
            });
        }

        if (comment.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                status: false,
                message: 'You can delete only your own comments.',
            });
        }

        let decrementCount = 1;

        if (!comment.parentId) {
            const repliesCount = await FeaturedComparisonCommentsModel.countDocuments({ parentId: commentId });
            await FeaturedComparisonCommentsModel.deleteMany({ parentId: commentId });
            decrementCount += repliesCount; // total to decrement in comparison
        }

        await FeaturedComparisonCommentsModel.findByIdAndDelete(commentId);

        await FeaturedComparisonModel.findByIdAndUpdate(comment.comparisonId, { $inc: { commentsCount: -decrementCount } });

        return res.status(200).json({
            status: true,
            message: 'Comment deleted successfully',
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: 'Internal Server Error',
            error: (error as Error).message || error,
        });
    }
}

export async function vote(req: express.Request, res: express.Response) {
    try {
        const { error, value } = createVoteSchema.validate(req.body, { abortEarly: false });
        if (error) {
            return res.status(400).json({
                status: false,
                message: error.details.map(detail => detail.message).join(', '),
            });
        }

        const { comparisonId, votedFor } = value;
        if (!req.user || !req.user._id) {
            return res.status(401).json({ status: false, message: "Unauthorized" });
        }
        const userId = req.user._id;

        const comparison = await FeaturedComparisonModel.findById(comparisonId);
        if (!comparison) {
            return res.status(404).json({
                status: false,
                message: 'Featured comparison not found',
            });
        }

        const existingVote = await FeaturedComparisonVotesModel.findOne({
            comparisonId,
            userId
        });

        let message = "";

        if (!existingVote) {
            // first time vote
            await FeaturedComparisonVotesModel.create({
                comparisonId,
                votedFor,
                userId
            });

            await FeaturedComparisonModel.findByIdAndUpdate(comparisonId, {
                $inc: {
                    [`${votedFor}.votes`]: 1,
                    totalVotes: 1
                },
            });

            message = "Vote recorded successfully";

        } else if (existingVote.votedFor !== votedFor) {
            // change vote -> update the document instead of delete+create
            await FeaturedComparisonVotesModel.updateOne(
                { _id: existingVote._id },
                { $set: { votedFor } }
            );

            // update both players in one atomic update
            await FeaturedComparisonModel.findByIdAndUpdate(comparisonId, {
                $inc: {
                    [`${existingVote.votedFor}.votes`]: -1,
                    [`${votedFor}.votes`]: 1
                }
            });

            // prevent going negative (extra safety)
            await FeaturedComparisonModel.updateOne(
                { _id: comparisonId, [`${existingVote.votedFor}.votes`]: { $lt: 0 } },
                { $set: { [`${existingVote.votedFor}.votes`]: 0 } }
            );

            message = "Vote changed successfully";

        } else {
            return res.status(400).json({
                status: false,
                message: "You have already voted for this player",
            });
        }

        const updatedComparison = await FeaturedComparisonModel.findById(comparisonId);

        return res.status(201).json({
            status: true,
            message,
            data: updatedComparison,
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: 'Internal Server Error',
            error: (error as Error).message || error
        });
    }
}