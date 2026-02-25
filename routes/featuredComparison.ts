import express from 'express';
const router = express.Router();
import {
    index,
    create,
    store,
    datatable,
    changeStatus,
    markFeatured,
    edit,
    update,
    view,
    comments,
    commentDelete,
    commentReplyDelete,
    destroy,
} from '../controllers/FeaturedComparisonController.ts';
import ValidateAuth from '../middlewares/ValidateAuth.ts';
import upload from '../helpers/uploadHelper.ts';

const featuredComparisonUpload = upload.fields([
    { name: 'player_a_image', maxCount: 1 },
    { name: 'player_b_image', maxCount: 1 },
    { name: 'player_c_image', maxCount: 1 },
    { name: 'player_d_image', maxCount: 1 }
]);

router.get('/', ValidateAuth, index);
router.get('/datatable', ValidateAuth, datatable);
router.get('/change-status/:id', ValidateAuth, changeStatus);
router.get('/mark-featured/:id', ValidateAuth, markFeatured);
router.get('/create', ValidateAuth, create);
router.post('/store', ValidateAuth, featuredComparisonUpload, store);
router.get('/edit/:id', ValidateAuth, edit);
router.post('/update/:id', ValidateAuth, featuredComparisonUpload, update);
router.get('/view/:id', ValidateAuth, view);
router.get('/comments/:id', ValidateAuth, comments);
router.get('/comments/delete/:id', ValidateAuth, commentDelete);
router.get('/comments/reply/delete/:id', ValidateAuth, commentReplyDelete);
router.post('/delete/:id', ValidateAuth, destroy);

export default router;
