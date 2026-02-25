import express from 'express';

export default function redirectIfAuthenticated(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
) {
    if (req.session.userData) {
        if (req.session.userData.role === 'admin') {
            return res.redirect('/admin/dashboard');
        }
    }
    res.locals.userData = req.session.userData || {};
    next();
};