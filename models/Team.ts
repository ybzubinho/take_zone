import mongoose from "mongoose";
const { Schema } = mongoose;

const teamSchema = new Schema(
    {
        team_name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        is_active: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

const TeamModel = mongoose.model("Team", teamSchema);
export default TeamModel;