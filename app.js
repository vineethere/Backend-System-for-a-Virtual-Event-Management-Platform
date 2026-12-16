const express = require('express');
const authRoutes = require('./Routes/authRoutes');
const eventRoutes = require('./Routes/eventRoutes');
const { notFound, errorHandler } = require('./Middleware/errorHandler');

// The app is built here and started in server.js, so tests can import it
// without opening a port.
const app = express();

app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/events', eventRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
