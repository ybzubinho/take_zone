import mongoose from 'mongoose';
import slugify from 'slugify';
const { Schema } = mongoose;

const categorySchema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    description: {
        type: String,
        default: '',
    },
    slug: {
        type: String,
        unique: true,
        index: true
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

// Middleware to auto-generate slug from name before saving
categorySchema.pre('save', function (next) {
    if (this.isModified('name')) {
        this.slug = slugify(this.name, {
            lower: true,
            strict: true,
            trim: true,
            locale: 'en' 
        });
    }
    next();
});

const CategoryModel = mongoose.model('Category', categorySchema);

export default CategoryModel;