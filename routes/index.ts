import express from 'express';
const router = express.Router();
import {
  index
} from '../controllers/DashboardController.ts';
import { profile, updateProfile, changePassword, updatePassword } from '../controllers/AuthController.ts';
import ValidateAuth from '../middlewares/ValidateAuth.ts';
import  upload  from '../helpers/uploadHelper.ts';


router.get('/dashboard', ValidateAuth, index);
router.get('/profile', ValidateAuth, profile);
router.post('/update-profile', ValidateAuth, upload.single('image'), updateProfile);
router.get('/change-password', ValidateAuth, changePassword);
router.post('/update-password', ValidateAuth, updatePassword);
export default router;