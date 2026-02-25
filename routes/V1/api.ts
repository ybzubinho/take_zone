import express from 'express';
import ValidateJWT from '../../middlewares/ValidateJwt.ts';
import OptionalJWT from '../../middlewares/OptionalJWT.ts';
import { validateIdToken, getClientID, register, verifyEmail, login, getUserProfile } from '../../controllers/Api/AuthController.ts';
import { index, list, createComment, getComments, reactComment, deleteComment, vote } from '../../controllers/Api/FeaturedComparisonController.ts';
import { prevRankings, getSubmissionTimePeriods, defaultPlayers, upsertRank, getRank, getConsensusPlayers } from '../../controllers/Api/PlayerController.ts';
import { teamList } from '../../controllers/Api/MasterController.ts';
import { reactions, get_total_comments, get_com_reaction_agg, add_comment_reaction, add_comparision_reactions, get_comment_reaction_agg } from '../../controllers/Api/ReactionController.ts';

const router = express.Router();

// Auth routes
router.post('/auth/google/validate-id-token', validateIdToken);
router.get('/auth/google/client-id', getClientID);
router.post('/auth/registration', register);
router.get('/auth/verify-email', verifyEmail);
router.post('/auth/login', login);
router.get('/user/profile', ValidateJWT, getUserProfile);

// Featured Comparisons group
const featured = express.Router();
featured.get('/', OptionalJWT, index);
featured.get('/list', OptionalJWT, list);
featured.post('/create-comment', ValidateJWT, createComment);
featured.get('/comments', OptionalJWT, getComments);
featured.post('/comment-react', ValidateJWT, reactComment);
featured.delete('/comment-delete', ValidateJWT, deleteComment);
featured.post('/vote', ValidateJWT, vote);

router.use('/featured-comparison', featured);

//QB players group
const players = express.Router();
players.get('/prev-rankings', prevRankings);
players.get('/default', ValidateJWT, defaultPlayers);
players.post('/create-rank', ValidateJWT, upsertRank);
players.get('/rank', ValidateJWT, getRank);
players.get('/consensus', getConsensusPlayers);
players.get('/time-periods', getSubmissionTimePeriods);

router.use('/qb-players', players);

const teams = express.Router();
teams.get('/', teamList);
router.use('/teams', teams);

// reaction router
const reaction_router = express.Router();
reaction_router.get('/', reactions);
reaction_router.post('/feature-comparison/react', ValidateJWT, add_comparision_reactions);
reaction_router.post('/comment/react', ValidateJWT, add_comment_reaction);
reaction_router.get('/comment/reactionagg', ValidateJWT, get_comment_reaction_agg);
reaction_router.get('/total-comments', ValidateJWT, get_total_comments);
reaction_router.get('/comparison/reactionagg', get_com_reaction_agg);



router.use('/reactions', reaction_router);

export default router;