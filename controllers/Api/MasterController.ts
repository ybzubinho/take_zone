import express from 'express';
import TeamModel from '../../models/Team.ts';

export async function teamList(req: express.Request, res: express.Response) {
    try {
        const teams = await TeamModel.find({ is_active: true }).sort({ name: 1 });
        res.status(200).json({
            success: true,
            message: "Team list fetched successfully.",
            teams,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "An error occurred while fetching the team list.",
            error: (error as Error).message || error,
        });
    }
}