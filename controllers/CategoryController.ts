import express from 'express';
import Joi from 'joi';
import RankCategoryModel from '../models/RankCategory.ts';

export const createCategorySchema = Joi.object({
    name: Joi.string().required().messages({
        "string.empty": "Name is required",
        "string.any": "Name is required",
    }),
    is_active: Joi.boolean().truthy('1').falsy('0')
});

export async function index(req: express.Request, res: express.Response) {
    res.render('category/index', {
        title: 'Rank Category',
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
        ];
    }

    const totalRecords = await RankCategoryModel.countDocuments();
    const filteredRecords = await RankCategoryModel.countDocuments(query);
    const data = await RankCategoryModel.find(query)
        .sort({ createdAt: -1 })
        .skip(start)
        .limit(length)
        .lean();

    const result = data.map((item: any, idx: number) => {
        const statusBadge = item.is_active
            ? `<span class="badge bg-success">Active</span>`
            : `<span class="badge bg-danger">Inactive</span>`;

        return {
            DT_RowIndex: req.query.start ? parseInt(req.query.start as string) + idx + 1 : idx + 1,
            id: item._id,
            name: item.name,
            status: statusBadge,
            actions: `
                <a href="/admin/rank/category/edit/${item._id}" class="btn btn-sm btn-primary me-1" title="Edit"><i class="mdi mdi-pencil"></i></a>

                <form action="/admin/rank/category/delete/${item._id}" method="POST" style="display:inline;">
                    <button type="submit" class="btn btn-sm btn-danger" title="Delete" onclick="return confirm('Are you sure you want to delete this Category?');"><i class="mdi mdi-delete"></i></button>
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
    res.render('category/create', {
        title: 'Create Rank Category',
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function store(req: express.Request, res: express.Response) {
    try {
        const validatedData = await createCategorySchema.validateAsync(req.body, {
            abortEarly: false
        });

        const exists = await RankCategoryModel.findOne({
            name: validatedData.name,
        });

        if (exists) {
            req.flash('error', `A category with this "${validatedData.name}" already exists.`);
            req.session.oldInput = req.body;
            return res.redirect('/admin/rank/category/create');
        }

        const newPlayer = new RankCategoryModel({
            name: validatedData.name,
            is_active: validatedData.is_active
        });

        await newPlayer.save();
        req.flash('success', 'Rank Category created successfully');
        res.redirect('/admin/rank/category');

    } catch (error) {
        if (error instanceof Joi.ValidationError) {
            const errors: any = {};
            error.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', '');
                }
            });

            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect('/admin/rank/category/create');
        }

        console.error('Error creating Rank Category:', error);
        req.session.oldInput = req.body;
        req.flash('error', 'Failed to create Rank Category');
        res.redirect('/admin/rank/category/create');
    }
}

export async function edit(req: express.Request, res: express.Response) {

}

export async function update(req: express.Request, res: express.Response) {

}

export async function destroy(req: express.Request, res: express.Response) {

}
