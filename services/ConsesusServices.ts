import FinalTierConsensus from "../models/FinalTierConsensus.ts";
import { ObjectId } from "mongodb";


export async function calculateConsensus(time_period_id: any): Promise<any> {
    const consensusData = await FinalTierConsensus.aggregate([
        { $match: { time_period_id: new ObjectId(time_period_id) } },
        { $unwind: "$players" },
        { $unwind: "$players.player_id" }
    ]);

    const consensusMap: any = consensusData.map(item => ({
        player_id: item.players.player_id.toString(),
        consensus: parseFloat(item.players.avg_rank.toFixed(2))
    }));

    return consensusMap;
}