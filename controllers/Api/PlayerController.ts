import express from 'express';
import PlayerModel from '../../models/Players.ts';
import TierModel from '../../models/Tier.ts';
import RankModel from '../../models/Rank.ts';
import RankDetailsModel from "../../models/RankDetails.ts";
import { createRankSchema } from '../../validations/playerValidations.ts';
import { calculateConsensus } from '../../services/ConsesusServices.ts';
import TimePeriod from '../../models/TimePeriod.ts';
import FinalTierConsensus from '../../models/FinalTierConsensus.ts';
import { ObjectId } from 'mongodb';

export async function getSubmissionTimePeriods(req: express.Request, res: express.Response) {

    const rankCategoryId = '6901cf3244dca7fe6271c6dc'; // need to change later to dynamic if multiple categories are added in the database

    const now = new Date();
    // Fetch current and upcoming weekly time periods for the rank category.
    // We consider any period whose end_date is >= now (ongoing or future),
    // because weekly periods may span month boundaries (e.g. Tue -> next Tue).
    const periods = await TimePeriod.find({
        type: 'week',
        rank_category_id: rankCategoryId,
        // end_date: { $gte: now }
    })
    .sort({ start_date: 1 })
    .lean();

    if (periods.length === 0) {
        return res.json({
            status: false,
            message: "No periods found for this month",
            data: { allPeriods: [], activePeriod: null }
        });
    }

    // Find the active (current) week
    const activePeriod = periods.find(
        (p) => new Date(p.start_date) <= now && now < new Date(p.end_date)
    );

    function getTimeLeft(endDate: any): string {
        const now: any = new Date();
        const end: any = new Date(endDate);

        let diff: any = end - now; // in ms

        if (diff < 0) return "0:0:0:0"; // time passed

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        diff %= 1000 * 60 * 60 * 24;

        const hours = Math.floor(diff / (1000 * 60 * 60));
        diff %= 1000 * 60 * 60;

        const minutes = Math.floor(diff / (1000 * 60));
        diff %= 1000 * 60;

        const seconds = Math.floor(diff / 1000);

        return `${days}:${hours}:${minutes}:${seconds}`;
    }
    
    const data = {
        allPeriods: periods,
        activePeriod: activePeriod || null,
        timeLeftInActivePeriod: activePeriod ? getTimeLeft(activePeriod?.end_date) : null
    };

    res.json({
        status: true,
        message: "Submission time periods fetched successfully",
        data
    });
}

export async function prevRankings(req: express.Request, res: express.Response) {
    const rankCategoryId = '6901cf3244dca7fe6271c6dc'; // need to change later to dynamic if multiple categories are added in the database

    const now = new Date();
    const periods = await TimePeriod.findOne({
        type: 'week',
        rank_category_id: rankCategoryId,
        end_date: { $lte: now }
    })
    .sort({ end_date: -1 })
    .limit(1)
    .lean();

    if(!periods) {
        return res.json({
            status: false,
            message: "No previous ranking period found",
            data: null
        });
    }

    const pipeline: any[] = [
        { $match: { time_period_id: new ObjectId(periods._id.toString()) } },

        // Convert players array into lookup-ready docs
        { $unwind: "$players" },
        {
            $lookup: {
                from: "players",
                localField: "players.player_id",
                foreignField: "_id",
                as: "playerInfo"
            }
        },
        { $unwind: "$playerInfo" },
        {
            $group: {
                _id: "$_id",
                time_period_id: { $first: "$time_period_id" },
                tier_name: { $first: "$tier_name" },
                tier_id: { $first: "$tier_id" },
                players: {
                    $push: {
                        avg_rank: "$players.avg_rank",
                        player: "$playerInfo" // full details
                    }
                }
            }
        },
        {
          $sort: {
            tier_name: 1
          }
        }
    ];

    const prevRankings = await FinalTierConsensus.aggregate(pipeline);

    return res.json({
        status: true,
        message: "Previous ranking period fetched successfully",
        data: prevRankings
    });
}

