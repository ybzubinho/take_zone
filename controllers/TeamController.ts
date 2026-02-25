import express from 'express';
import Joi from 'joi';
import TeamModel from '../models/Team.ts';

const createTeamSchema = Joi.object({
    team_name: Joi.string().trim().required().messages({
        'string.empty': 'Name is required',
        'any.required': 'Name is required'
    }),
    is_active: Joi.string().valid('0', '1').default('1')
});

export async function index(req: express.Request, res: express.Response) {
    res.render('team/index', {
        title: 'Teams',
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
            { team_name: { $regex: searchValue, $options: 'i' } },
        ];
    }

    const totalRecords = await TeamModel.countDocuments();
    const filteredRecords = await TeamModel.countDocuments(query);
    const data = await TeamModel.find(query)
        .skip(start)
        .limit(length)
        .sort({ createdAt: -1 })
        .lean();

    const result = data.map((item: any, idx: number) => {
        const statusBadge = item.is_active
            ? `<span class="badge bg-success">Active</span>`
            : `<span class="badge bg-danger">Inactive</span>`;

        return {
            DT_RowIndex: req.query.start ? parseInt(req.query.start as string) + idx + 1 : idx + 1,
            id: item._id,
            name: item.team_name,
            status: statusBadge,
            actions: `
                <a href="/admin/teams/edit/${item._id}" class="btn btn-sm btn-primary me-1" title="Edit"><i class="mdi mdi-pencil"></i></a>

                <form action="/admin/teams/delete/${item._id}" method="POST" style="display:inline;">
                    <button type="submit" class="btn btn-sm btn-danger" title="Delete" onclick="return confirm('Are you sure you want to delete this team?');"><i class="mdi mdi-delete"></i></button>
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
    res.render('team/create', {
        title: 'Create Team',
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function store(req: express.Request, res: express.Response) {
    try {
        const validatedData = await createTeamSchema.validateAsync(req.body, {
            abortEarly: false
        });

        const exists = await TeamModel.findOne({
            team_name: validatedData.team_name
        });

        if (exists) {
            req.flash('error', `A team with the name "${validatedData.team_name}" already exists.`);
            req.session.oldInput = req.body;
            return res.redirect('/admin/teams/create');
        }

        const isActiveBoolean = validatedData.is_active === '1';

        const newTeam = new TeamModel({
            team_name: validatedData.team_name,
            is_active: isActiveBoolean
        });

        await newTeam.save();

        req.flash('success', 'Team created successfully');
        return res.redirect('/admin/teams');

    } catch (error: any) {
        if (error instanceof Joi.ValidationError) {
            const errors: Record<string, string> = {};
            error.details.forEach((err: any) => {
                if (err?.context?.key) {
                    errors[err.context.key] = err.message.replaceAll('"', '');
                }
            });

            req.session.oldInput = req.body;
            req.session.errors = errors;
            return res.redirect('/admin/teams/create');
        }

        console.error('Error creating Team:', error);
        req.session.oldInput = req.body;
        req.flash('error', 'Failed to create Team');
        return res.redirect('/admin/teams/create');
    }
}

export async function edit(req: express.Request, res: express.Response) {
    const id = req.params.id;
    const team = await TeamModel.findById(id).lean();
    if (!team) {
        req.flash('error', 'Team not found');
        return res.redirect('/admin/teams');
    }

    res.render('team/edit', {
        title: 'Edit Team',
        team: team,
        oldInput: res.locals.oldInput || {},
        errors: res.locals.errors || {}
    });
}

export async function update(req: express.Request, res: express.Response) {
    const id = req.params.id;
    let team = await TeamModel.findOne({ _id: id });

    if (!team) {
        req.flash('error', 'Team not found.');
        return res.redirect('/admin/teams');
    }

    try {
        const validatedData = await createTeamSchema.validateAsync(req.body, {
            abortEarly: false
        });

        const exists = await TeamModel.findOne({
            team_name: validatedData.team_name,
            _id: { $ne: id }
        });

        if (exists) {
            req.flash('error', `A team with the name "${validatedData.team_name}" already exists.`);
            req.session.oldInput = req.body;
            return res.redirect('back');
        }

        await TeamModel.findOneAndUpdate(
            { _id: id },
            {
                team_name: validatedData.team_name,
                is_active: validatedData.is_active
            },
            { new: true }
        );

        req.flash('success', 'Team updated successfully.');
        return res.redirect('/admin/teams');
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
            return res.redirect('back');
        }
        console.error('Error updating team:', error);
        req.session.oldInput = req.body;
        req.flash('error', 'Failed to update Team.');
        return res.redirect('back');
    }
}

export async function destroy(req: express.Request, res: express.Response) {
    const id = req.params.id;
    await TeamModel.findByIdAndDelete(id);
    req.flash('success', 'Team deleted successfully');
    res.redirect('/admin/teams');
}