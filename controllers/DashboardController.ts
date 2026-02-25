import express from 'express';
import UserModel from '../models/User.ts';
import FeaturedComparisonModel from '../models/FeaturedComparison.ts';

export async function index(req: express.Request, res: express.Response) {
    const usersCount = await UserModel.countDocuments({ role: 'user' });
    const activeUsersCount = await UserModel.countDocuments({ is_active: true, role: 'user' });
    const totalComparisons = await FeaturedComparisonModel.countDocuments();


    // await postQueue.add('paint', { color: 'blue' }, { delay: 5000 });


    res.render('dashboard/index', {
        title: 'Dashboard',
        usersCount,
        activeUsersCount,
        totalComparisons
    });
}