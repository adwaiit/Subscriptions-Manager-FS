USE subscription_db;

INSERT INTO users (name, email) VALUES ('Admin User', 'admin@example.com');

-- Sample Subscriptions
INSERT INTO subscriptions (user_id, name, category, cost, billing_cycle, start_date, next_payment_date, status, last_used_date) VALUES 
(1, 'Netflix', 'Entertainment', 15.99, 'monthly', '2023-01-01', DATE_ADD(CURRENT_DATE, INTERVAL 5 DAY), 'active', CURRENT_DATE),
(1, 'Adobe Creative Cloud', 'Software', 54.99, 'monthly', '2023-02-15', DATE_ADD(CURRENT_DATE, INTERVAL 2 DAY), 'active', DATE_SUB(CURRENT_DATE, INTERVAL 45 DAY)), -- Unused
(1, 'Spotify', 'Entertainment', 9.99, 'monthly', '2023-03-01', DATE_ADD(CURRENT_DATE, INTERVAL 10 DAY), 'active', CURRENT_DATE),
(1, 'AWS', 'Infrastructure', 120.00, 'monthly', '2023-01-01', DATE_ADD(CURRENT_DATE, INTERVAL 15 DAY), 'active', CURRENT_DATE),
(1, 'Hulu', 'Entertainment', 12.99, 'monthly', '2023-05-01', DATE_ADD(CURRENT_DATE, INTERVAL 20 DAY), 'active', DATE_SUB(CURRENT_DATE, INTERVAL 2 DAY));