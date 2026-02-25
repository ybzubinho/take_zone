import mongoose from "mongoose";
const { Schema } = mongoose;

const rankSchema = new Schema({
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
    rankDetails: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "RankDetails",
        required: true
    },
    is_submitted: { type: Boolean, default: false }
}, { timestamps: true });

const RankModel = mongoose.model('Rank', rankSchema);
export default RankModel;

