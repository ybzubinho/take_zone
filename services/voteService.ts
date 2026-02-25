import FeaturedComparisonVotesModel from "../models/FeaturedComparisonVotes.ts";
import { Types } from "mongoose";

export async function getVoteCounts(comparisonId: Types.ObjectId | string) {
    const compId = typeof comparisonId === "string" ? new Types.ObjectId(comparisonId) : comparisonId;

    const votesAgg = await FeaturedComparisonVotesModel.aggregate([
        { $match: { comparisonId: compId } },
        { $group: { _id: "$votedFor", count: { $sum: 1 } } }
    ]);

    const voteCounts: Record<string, number> = {
        playerA: 0,
        playerB: 0,
        playerC: 0,
        playerD: 0
    };

    votesAgg.forEach(v => {
        voteCounts[v._id] = v.count;
    });

    const totalVotes = Object.values(voteCounts).reduce((sum, c) => sum + c, 0);

    const votingPercent: Record<string, number> = {
        playerA: totalVotes > 0 ? Math.round((voteCounts.playerA / totalVotes) * 100) : 0,
        playerB: totalVotes > 0 ? Math.round((voteCounts.playerB / totalVotes) * 100) : 0,
        playerC: totalVotes > 0 ? Math.round((voteCounts.playerC / totalVotes) * 100) : 0,
        playerD: totalVotes > 0 ? Math.round((voteCounts.playerD / totalVotes) * 100) : 0,
    };

    return { voteCounts, totalVotes, votingPercent };
}
