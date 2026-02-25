import express from 'express';
import mongoose from "mongoose";
import Joi from 'joi';
import CategoryModel from '../models/Category.ts';
import FeaturedComparisonModel from '../models/FeaturedComparison.ts';
import FeaturedComparisonCommentsModel from '../models/FeaturedComparisonComments.ts';
import { generateShortCode } from '../helpers/generalHelper.ts';
import { unlinkFile } from '../helpers/uploadHelper.ts';
import { uploadToImageKit } from '../helpers/imagekitUploadHelper.ts';
import { createFeaturedComparisonSchema, updateFeaturedComparisonSchema } from '../validations/featuredComparisonValidations.ts';

export async function index(req: express.Request, res: express.Response) {
    res.render('featured-comparison/index', {
        title: 'Featured Comparisons',
    });
}

export async function datatable(req: express.Request, res: express.Response) {
    const draw = parseInt(req.query.draw as string) || 1;
    const start = parseInt(req.query.start as string) || 0;
    const length = parseInt(req.query.length as string) || 10;
    const searchValue = req.query.search && (req.query.search as any).value ? (req.query.search as any).value : '';

    const query: any = {};
    if (searchValue) {
        query.$or = [
            { title: { $regex: searchValue, $options: 'i' } },
            { 'playerA.name': { $regex: searchValue, $options: 'i' } },
            { 'playerB.name': { $regex: searchValue, $options: 'i' } },
            { 'playerC.name': { $regex: searchValue, $options: 'i' } },
            { 'playerD.name': { $regex: searchValue, $options: 'i' } }
        ];
    }

    const totalRecords = await FeaturedComparisonModel.countDocuments();
    const filteredRecords = await FeaturedComparisonModel.countDocuments(query);
    const data = await FeaturedComparisonModel.find(query)
        .sort({ createdAt: -1 })
        .skip(start)
        .limit(length)
        .lean();

    const result = data.map((item: any, idx: number) => {
        return {
            DT_RowIndex: req.query.start ? parseInt(req.query.start as string) + idx + 1 : idx + 1,
            id: item._id,
            title: item?.status == 'scheduled' ? `${item.title}<br/><span class="badge badge-pill badge-success">Scheduled At ${item.schedule_post_time}</span>` : item.title,
            subtitle: item.subtitle || '',
            playerA: { name: item.playerA?.name || '' },
            playerB: { name: item.playerB?.name || '' },
            playerC: { name: item.playerC?.name || '' },
            playerD: { name: item.playerD?.name || '' },
            totalVotes: item.totalVotes || 0,
            commentsCount: item.commentsCount || 0,
            is_active: item.is_active,
            is_featured: item.is_featured || false,
            actions: `
                <a href="/admin/featured-comparisons/edit/${item._id}" class="btn btn-sm btn-primary me-1" title="Edit"><i class="mdi mdi-pencil"></i></a>

                 <a href="/admin/featured-comparisons/view/${item._id}" class="btn btn-sm btn-info me-1" title="View"><i class="mdi mdi-eye"></i></a>

                  <a href="/admin/featured-comparisons/comments/${item._id}" class="btn btn-sm btn-warning me-1" title="Comments"><i class="mdi mdi-comment"></i></a>

                <form action="/admin/featured-comparisons/delete/${item._id}" method="POST" style="display:inline;">
                    <button type="submit" class="btn btn-sm btn-danger" title="Delete" onclick="return confirm('Are you sure you want to delete this comparison?');"><i class="mdi mdi-delete"></i></button>
                </form>
            `
        };
    });

    res.json({
        draw,
        recordsTotal: totalRecords,
        recordsFiltered: filteredRecords,
        data: result
    });
}

export async function changeStatus(req: express.Request, res: express.Response) {
    const id = req.params.id;
    const comparison = await FeaturedComparisonModel.findById(id);
    if (!comparison) {
        req.flash('error', 'Comparison not found');
        return res.redirect('/admin/featured-comparisons');
    }
    if (comparison.is_active) {
        comparison.is_active = false;
        await comparison.save();
        req.flash('success', 'Comparison unpublished');
    } else {
        comparison.is_active = true;
        await comparison.save();
        req.flash('success', 'Comparison published');
    }
    res.redirect('/admin/featured-comparisons');
}

