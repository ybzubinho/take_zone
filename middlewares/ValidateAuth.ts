import express from 'express';

export default function ValidateAuth(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
) {
    // 1. Check if user is authenticated
    if (!req.session.userData) {
        req.flash('warning', 'Please log in to access this page.');
        return res.redirect('/admin/login');
    }

    // 2. Check if user has admin role
    if (req.session.userData.role !== 'admin') {
        req.session.userData = null;
        req.flash('error', 'Access denied. You do not have sufficient privileges to access this area.');
        return res.redirect('/admin/login');
    }

    // 3. Add additional security headers for admin routes
    res.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY'
    });

    res.locals.userData = req.session.userData || {};

    next();
}