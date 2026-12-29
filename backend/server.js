const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

const path = require('path');

dotenv.config();

const app = express();
// Render sits behind one proxy; needed so req.ip is the visitor, not the load balancer.
app.set('trust proxy', 1);

// Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/members', require('./routes/memberRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/podcasts', require('./routes/podcastRoutes'));
app.use('/api/blogs', require('./routes/blogRoutes'));
app.use('/api/collaborations', require('./routes/collaborationRoutes'));
app.use('/api/waiting-list', require('./routes/waitingListRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));
app.use('/api/system', require('./routes/systemRoutes'));


app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({ message: 'Microsoft Club GIKI API is running' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

