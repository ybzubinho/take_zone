import mongoose from 'mongoose';
const { Schema } = mongoose;

const playerSchema = new Schema({
    name: {
        type: String,
        unique: true,
        required: true,
    },
    image: {
        type: String,
        required: false,
        default: null
    },
    team: {
        type: String,
        required: false,
        default: null
    },
    teamColor: {
        type: String,
        required: false,
        default: null
    },
    teamColor1: {
        type: String,
        required: false,
        default: null
    },
    teamColor2: {
        type: String,
        required: false,
        default: null
    },
    position: {
        type: Number,
        default: null
    },
    tier: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tier"
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

const PlayerModel = mongoose.model('Player', playerSchema);

export default PlayerModel;