export async function defaultPlayers(req: express.Request, res: express.Response) {
    try {        
        const userId = req.user?._id;
        const time_period_id = req.query?.time_period_id;

        const timePeriod = await TimePeriod.findById(time_period_id).exec();

        if(!timePeriod) {
            return res.status(200).json({
                status: false,
                message: 'Invalid time period id'
            });
        }
       
        const rank = await RankModel.findOne({ userId, time_period_id })
        .populate({
            path: "rankDetails",
            model: RankDetailsModel,
            populate: [
                { path: "tiers.tierId", select: "name comment" },
                { path: "tiers.players.playerId", select: "name team image teamColor1 teamColor2 is_active" }
            ],
        });

        const rankCategoryId = '6901cf3244dca7fe6271c6dc'; // need to change later to dynamic if multiple categories are added in the database

        const now = new Date();
        const periods = await TimePeriod.findOne({
            type: 'week',
            rank_category_id: rankCategoryId,
            end_date: { $lte: now }
        })
        .sort({ end_date: -1 })
        .limit(1)
        .lean();

        const consensusMap = await calculateConsensus(periods._id.toString());
        let data: any;
        let is_submitted = false;
        if(rank) {
            const details = rank.rankDetails as any;
            data = details?.tiers?.map((tier: any) => ({
                tierId: {
                    _id: tier?.tierId?._id,
                    name: tier?.tierId?.name,
                    comment: tier?.tierId?.comment,
                },
                players: tier?.players
                    ?.map((p: any) => ({
                        _id: p?.playerId?._id,
                        name: p?.playerId?.name,
                        team: p?.playerId?.team,
                        image: p?.playerId?.image,
                        teamColor1: p?.playerId?.teamColor1,
                        teamColor2: p?.playerId?.teamColor2,
                        is_active: p?.playerId?.is_active,
                        position: p?.position,
                        consensus: consensusMap.find(
                                (player) => player.player_id === p?.playerId?._id.toString()
                            )?.consensus || null
                    }))
                    .sort((a: any, b: any) => a.position - b.position),
            }));

            data.is_submitted = rank.is_submitted;
            is_submitted = rank.is_submitted;
        } else {
            const tiers = await TierModel.find({ is_active: true })
                .sort({ name: 1 })
                .lean();
            if (!tiers || tiers.length === 0) {
                return res.status(404).json({
                    status: false,
                    message: 'No active tiers found',
                    data: []
                });
            }
            data = await Promise.all(
                tiers.map(async (tier) => {
                    let players = await PlayerModel.find({ tier: tier._id, is_active: true })
                    .select("_id name team teamColor1 teamColor2 position image is_active")
                    .sort({ position: 1 })
                    .lean();

                    if(players.length !== 0) {
                        // attach consensus to each player
                        players = players.map((p) => ({
                            ...p,
                            consensus: consensusMap.find(
                                (player) => player.player_id === p._id.toString()
                            )?.consensus || null
                        }));
                    }
                    
                    return {
                        tier_id: tier._id,
                        tier_name: tier.name,
                        comment: tier.comment || "",
                        players: players
                    };
                })
            );

            data.is_submitted = false;
        }

        return res.status(200).json({
            status: true,
            message: 'Default QB players fetched successfully',
            data,
            is_submitted
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: 'Internal Server Error',
            error: (error as Error).message || error
        });
    }
}

