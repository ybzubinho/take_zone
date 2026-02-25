import connectDb from '../configs/db.ts';
import RankModel from '../models/Rank.ts';
import FinalTierConsensus from '../models/FinalTierConsensus.ts';
import { ObjectId } from 'mongodb';

async function calculateRanking(time_period_id: string) {
    await connectDb();
    // find consensus ranking for the given time_period_id
    const consensusPipeline: any[] = [
        {
            $match: {
                time_period_id: new ObjectId(
                    time_period_id
                ),
                is_submitted: true
            }
        },
        {
            $lookup: {
                from: "rankdetails", // collection name (lowercase plural)
                localField: "rankDetails",
                foreignField: "_id",
                as: "details"
            }
        },
        { $unwind: "$details" },
        { $unwind: "$details.tiers" },
        { $unwind: "$details.tiers.players" },
        {
            $group: {
                _id: "$details.tiers.players.playerId",
                avg_rank: { $avg: "$details.tiers.players.position" }
            }
        },
        {
            $project: {
                _id: 0,
                player_id: "$_id",
                avg_rank: 1
            }
        },
        { $sort: { avg_rank: 1 } }
    ];
    const consensusData = await RankModel.aggregate(consensusPipeline);

    // find tier ranking for cuurrent time_period_id
    const tierRankingPipeline: any[] = [
        {
            $match: {
                time_period_id: new ObjectId(time_period_id),
                is_submitted: true
            }
        },
        {
            $lookup: {
                from: "rankdetails",
                localField: "rankDetails",
                foreignField: "_id",
                as: "details"
            }
        },
        { $unwind: "$details" },
        { $unwind: "$details.tiers" },
        { $unwind: "$details.tiers.players" },
        {
            $group: {
                _id: {
                    tierId: "$details.tiers.tierId",
                    userId: "$userId"
                },
                playerCount: { $sum: 1 }
            }
        },
        {
            $group: {
                _id: "$_id.tierId",
                avg_player: { $avg: "$playerCount" }
            }
        },
        {
            $lookup: {
                from: "tiers",
                localField: "_id",
                foreignField: "_id",
                as: "tier"
            }
        },
        { $unwind: "$tier" },
        {
            $project: {
                _id: 0,
                tier_id: "$tier._id",
                tier_name: "$tier.name",
                avg_player: { $floor: "$avg_player" }

            }
        },

        { $sort: { tier_name: 1 } }
    ];
    const tierRankingData = await RankModel.aggregate(tierRankingPipeline);

    const finalRanking = buildTierPlayerMapping(consensusData, tierRankingData, time_period_id);

    // insert records into the db
    await FinalTierConsensus.insertMany(finalRanking);
}

function buildTierPlayerMapping(consensusData: any[], tierAverages: any[], time_period_id: string): any {
    let index = 0;

    return tierAverages.map(tier => {
        const count = tier.avg_player;

        // Take `count` players starting from current index
        const players = consensusData.slice(index, index + count);

        // Move index forward
        index += count;

        return {
            time_period_id: new ObjectId(time_period_id),
            tier_name: tier.tier_name,
            tier_id: tier.tier_id,
            players: players
        };
    });
}

calculateRanking('691c3def20f6b41850610e87')
.catch(err => console.log(err))
.finally( () => {
    console.log("Ranking calculation completed.");
    process.exit(0);
} );