export async function markFeatured(req: express.Request, res: express.Response) {
    const { id } = req.params;
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash("error", "Invalid comparison ID");
            return res.redirect("/admin/featured-comparisons");
        }

        const comparison = await FeaturedComparisonModel.findById(id);
        if (!comparison) {
            req.flash("error", "Comparison not found");
            return res.redirect("/admin/featured-comparisons");
        }

        if (comparison.is_featured) {
            comparison.is_featured = false;
            await comparison.save();
            req.flash("success", "Comparison unmarked as featured.");
        } else {
            if (!comparison.is_active) {
                req.flash("error", "Only published comparisons can be marked as featured.");
                return res.redirect("/admin/featured-comparisons");
            }
            await FeaturedComparisonModel.updateMany(
                { _id: { $ne: id } },
                { $set: { is_featured: false } }
            );
            comparison.is_featured = true;
            await comparison.save();
            req.flash("success", "Comparison marked as featured.");
        }

        return res.redirect("/admin/featured-comparisons");
    } catch (err) {
        console.error("Error marking featured:", err);
        req.flash("error", "Something went wrong");
        return res.redirect("/admin/featured-comparisons");
    }
}

export async function create(req: express.Request, res: express.Response) {
    const categories = await CategoryModel.find({ is_active: true }).sort({ name: 1 }).lean();

    res.render('featured-comparison/create', {
        title: 'Create Featured Comparison',
        categories,
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function store(req: express.Request, res: express.Response) {
    try {
        const validatedData = await createFeaturedComparisonSchema.validateAsync(req.body, {
            abortEarly: false
        });

        let files: { [fieldname: string]: Express.Multer.File[] } = {};
        if (req.files && !Array.isArray(req.files)) {
            files = req.files as { [fieldname: string]: Express.Multer.File[] };
        }

        // Upload images to ImageKit and get URLs
        const playerAImageUrl = files?.player_a_image?.[0]
            ? await uploadToImageKit(files.player_a_image[0].path, files.player_a_image[0].filename)
            : null;
        const playerBImageUrl = files?.player_b_image?.[0]
            ? await uploadToImageKit(files.player_b_image[0].path, files.player_b_image[0].filename)
            : null;
        const playerCImageUrl = files?.player_c_image?.[0]
            ? await uploadToImageKit(files.player_c_image[0].path, files.player_c_image[0].filename)
            : null;
        const playerDImageUrl = files?.player_d_image?.[0]
            ? await uploadToImageKit(files.player_d_image[0].path, files.player_d_image[0].filename)
            : null;

        console.log("Validated Data:", validatedData.schedule_post_time);
        
        const newComparison = new FeaturedComparisonModel({
            categoryId: validatedData.category,
            title: validatedData.title,
            subtitle: validatedData.subtitle || null,
            playerA: {
                name: validatedData.player_a,
                image: playerAImageUrl,
                shortCode: generateShortCode(validatedData.player_a),
                votes: 0
            },
            playerB: {
                name: validatedData.player_b,
                image: playerBImageUrl,
                shortCode: generateShortCode(validatedData.player_b),
                votes: 0
            },
            playerC: {
                name: validatedData.player_c || null,
                image: playerCImageUrl,
                shortCode: validatedData.player_c ? generateShortCode(validatedData.player_c) : null,
                votes: 0
            },
            playerD: {
                name: validatedData.player_d || null,
                image: playerDImageUrl,
                shortCode: validatedData.player_d ? generateShortCode(validatedData.player_d) : null,
                votes: 0
            },
            is_active: validatedData.schedule_post_time != '' ? false : validatedData.is_active,
            schedule_post_time: validatedData.schedule_post_time != '' ? validatedData.schedule_post_time : null,
            status: validatedData.schedule_post_time != '' ? 'scheduled' : 'published'
        });

        await newComparison.save();

        if( validatedData.schedule_post_time && validatedData.schedule_post_time != '') {
            // push to queue for scheduling post
            const { postQueue } = await import('../queues/postQueue.ts');
            await postQueue.add('scheduleFeaturedComparisonPost', {
                comparisonId: newComparison._id,
                scheduleTime: validatedData.schedule_post_time
            }, {
                delay: new Date(validatedData.schedule_post_time).getTime() - Date.now(),
                attempts: 3
            });
        }


        req.flash('success', 'Featured Comparison created successfully');
        res.redirect('/admin/featured-comparisons');
    } catch (error) {
        if (req.files && !Array.isArray(req.files)) {
            const files = req.files as { [fieldname: string]: Express.Multer.File[] };
            for (const key in files) {
                files[key].forEach(file => {
                    unlinkFile(file.filename).catch(err =>
                        console.error(`Failed to delete ${file.filename}:`, err)
                    );
                });
            }
        }

        if (error instanceof Joi.ValidationError) {
            const errors: any = {};
            error.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', '');
                }
            });

            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect('/admin/featured-comparisons/create');
        }

        console.error('Error creating featured comparison:', error);
        req.session.oldInput = req.body;
        req.flash('error', 'Failed to create Featured Comparison');
        res.redirect('/admin/featured-comparisons/create');
    }
}

