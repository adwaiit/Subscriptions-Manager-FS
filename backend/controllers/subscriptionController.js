const db = require('../config/db');

exports.getAllSubscriptions = async (req, res) => {
    try {
        // SECURE: Only get subscriptions for the logged-in user
        const [rows] = await db.query(
            'SELECT * FROM subscriptions WHERE user_id = ? ORDER BY next_payment_date ASC', 
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.addSubscription = async (req, res) => {
    // SECURE: Get user_id from the token, not the form
    const userId = req.user.id; 
    const { name, category, cost, billing_cycle, start_date, next_payment_date, last_used_date } = req.body;

    const validStartDate = start_date === '' ? new Date() : start_date;
    const validLastUsed = last_used_date === '' ? null : last_used_date;

    try {
        const [result] = await db.query(
            `INSERT INTO subscriptions (user_id, name, category, cost, billing_cycle, start_date, next_payment_date, last_used_date) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, name, category, cost, billing_cycle, validStartDate, next_payment_date, validLastUsed]
        );
        res.status(201).json({ id: result.insertId, ...req.body });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteSubscription = async (req, res) => {
    try {
        // SECURE: Ensure user only deletes their own data
        await db.query('DELETE FROM subscriptions WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
        res.json({ message: 'Subscription deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getDashboardSummary = async (req, res) => {
    try {
        // SECURE: Only calc for logged-in user
        const [rows] = await db.query(
            'SELECT cost, billing_cycle, category FROM subscriptions WHERE user_id = ? AND status="active"', 
            [req.user.id]
        );
        
        let monthlyTotal = 0;
        let yearlyTotal = 0;
        const categorySpend = {};

        rows.forEach(sub => {
            const cost = parseFloat(sub.cost);
            let monthlyCost = sub.billing_cycle === 'monthly' ? cost : cost / 12;
            
            monthlyTotal += monthlyCost;
            yearlyTotal += (monthlyCost * 12);

            if (!categorySpend[sub.category]) categorySpend[sub.category] = 0;
            categorySpend[sub.category] += monthlyCost;
        });

        res.json({
            monthlyTotal: monthlyTotal.toFixed(2),
            yearlyTotal: yearlyTotal.toFixed(2),
            categorySpend: Object.entries(categorySpend).map(([name, value]) => ({ name, value }))
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};