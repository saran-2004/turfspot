import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env, isProd } from './lib/env.js';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// app.js builds the Express app; server.js starts it.
// Keeping them separate lets tests import the app without opening a port.
const app = express();

// Requests reach us through proxies (Render's, plus Vercel's rewrite in production).
// Trusting the right number of hops makes req.ip the player's real IP (rate limiting).
app.set('trust proxy', env.TRUST_PROXY_HOPS);

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true, // allow the browser to send the auth cookie
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(morgan(isProd ? 'combined' : 'dev'));

app.use('/api', apiRoutes);

// Must come after all routes
app.use(notFound);
app.use(errorHandler);

export default app;