export async function edit(req: express.Request, res: express.Response) {
    const categories = await CategoryModel.find({ is_active: true }).sort({ name: 1 }).lean();
    const id = req.params.id;
    const comparison = await FeaturedComparisonModel.findById(id).lean();
    if (!comparison) {
        req.flash('error', 'Comparison not found');
        return res.redirect('/admin/featured-comparisons');
    }

    // Format data for the form
    const formattedComparison = {
        ...comparison,
        category: comparison.categoryId,
        player_a: comparison.playerA?.name || '',
        player_b: comparison.playerB?.name || '',
        player_c: comparison.playerC?.name || '',
        player_d: comparison.playerD?.name || ''
    };

    res.render('featured-comparison/edit', {
        title: 'Edit Featured Comparison',
        categories,
        comparison: formattedComparison,
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function update(req: express.Request, res: express.Response) {
    const id = req.params.id;
    try {
        const validatedData = await updateFeaturedComparisonSchema.validateAsync(req.body, {
            abortEarly: false
        });

        const comparison = await FeaturedComparisonModel.findById(id);
        if (!comparison) {
            req.flash('error', 'Comparison not found');
            return res.redirect('/admin/featured-comparisons');
        }

        comparison.categoryId = validatedData.category;
        comparison.title = validatedData.title;
        comparison.subtitle = validatedData.subtitle || null;

        const uploadedFiles = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;

        // Upload new images to ImageKit if present
        const playerAImageUrl = uploadedFiles?.player_a_image?.[0]
            ? await uploadToImageKit(uploadedFiles.player_a_image[0].path, uploadedFiles.player_a_image[0].filename)
            : comparison.playerA?.image;
        const playerBImageUrl = uploadedFiles?.player_b_image?.[0]
            ? await uploadToImageKit(uploadedFiles.player_b_image[0].path, uploadedFiles.player_b_image[0].filename)
            : comparison.playerB?.image;
        const playerCImageUrl = uploadedFiles?.player_c_image?.[0]
            ? await uploadToImageKit(uploadedFiles.player_c_image[0].path, uploadedFiles.player_c_image[0].filename)
            : comparison.playerC?.image;
        const playerDImageUrl = uploadedFiles?.player_d_image?.[0]
            ? await uploadToImageKit(uploadedFiles.player_d_image[0].path, uploadedFiles.player_d_image[0].filename)
            : comparison.playerD?.image;

        // Update player data
        comparison.playerA = {
            name: validatedData.player_a,
            image: playerAImageUrl,
            shortCode: generateShortCode(validatedData.player_a),
            votes: comparison.playerA?.votes || 0
        };

        comparison.playerB = {
            name: validatedData.player_b,
            image: playerBImageUrl,
            shortCode: generateShortCode(validatedData.player_b),
            votes: comparison.playerB?.votes || 0
        };

        comparison.playerC = {
            name: validatedData.player_c || null,
            image: validatedData.player_c ? playerCImageUrl : comparison.playerC?.image || null,
            shortCode: validatedData.player_c ? generateShortCode(validatedData.player_c) : null,
            votes: comparison.playerC?.votes || 0
        };

        comparison.playerD = {
            name: validatedData.player_d || null,
            image: validatedData.player_d ? playerDImageUrl : comparison.playerD?.image || null,
            shortCode: validatedData.player_d ? generateShortCode(validatedData.player_d) : null,
            votes: comparison.playerD?.votes || 0
        };

        comparison.is_active = validatedData.is_active || false;

        await comparison.save();
        req.flash('success', 'Featured Comparison updated successfully');
        res.redirect('/admin/featured-comparisons');
    } catch (error) {
        if (req.files && !Array.isArray(req.files)) {
            const files = req.files as { [fieldname: string]: Express.Multer.File[] };
            for (const key in files) {
                files[key].forEach(file => {
                    unlinkFile(file.filename).catch(err =>
                        console.error(`Failed to delete ${file.filename}:`, err)
                    );
                });
            }
        }

        if (error instanceof Joi.ValidationError) {
            const errors: any = {};
            error.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', '');
                }
            });

            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect('back');
        }
        console.error('Error updating featured comparison:', error);
        req.session.oldInput = req.body;
        req.flash('error', 'Failed to update Featured Comparison');
        return res.redirect('back');
    }
}

