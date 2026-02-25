import express from 'express';
import ValidateAuth from '../middlewares/ValidateAuth.ts';
import { index, datatable, create, store, edit, update, destroy } from '../controllers/TeamController.ts';

const router = express.Router();

router.get('/', ValidateAuth, index);
router.get('/datatable', ValidateAuth, datatable);
router.get('/create', ValidateAuth, create);
router.post('/store', ValidateAuth, store);
router.get('/edit/:id', ValidateAuth, edit);
router.post('/update/:id', ValidateAuth, update);
router.post('/delete/:id', ValidateAuth, destroy);

export default router;