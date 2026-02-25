import express from 'express';
import ValidateAuth from '../middlewares/ValidateAuth.ts';
import { index, datatable, create, store, edit, update, destroy } from '../controllers/CategoryController.ts';

const router = express.Router();
const category = express.Router();

category.get('/', ValidateAuth, index);
category.get('/datatable', ValidateAuth, datatable);
category.get('/create', ValidateAuth, create);
category.post('/store', ValidateAuth, store);
category.get('/edit/:id', ValidateAuth, edit);
category.post('/update/:id', ValidateAuth, update);
category.post('/delete/:id', ValidateAuth, destroy);

router.use('/category', category);

export default router;