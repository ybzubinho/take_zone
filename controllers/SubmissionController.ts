import express from 'express';
import RankModel from '../models/Rank.ts';
import TimePeriod from '../models/TimePeriod.ts';

export async function index(req: express.Request, res: express.Response) {

    const timePeriods = await TimePeriod
    .find({rank_category_id: '6901cf3244dca7fe6271c6dc'})
    .sort({ createdAt: 1 })
    .lean();
    
    // find what is current period

    const currentPeriod = await TimePeriod
    .findOne({
        start_date: { $lte: new Date() },
        end_date: { $gte: new Date() },
        rank_category_id: '6901cf3244dca7fe6271c6dc'
    })
    .lean();

    res.render('submission/index', {
        title: 'Submissions List',
        timePeriods,
        currentPeriod
    });
}

export async function datatable(req: express.Request, res: express.Response) {
    const draw = parseInt(req.query.draw as string) || 1;
    const start = parseInt(req.query.start as string) || 0;
    const length = parseInt(req.query.length as string) || 10;
    const searchValue = req.query.search && (req.query.search as any).value ? (req.query.search as any).value : '';

    const query: any = {
        time_period_id: req.query.time_period_id
    };
  
    const totalRecords = await RankModel.countDocuments();
    const filteredRecords = await RankModel.countDocuments(query);
    const data = await RankModel.find(query)
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .skip(start)
        .limit(length)
        .lean();

    const result = data.map((item: any, idx: number) => {
        return {
            DT_RowIndex: req.query.start ? parseInt(req.query.start as string) + idx + 1 : idx + 1,
            id: item._id,
            user_name: item.userId.name,
            user_email: item.userId.email,
            month: item.month,
            is_submitted: item.is_submitted ? 'Yes' : 'No',
            total_tiers: 5,
            sent_at: item.createdAt ? new Date(item.createdAt).toLocaleString() : 'N/A',
            updated_at: new Date(item.updatedAt).toLocaleString()
        };
    });

    res.json({
        draw,
        recordsTotal: totalRecords,
        recordsFiltered: filteredRecords,
        data: result
    });
}