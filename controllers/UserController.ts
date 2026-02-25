import express from 'express';
import UserModel from '../models/User.ts';

export async function index(req: express.Request, res: express.Response) {
    res.render('user/index', {
        title: 'Users',
    });
}

export async function datatable(req: express.Request, res: express.Response) {
    const draw = parseInt(req.query.draw as string) || 0;
    const start = parseInt(req.query.start as string) || 0;
    const length = parseInt(req.query.length as string) || 10;
    const searchValue = (req.query.search as any)?.value || '';

    const query: any = { role: 'user' };
    if (searchValue) {
        query.$or = [
            { name: { $regex: searchValue, $options: 'i' } },
            { email: { $regex: searchValue, $options: 'i' } },
            { dob: { $regex: searchValue, $options: 'i' } },
            { gender: { $regex: searchValue, $options: 'i' } },
            { zip: { $regex: searchValue, $options: 'i' } },
            { city: { $regex: searchValue, $options: 'i' } },
            { state: { $regex: searchValue, $options: 'i' } },
            { favoriteTeam: { $regex: searchValue, $options: 'i' } },
        ];
    }

    const totalRecords = await UserModel.countDocuments({ role: 'user' });
    const filteredRecords = await UserModel.countDocuments(query);
    const users = await UserModel.find(query)
        .skip(start)
        .limit(length)
        .sort({ createdAt: -1 });


    const data = users.map((user: any, index: number) => ({
        id: user._id,
        slNo: start + index + 1,
        name: user.name,
        email: user.email,
        dob: user.dob ? user.dob.toISOString().split('T')[0] : '-',
        gender: user.gender || '-',
        city: user.city || '-',
        state: user.state || '-',
        zip: user.zip || '-',
        favoriteTeam: user.favoriteTeam || '-'
    }));

    res.json({
        draw,
        recordsTotal: totalRecords,
        recordsFiltered: filteredRecords,
        data
    });
}