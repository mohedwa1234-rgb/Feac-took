import express from 'express';
import session from 'express-session';
import passport from 'passport';
import path from 'path';
import { createServer } from 'http';
import { storage } from './storage';
import { setupAuth } from './auth';
import routes from './routes';
import { initializeSocket } from './socket';

const app = express();
const httpServer = createServer(app);

// Behind Render's proxy, so secure cookies work in production
app.set('trust proxy', 1);

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  store: storage.sessionStore,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  }
}));

app.use(passport.initialize());
app.use(passport.session());
setupAuth(passport);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', 'http://localhost:5173');
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, x-master-key');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
  });
}

app.use('/api', routes);
app.use('/uploads', express.static('uploads'));

initializeSocket(httpServer);

export default app;

// Serve the React app in production (Render serves client + API from one service)
if (process.env.NODE_ENV === 'production') {
  const clientDir = path.join(__dirname, 'public');
  app.use(express.static(clientDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
});