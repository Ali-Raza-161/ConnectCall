import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';

import { authMiddleware, socketAuth } from './middleware/auth.js';
import * as authRoutes from './routes/auth.js';
import * as userRoutes from './routes/users.js';
import * as messageRoutes from './routes/messages.js';
import * as callRoutes from './routes/calls.js';
import * as twilioRoutes from './routes/twilio.js';
import { setupSocket } from './socket/index.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', service: 'ConnectCall API' });
});

app.post('/api/auth/register', authRoutes.register);
app.post('/api/auth/login', authRoutes.login);
app.get('/api/auth/me', authMiddleware, authRoutes.me);

app.get('/api/users', authMiddleware, userRoutes.listUsers);
app.get('/api/users/:id', authMiddleware, userRoutes.getUser);

app.get('/api/messages/:userId', authMiddleware, messageRoutes.getMessages);

app.get('/api/calls/history', authMiddleware, callRoutes.getCallHistory);

app.post('/api/twilio/token', authMiddleware, twilioRoutes.getTwilioToken);
app.post('/api/twilio/voice', twilioRoutes.twilioVoiceWebhook);
app.post('/api/twilio/status', twilioRoutes.twilioStatusCallback);
app.post('/api/twilio/call', authMiddleware, twilioRoutes.initiatePstnCall);
app.get('/api/sip/config', authMiddleware, twilioRoutes.sipConfig);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const io = new Server(server, {
  cors: { origin: CLIENT_URL, credentials: true },
});

io.use(socketAuth);
setupSocket(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`ConnectCall server running on port ${PORT}`);
});

export { io };
