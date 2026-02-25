[
  {
    $match: {
      time_period_id: ObjectId("691c3def20f6b41850610e87"),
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
]
