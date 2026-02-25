import mongoose from "mongoose";

const TierConsensusSchema = new mongoose.Schema(
  {
    time_period_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "TimePeriod"
    },

    tier_name: {
      type: String,
      required: true
    },

    tier_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Tier"
    },

    players: [
      {
        player_id: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: "Player"
        },
        avg_rank: {
          type: Number,
          required: true
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

export default mongoose.model("FinalTierConsensus", TierConsensusSchema);