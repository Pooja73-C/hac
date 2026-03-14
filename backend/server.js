const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config();

const studentRoutes = require('./routes/students');
const violationRoutes = require('./routes/violations');
const socketHandler = require('./websocket/socketHandler');

const app = express();
const server = http.createServer(app);
const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3001'
];

const io = socketIO(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors({
  origin: ALLOWED_ORIGINS,
  methods: ['GET', 'POST']
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

console.log('✅ File-based database initialized (No MongoDB required)');

// Routes
app.use('/api/students', studentRoutes);
app.use('/api/violations', violationRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date(), database: 'File-based (JSON)' });
});

// WebSocket Handler
socketHandler(io);

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: err.message });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 WebSocket server ready`);
  console.log(`💾 Using file-based database (No MongoDB needed)`);
});

module.exports = { app, io };
