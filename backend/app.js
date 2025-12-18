const express = require('express');
const cors = require('cors');
const subscriptionController = require('./controllers/subscriptionController');
const authController = require('./controllers/authController');
const authMiddleware = require('./middleware/authMiddleware'); // Import Middleware
const aiService = require('./services/aiService');
const initJobs = require('./cron/jobs');

const app = express();

app.use(cors());
app.use(express.json());

// Logging
app.use((req, res, next) => {
    console.log(`Request: ${req.method} ${req.url}`);
    next();
});

// --- PUBLIC ROUTES (No Login Needed) ---
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);

// --- PROTECTED ROUTES (Login Required) ---
// We add 'authMiddleware' before the controller to secure the route
app.get('/api/subscriptions', authMiddleware, subscriptionController.getAllSubscriptions);
app.post('/api/subscriptions', authMiddleware, subscriptionController.addSubscription);
app.delete('/api/subscriptions/:id', authMiddleware, subscriptionController.deleteSubscription);
app.get('/api/dashboard/summary', authMiddleware, subscriptionController.getDashboardSummary);

app.get('/api/ai/suggestions', authMiddleware, async (req, res) => {
    // Pass user ID to AI service
    const suggestions = await aiService.runAnalysis(req.user.id); 
    res.json(suggestions);
});

// Start Cron
initJobs();

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});