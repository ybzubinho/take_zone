import express from 'express';
import ValidateAuth from '../middlewares/ValidateAuth.ts';
import { index, datatable } from '../controllers/SubmissionController.ts';

const router = express.Router();

router.get('/', ValidateAuth, index);
router.get('/datatable', ValidateAuth, datatable);

export default router;