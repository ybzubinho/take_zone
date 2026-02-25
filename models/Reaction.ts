import mongoose from 'mongoose';
const { Schema } = mongoose;

const reactionSchema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    class_name: {
        type: String,
        required: true,
        trim: true
    },
    imoji: {
        type: String
    }
}, { timestamps: true });

const ReactionModel = mongoose.model('Reaction', reactionSchema);

export default ReactionModel;