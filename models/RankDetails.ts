import mongoose from "mongoose";
const { Schema } = mongoose;

const rankDetailsSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    time_period_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "TimePeriod",
        required: true
    },
    month: {
        type: String,
        required: false
    }, // format: YYYY-MM
    tiers: [
        {
            tierId: { type: mongoose.Schema.Types.ObjectId, ref: "Tier" },
            players: [
                {
                    playerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player" },
                    position: { type: Number, required: true } // position inside this tier
                }
            ]
        }
    ]
}, { timestamps: true });

// Use a distinct model name for rank details to avoid colliding with the `Rank` model
const RankDetailsModel = mongoose.model('RankDetails', rankDetailsSchema);
export default RankDetailsModel;

