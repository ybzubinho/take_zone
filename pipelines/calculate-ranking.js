[
    {
        $match: {
            time_period_id: ObjectId(
                "691c3def20f6b41850610e87" // This is the current month id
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
]