export async function upsertRank(req: express.Request, res: express.Response) {
    try {
        const { error, value } = createRankSchema.validate(req.body, { abortEarly: false });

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

        const userId = req.user?._id;
        const { time_period_id, tiers, is_submitted } = value;

        // Check for duplicate positions / players in each tier
        for (const tier of tiers) {
            const positions = tier.players.map((p: { playerId: string; position: number }) => p.position);
            if (new Set(positions).size !== positions.length) {
                return res.status(400).json({
                    status: false,
                    message: `Duplicate player positions found in tier ${tier.tierId}`
                });
            }

            const playerIds = tier.players.map((p: { playerId: string; position: number }) => String(p.playerId));
            if (new Set(playerIds).size !== playerIds.length) {
                return res.status(400).json({
                    status: false,
                    message: `Duplicate players found in tier ${tier.tierId}`
                });
            }
        }

        // Try to find existing rank
        let rank = await RankModel.findOne({ userId, time_period_id });

        // craete the rank details every time when rank is created or updated
        const newDetails = await RankDetailsModel.create({
            userId,
            month: null,
            tiers,
            time_period_id
        });

        if (rank) {
            // Update Rank to reference new RankDetails
            rank.rankDetails = newDetails._id;
            rank.is_submitted = is_submitted;
            await rank.save();

            return res.json({
                status: true,
                message: "Ranking updated successfully",
                data: {
                    rank,
                    details: newDetails
                }
            });
        } else {
            const newRank = await RankModel.create({
                userId,
                month: null,
                time_period_id,
                rankDetails: newDetails._id,
                is_submitted: is_submitted
            });

            return res.status(201).json({
                status: true,
                message: "Ranking created successfully",
                data: {
                    rank: newRank,
                    details: newDetails
                }
            });
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Internal Server Error",
            error: (error as Error).message || error
        });
    }
}

export async function getRank(req: express.Request, res: express.Response) {
    try {
        const userId = req.user?._id;
        const { month } = req.query;
        const now = new Date();
        const currentMonth =
            (month as string) || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

        const rank = await RankModel.findOne({ userId, month: currentMonth })
            .populate({
                path: "rankDetails",
                model: RankDetailsModel,
                populate: [
                    { path: "tiers.tierId", select: "name comment" },
                    { path: "tiers.players.playerId", select: "name team image teamColor1 teamColor2 is_active" }
                ],
            });

        if (!rank) {
            return res.status(404).json({
                status: false,
                message: "No ranking found for the current month"
            });
        }

        const consensusMap = await calculateConsensus(currentMonth);
        const details = rank.rankDetails as any;

        // find unrank players: prefer players assigned to the tier named 'Unranked'
        // if the 'Unranked' tier doesn't exist, fall back to players without a tier (null/undefined)
        const unrankTier = await TierModel.findOne({ name: { $regex: '^Unranked$', $options: 'i' } }).lean();
        const unrankQuery: any = { is_active: true };
        if (unrankTier && unrankTier._id) {
            unrankQuery.tier = unrankTier._id;
        } else {
            // fallback to players with no tier set
            unrankQuery.$or = [{ tier: { $exists: false } }, { tier: null }];
        }

        const unrankPlayers = await PlayerModel.find(unrankQuery)
            .select("_id name team image teamColor1 teamColor2 is_active tier")
            .lean();

        const transformed = {
            _id: rank._id,
            userId: rank.userId,
            month: rank.month,
            is_submitted: rank.is_submitted,
            tiers: details?.tiers?.map((tier: any) => ({
                tierId: {
                    _id: tier?.tierId?._id,
                    name: tier?.tierId?.name,
                    comment: tier?.tierId?.comment,
                },
                players: tier?.players
                    ?.map((p: any) => ({
                        _id: p?.playerId?._id,
                        name: p?.playerId?.name,
                        team: p?.playerId?.team,
                        image: p?.playerId?.image,
                        teamColor1: p?.playerId?.teamColor1,
                        teamColor2: p?.playerId?.teamColor2,
                        is_active: p?.playerId?.is_active,
                        position: p?.position,
                        consensus: consensusMap[p?.playerId?._id?.toString()] ?? null,
                    }))
                    .sort((a: any, b: any) => a.position - b.position),
            })),
            unrankPlayers: unrankPlayers,
            createdAt: rank.createdAt,
            updatedAt: rank.updatedAt
        };

        return res.json({
            status: true,
            message: "Ranking fetched successfully",
            data: transformed,
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Internal Server Error",
            error: (error as Error).message || error
        });
    }
}

