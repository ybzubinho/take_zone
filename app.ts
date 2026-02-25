import createError from 'http-errors';
import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import expressLayouts from 'express-ejs-layouts';
import session from 'express-session';
import MongoStore from 'connect-mongo';
// @ts-ignore
import flashMiddleware from 'express-session-flash';
import cors from 'cors';

import swaggerUi from 'swagger-ui-express';
import { swaggerSpec, swaggerUiOptions } from './configs/swagger.ts';

// import { compPostWorker } from './queues/postWorker.ts'; // to consume jobs

// routes
import indexRouter from './routes/index.ts';
import usersRouter from './routes/users.ts';
import authRouter from './routes/auth.ts';
import featuredComparisonRouter from './routes/featuredComparison.ts';
import playersRouter from './routes/players.ts';
import rankRouter from './routes/rank.ts';
import teamRouter from './routes/team.ts';
import apiRouter from './routes/V1/api.ts';
import submissionRouter from './routes/submission.ts';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const adminRouter = express.Router();

app.use(cors({
	origin: "*"
}));

if (!process.env.SESSION_SECRET) {
	console.log("session secret key is missing");
	process.exit(1);
}

app.use(session({
	name: process.env?.APP_NAME,
	secret: process.env.SESSION_SECRET,
	store: MongoStore.create({
		mongoUrl: process.env?.MONGODB_CONNECTION_URL
	}),
	resave: false,
	saveUninitialized: true,
	cookie: {
		secure: false
	}
}));

app.use(flashMiddleware);

app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
	res.locals.oldInput = req.session.oldInput || {};
	res.locals.errors = req.session.errors || {};

	delete req.session.oldInput;
	delete req.session.errors;

	next();
});

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layouts/main');

export const stripeWebhookMiddleware = (
	req: express.Request,
	res: express.Response,
	next: express.NextFunction
): void => {
	let data = '';
	req.setEncoding('utf8');
	req.on('data', chunk => {
		data += chunk;
	});
	req.on('end', () => {
		req.rawBody = data;
		next();
	});
};

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Admin routes grouping
adminRouter.use('/', authRouter);
adminRouter.use('/', indexRouter);

adminRouter.use('/users', usersRouter);
adminRouter.use('/featured-comparisons', featuredComparisonRouter);
adminRouter.use('/players', playersRouter);
adminRouter.use('/rank', rankRouter);
adminRouter.use('/teams', teamRouter);
adminRouter.use('/submissions', submissionRouter);

// Mount the admin router
app.use('/admin', adminRouter);

// Root route should redirect to admin login or show login page
app.use('/', authRouter); // This will handle the root route (/)

app.use('/api/V1/', apiRouter);

// Swagger Documentation
app.use(
	'/api-docs',
	swaggerUi.serve,
	swaggerUi.setup(swaggerSpec, swaggerUiOptions)
);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
	next(createError(404));
});

// error handler
app.use(function (err: any, req: express.Request, res: express.Response, next: express.NextFunction) {
	res.locals.message = err.message;
	res.locals.error = req.app.get('env') === 'development' ? err : {};
	// res.status(err.status || 500);
	// // res.render('error');
	// res.json('error');

	const statusCode = err.status || 500;

	res.status(statusCode).json({
		success: false,
		message: err.message || "Internal Server Error",
		...(req.app.get("env") === "development" && { stack: err.stack })
	});
});

export default app;