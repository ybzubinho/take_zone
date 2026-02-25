import express from 'express';

import {
    login,
    handleLogin,
    forgotPassword,
    handleForgotPassword,
    resetPassword,
    handleResetPassword,
    logout,
    root
} from "../controllers/AuthController.ts";
import ValidateAuth from '../middlewares/ValidateAuth.ts';
import redirectIfAuthenticated from '../middlewares/authMiddleware.ts';

const router = express.Router();

router.get("/", root);
router.get("/login", redirectIfAuthenticated, login);
router.post("/authenticate", handleLogin);

router.get("/forgot-password", forgotPassword);
router.post("/handle-forgot-password", handleForgotPassword);

router.get('/admin/reset-password/:token', resetPassword);
router.post('/admin/reset-password/:token', handleResetPassword);

router.get("/logout", ValidateAuth, logout)

export default router;