export async function getConsensusPlayers(req: express.Request, res: express.Response) {
    try {
        const { month } = req.query;
        const now = new Date();
        const currentMonth =
            (month as string) || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

        // Fetch all user ranks for this month
        const ranks = await RankModel.find({ month: currentMonth, is_submitted: true })
            .populate({
                path: "rankDetails",
                model: RankDetailsModel,
                populate: [
                    { path: "tiers.tierId", select: "name comment" },
                    { path: "tiers.players.playerId", select: "name team image teamColor is_active" }
                ]
            });

        if (!ranks.length) {
            return res.status(404).json({
                status: false,
                message: "No rankings found for this month"
            });
        }

        // Collect tier votes for each player
        const playerStats: Record<
            string,
            { player: any; tierVotes: Record<string, number> }
        > = {};

        ranks.forEach(rank => {
            const details = (rank as any).rankDetails;
            if (!details || !details.tiers) return;

            details.tiers.forEach((tier: any) => {
                tier.players.forEach((p: any) => {
                    const playerId = p.playerId?._id?.toString();
                    if (!playerId) return;

                    if (!playerStats[playerId]) {
                        playerStats[playerId] = { player: p.playerId, tierVotes: {} };
                    }

                    const tierId = tier.tierId?._id?.toString();
                    if (tierId) {
                        playerStats[playerId].tierVotes[tierId] =
                            (playerStats[playerId].tierVotes[tierId] || 0) + 1;
                    }
                });
            });
        });

        // Compute consensus (average positions)
        const consensusMap = await calculateConsensus(currentMonth);

        // Decide majority tier for each player
        const playerAssignments: Record<string, { tierId: string; consensus: number | null; player: any }> = {};
        for (const playerId in playerStats) {
            const stats = playerStats[playerId];
            const tierId = Object.entries(stats.tierVotes)
                .sort((a, b) => b[1] - a[1])[0][0]; // pick majority voted tier

            playerAssignments[playerId] = {
                tierId,
                consensus: consensusMap[playerId] ?? null,
                player: stats.player,
            };
        }

        // Build tiers map from master
        const sampleDetails = ranks[0].rankDetails as any;
        const tiersMap: Record<string, { _id: string; name: string; comment: string; players: any[] }> = {};
        sampleDetails.tiers.forEach((tier: any) => {
            if (!tier?.tierId?._id) return;
            tiersMap[tier.tierId._id.toString()] = {
                _id: tier.tierId._id.toString(),
                name: tier.tierId.name,
                comment: tier.tierId.comment,
                players: [],
            };
        });

        // Assign players to their majority tier
        for (const playerId in playerAssignments) {
            const { tierId, consensus, player } = playerAssignments[playerId];
            if (!tiersMap[tierId]) continue;

            tiersMap[tierId].players.push({
                _id: player._id,
                name: player.name,
                team: player.team,
                image: player.image,
                teamColor: player.teamColor,
                is_active: player.is_active,
                consensus
            });
        }

        // Sort players by consensus **and assign global unique positions**
        let globalPosition = 1;
        const tiers = Object.values(tiersMap).map(tier => {
            const sortedPlayers = tier.players.sort((a, b) => {
                if (a.consensus !== null && b.consensus !== null) return a.consensus - b.consensus;
                return 0;
            });

            sortedPlayers.forEach(p => {
                p.position = globalPosition;
                globalPosition++;
            });

            return {
                tierId: { _id: tier._id, name: tier.name, comment: tier.comment },
                players: sortedPlayers,
            };
        });

        return res.json({
            status: true,
            message: "Consensus players fetched successfully",
            data: { month: currentMonth, tiers }
        });

    } catch (error) {
        return res.status(500).json({
            status: false,
            message: "Internal Server Error",
            error: (error as Error).message || error
        });
    }
}