export async function view(req: express.Request, res: express.Response) {
    const { id } = req.params;

    const comparison = await FeaturedComparisonModel.findById(id).populate("categoryId");

    if (!comparison) {
        req.flash("error", "Comparison not found");
        return res.redirect("/admin/featured-comparisons");
    }

    res.render("featured-comparison/view", {
        title: 'View Featured Comparison',
        comparison,
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function comments(req: express.Request, res: express.Response) {
    try {
        const { id } = req.params;

        const comparison = await FeaturedComparisonModel.findById(id).populate("categoryId");

        if (!comparison) {
            req.flash("error", "Comparison not found");
            return res.redirect("/admin/featured-comparisons");
        }

        const comments = await FeaturedComparisonCommentsModel.find({
            comparisonId: id,
            parentId: null
        })
            .populate("userId", "name email")
            .sort({ createdAt: -1 })
            .lean();

        const commentIds = comments.map(c => c._id);
        const replies = await FeaturedComparisonCommentsModel.find({
            parentId: { $in: commentIds }
        })
            .populate("userId", "name email")
            .sort({ createdAt: 1 })
            .lean();

        const commentsWithReplies = comments.map(comment => {
            return {
                ...comment,
                replies: replies.filter(r => String(r.parentId) === String(comment._id))
            };
        });

        res.render("featured-comparison/comments", {
            title: "Comments for Featured Comparison",
            comparison,
            comments: commentsWithReplies,
            oldInput: res.locals.oldInput || {},
            errors: res.locals.errors || {}
        });

    } catch (error) {
        req.flash("error", "Something went wrong while loading comments.");
        res.redirect("/admin/featured-comparisons");
    }
}

export async function commentDelete(req: express.Request, res: express.Response) {
    try {
        const { id } = req.params;

        const comment = await FeaturedComparisonCommentsModel.findById(id);
        if (!comment) {
            req.flash("error", "Comment not found.");
            return res.redirect("back");
        }

        const repliesCount = await FeaturedComparisonCommentsModel.countDocuments({ parentId: id });

        await FeaturedComparisonCommentsModel.deleteMany({ parentId: id });
        await FeaturedComparisonCommentsModel.findByIdAndDelete(id);

        await FeaturedComparisonModel.findByIdAndUpdate(comment.comparisonId, {
            $inc: { commentsCount: -(1 + repliesCount) }
        });

        req.flash("success", "Comment and all its replies deleted successfully.");
        return res.redirect("back");
    } catch (error) {
        req.flash("error", "Something went wrong while deleting comments.");
        return res.redirect("back");
    }
}

export async function commentReplyDelete(req: express.Request, res: express.Response) {
    try {
        const { id } = req.params;

        const reply = await FeaturedComparisonCommentsModel.findById(id);
        if (!reply || !reply.parentId) {
            req.flash("error", "Reply not found.");
            return res.redirect("back");
        }

        await FeaturedComparisonCommentsModel.findByIdAndDelete(id);

        // Decrement commentsCount by 1
        await FeaturedComparisonModel.findByIdAndUpdate(reply.comparisonId, { $inc: { commentsCount: -1 } });

        req.flash("success", "Reply deleted successfully.");
        return res.redirect("back");
    } catch (error) {
        req.flash("error", "Something went wrong while deleting reply.");
        return res.redirect("back");
    }
}

export async function destroy(req: express.Request, res: express.Response) {
    const id = req.params.id;
    await FeaturedComparisonModel.findByIdAndDelete(id);
    req.flash('success', 'Comparison deleted successfully');
    res.redirect('/admin/featured-comparisons');
}