import express from 'express';
import Joi from 'joi';
import { unlinkFile } from '../helpers/uploadHelper.ts';
import { uploadToImageKit } from '../helpers/imagekitUploadHelper.ts';
import TierModel from '../models/Tier.ts';
import PlayerModel from '../models/Players.ts';
import { createPlayerSchema, updatePlayerSchema } from '../validations/playerValidations.ts';
import RankCategoryModel from '../models/RankCategory.ts';

export async function index(req: express.Request, res: express.Response) {

    // check if rank category is published or not
    const category = await RankCategoryModel.findOne({ name: 'NFL QB Tiers' }).lean();

    res.render('player/index', {
        title: 'QB Players',
        category: category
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
            { name: { $regex: searchValue, $options: 'i' } },
            { team: { $regex: searchValue, $options: 'i' } },
            { "tier.name": { $regex: searchValue, $options: "i" } },
        ];
    }

    const totalRecords = await PlayerModel.countDocuments();
    const filteredRecords = await PlayerModel.countDocuments(query);
    const data = await PlayerModel.find(query)
        .populate("tier", "name comment")
        .sort({ createdAt: -1 })
        .skip(start)
        .limit(length)
        .lean();

    const result = data.map((item: any, idx: number) => {
        const statusBadge = item.is_active
            ? `<span class="badge bg-success">Active</span>`
            : `<span class="badge bg-danger">Inactive</span>`;

        const tierName = item.tier
            ? `${item.tier.name}${item.tier.comment ? " (" + item.tier.comment + ")" : ""}`
            : "-";

        const imagePreview = item.image
            ? `<img src="${item.image}" alt="${item.name}" width="60" height="60" style="border-radius:50%;">`
            : `<span class="text-muted">No Image</span>`;

        
        let teamColorHtml =  (item?.teamColor1 && item?.teamColor2) ? `<button style="border:none; width:15px; height:15px; border-radius: 50px; background-color: ${item.teamColor1}"></button><button style="margin-left:6px; border:none; width:15px; height:15px; border-radius: 50px; background-color: ${item.teamColor2}"></button>` : '--';

        return {
            DT_RowIndex: req.query.start ? parseInt(req.query.start as string) + idx + 1 : idx + 1,
            id: item._id,
            name: item.name,
            team: item.team || '-',
            team_color: teamColorHtml,
            tier: tierName,
            position: item.position,
            status: statusBadge,
            image: imagePreview,
            actions: `
                <a href="/admin/players/edit/${item._id}" class="btn btn-sm btn-primary me-1" title="Edit"><i class="mdi mdi-pencil"></i></a>

                <form action="/admin/players/delete/${item._id}" method="POST" style="display:inline;">
                    <button type="submit" class="btn btn-sm btn-danger" title="Delete" onclick="return confirm('Are you sure you want to delete this player?');"><i class="mdi mdi-delete"></i></button>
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

export async function create(req: express.Request, res: express.Response) {
    const tiers = await TierModel.find({ is_active: true }).sort({ name: 1 }).lean();
    const category = await RankCategoryModel.findOne({ name: 'NFL QB Tiers' }).lean();
    res.render('player/create', {
        title: 'Create QB Players',
        tiers,
        category,
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function store(req: express.Request, res: express.Response) {
    try {
        const validatedData = await createPlayerSchema.validateAsync(req.body, {
            abortEarly: false
        });

        const exists = await PlayerModel.findOne({
            tier: validatedData.tier,
            position: validatedData.position
        });

        if (exists) {
            req.flash('error', `A player with position "${validatedData.position}" already exists in this tier.`);
            req.session.oldInput = req.body;
            return res.redirect('/admin/players/create');
        }

        let imageName: string | null | undefined = null;
        if (req.file) {
            imageName = await uploadToImageKit(req.file.path, req.file.filename);
        }

        const newPlayer = new PlayerModel({
            name: validatedData.name,
            image: imageName,
            team: validatedData.team,
            // teamColor: validatedData.color,
            teamColor1: validatedData.color_1,
            teamColor2: validatedData.color_2,
            tier: validatedData.tier,
            position: validatedData.position,
            is_active: validatedData.is_active
        });

        await newPlayer.save();
        req.flash('success', 'QB Player created successfully');
        res.redirect('/admin/players');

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
            return res.redirect('/admin/players/create');
        }

        console.error('Error creating QB Player:', error);
        req.session.oldInput = req.body;
        req.flash('error', 'Failed to create QB Player');
        res.redirect('/admin/players/create');
    }
}

export async function edit(req: express.Request, res: express.Response) {
    const tiers = await TierModel.find({ is_active: true }).sort({ name: 1 }).lean();
    const id = req.params.id;
    const player = await PlayerModel.findById(id).lean();
    const category = await RankCategoryModel.findOne({ name: 'NFL QB Tiers' }).lean();
    if (!player) {
        req.flash('error', 'QB Player not found');
        return res.redirect('/admin/players');
    }

    res.render('player/edit', {
        title: 'Edit QB Player',
        tiers,
        category,
        player: player,
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function update(req: express.Request, res: express.Response) {
    const id = req.params.id;
    let player = await PlayerModel.findOne({ _id: id });

    if (!player) {
        req.flash('error', 'Player not found.');
        return res.redirect('/admin/players');
    }

    try {
        const validatedData = await updatePlayerSchema.validateAsync(req.body, {
            abortEarly: false
        });

        const exists = await PlayerModel.findOne({
            tier: validatedData.tier,
            position: validatedData.position,
            _id: { $ne: id } // exclude current player
        });

        if (exists) {
            req.flash('error', `A player with position "${validatedData.position}" already exists in this tier.`);
            req.session.oldInput = req.body;
            return res.redirect('back');
        }

        let imageName: string | null | undefined = player.image;
        if (req.file) {
            imageName = await uploadToImageKit(req.file.path, req.file.filename);
        }

        await PlayerModel.findOneAndUpdate(
            { _id: id },
            {
                name: validatedData.name,
                image: imageName,
                team: validatedData.team,
                // teamColor: validatedData.color,
                teamColor1: validatedData.color_1,
                teamColor2: validatedData.color_2,
                tier: validatedData.tier,
                position: validatedData.position,
                is_active: validatedData.is_active
            },
            { new: true }
        );

        req.flash('success', 'QB Player updated successfully.');
        return res.redirect('/admin/players');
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
        console.error('Error updating qb player:', error);
        req.session.oldInput = req.body;
        req.flash('error', 'Failed to update QB Player');
        return res.redirect('back');
    }
}

export async function destroy(req: express.Request, res: express.Response) {
    const id = req.params.id;
    await PlayerModel.findByIdAndDelete(id);
    req.flash('success', 'QB Player deleted successfully');
    res.redirect('/admin/players');
}