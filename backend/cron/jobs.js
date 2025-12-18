const cron = require('node-cron');
const db = require('../config/db');
const aiService = require('../services/aiService');
const emailService = require('../services/emailService');

const initJobs = () => {
    console.log("Initializing Cron Jobs...");

    // 1. Daily Check for Upcoming Payments (Runs at 9:00 AM)
    cron.schedule('0 9 * * *', async () => {
        console.log("Running Daily Payment Check...");
        const [users] = await db.query('SELECT * FROM users');
        const [upcoming] = await db.query(
            'SELECT * FROM subscriptions WHERE next_payment_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 3 DAY)'
        );

        if (upcoming.length > 0 && users.length > 0) {
            const listHtml = upcoming.map(sub => `<li>${sub.name}: $${sub.cost} due on ${sub.next_payment_date}</li>`).join('');
            await emailService.sendEmail(
                users[0].email, 
                'Upcoming Payments Reminder', 
                `<h3>Upcoming Payments</h3><ul>${listHtml}</ul>`
            );
        }
    });

    // 2. Weekly AI Analysis (Runs every Sunday at midnight)
    cron.schedule('0 0 * * 0', async () => {
        console.log("Running Weekly AI Analysis...");
        const [users] = await db.query('SELECT * FROM users');
        if (users.length > 0) {
            const suggestions = await aiService.runAnalysis(users[0].id);
            if (suggestions.length > 0) {
                const suggHtml = suggestions.map(s => `<li><strong>${s.type.toUpperCase()}:</strong> ${s.message}</li>`).join('');
                await emailService.sendEmail(
                    users[0].email,
                    'Weekly AI Subscription Insights',
                    `<h3>We found ways to save money:</h3><ul>${suggHtml}</ul>`
                );
            }
        }
    });
};

module.exports = initJobs;