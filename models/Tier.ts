import mongoose from 'mongoose';
const { Schema } = mongoose;

const tierSchema = new Schema({
    name: {
        type: String,
        unique: true,
        required: true,
    },
    comment: {
        type: String,
        unique: true,
        required: true
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

const TierModel = mongoose.model('Tier', tierSchema);

export default TierModel;