const db = require('../config/db');

exports.runAnalysis = async (userId) => {
    console.log(`Running AI Analysis for User ID: ${userId}...`);
    
    // Fetch all active subscriptions
    const [subs] = await db.query('SELECT * FROM subscriptions WHERE user_id = ? AND status = "active"', [userId]);
    
    const suggestions = [];
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);

    // 1. Check for Unused Subscriptions
    subs.forEach(sub => {
        if (sub.last_used_date && new Date(sub.last_used_date) < thirtyDaysAgo) {
            suggestions.push({
                user_id: userId,
                subscription_id: sub.id,
                type: 'unused',
                message: `You haven't used ${sub.name} in over 30 days. Consider cancelling to save $${sub.cost}.`
            });
        }
    });

    // 2. Check for Expensive Subscriptions (Cost > Category Average)
    const categoryTotals = {};
    const categoryCounts = {};

    subs.forEach(sub => {
        if (!categoryTotals[sub.category]) {
            categoryTotals[sub.category] = 0;
            categoryCounts[sub.category] = 0;
        }
        categoryTotals[sub.category] += parseFloat(sub.cost);
        categoryCounts[sub.category]++;
    });

    subs.forEach(sub => {
        const avg = categoryTotals[sub.category] / categoryCounts[sub.category];
        // If cost is 50% higher than average of that category (and there are other items to compare)
        if (categoryCounts[sub.category] > 1 && parseFloat(sub.cost) > avg * 1.5) {
             suggestions.push({
                user_id: userId,
                subscription_id: sub.id,
                type: 'expensive',
                message: `${sub.name} ($${sub.cost}) is significantly more expensive than your average ${sub.category} subscription ($${avg.toFixed(2)}).`
            });
        }
    });

    // 3. Consolidation (Multiple subs in same category)
    Object.keys(categoryCounts).forEach(cat => {
        if (categoryCounts[cat] >= 3) {
            suggestions.push({
                user_id: userId,
                subscription_id: null,
                type: 'consolidation',
                message: `You have ${categoryCounts[cat]} subscriptions in ${cat}. Look for a bundle deal.`
            });
        }
    });

    // Save to DB (Clear old first for this demo logic to prevent duplicates)
    await db.query('DELETE FROM ai_suggestions WHERE user_id = ?', [userId]);
    
    for (const sug of suggestions) {
        await db.query(
            'INSERT INTO ai_suggestions (user_id, subscription_id, type, message) VALUES (?, ?, ?, ?)',
            [sug.user_id, sug.subscription_id, sug.type, sug.message]
        );
    }

    return suggestions;
};