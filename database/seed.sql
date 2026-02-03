INSERT INTO asset_types (name, description) VALUES
('Gold Coins', 'Premium currency used for special items'),
('Diamonds', 'Rare currency for exclusive content'),
('Loyalty Points', 'Reward points earned through gameplay');

INSERT INTO accounts (account_type, user_id, name) VALUES
('SYSTEM', 'SYSTEM_TREASURY', 'Treasury Account'),
('SYSTEM', 'SYSTEM_REVENUE', 'Revenue Account'),
('USER', 'user_001', 'John Doe'),
('USER', 'user_002', 'Jane Smith');

INSERT INTO transactions (transaction_id, transaction_type, status, metadata) VALUES
('INIT_001', 'BONUS', 'COMPLETED', '{"description": "Initial balance for John Doe"}'),
('INIT_002', 'BONUS', 'COMPLETED', '{"description": "Initial balance for Jane Smith"}');

INSERT INTO ledger_entries (transaction_id, account_id, asset_type_id, amount, entry_type, balance_after) VALUES
('INIT_001', 1, 1, 1000.00, 'DEBIT', 0),
('INIT_001', 3, 1, 1000.00, 'CREDIT', 1000.00),
('INIT_001', 1, 2, 500.00, 'DEBIT', 0),
('INIT_001', 3, 2, 500.00, 'CREDIT', 500.00),
('INIT_002', 1, 1, 750.00, 'DEBIT', 0),
('INIT_002', 4, 1, 750.00, 'CREDIT', 750.00),
('INIT_002', 1, 3, 1200.00, 'DEBIT', 0),
('INIT_002', 4, 3, 1200.00, 'CREDIT', 1200.00);
