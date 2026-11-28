import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './db/database.js';
import { setupSocketIO } from './socket/index.js';

// Route imports
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import projectsRoutes from './routes/projects.js';
import columnsRoutes from './routes/columns.js';
import tasksRoutes from './routes/tasks.js';
import commentsRoutes from './routes/comments.js';
import notificationsRoutes from './routes/notifications.js';
import requestsRoutes from './routes/requests.js';
import timesheetsRoutes from './routes/timesheets.js';
import activityRoutes from './routes/activity.js';

dotenv.config();

// Initialize DB and Seed data
initDatabase();

const app = express();
const server = http.createServer(app);

// Enable Socket.IO
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  }
});

// Attach io instance to express app so routes can broadcast
app.set('io', io);

// Setup Socket.IO event handlers
setupSocketIO(io);

// Middleware
app.use(cors());
app.use(express.json());

// Request logging (concise)
app.use((req, res, next) => {
  if (!req.url.startsWith('/socket.io')) {
    console.log(`${req.method} ${req.url}`);
  }
  next();
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/columns', columnsRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/tasks/:taskId/comments', commentsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/timesheets', timesheetsRoutes);
app.use('/api/activities', activityRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Taskmanly API & Real-time Server running on port ${PORT}`);
});

