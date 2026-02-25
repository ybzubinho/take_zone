import express from 'express';
const router = express.Router();
import ValidateAuth from '../middlewares/ValidateAuth.ts';
import { index, datatable } from '../controllers/UserController.ts';

/* GET users listing. */
router.get('/', ValidateAuth, index);
router.get('/datatable', ValidateAuth, datatable);
export default router;