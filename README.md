# Internal Wallet Service

A production-ready wallet service for managing virtual credits in high-traffic applications like gaming platforms or loyalty reward systems.

## Features

- **Double-Entry Ledger System**: Full auditability with complete transaction history
- **ACID Compliance**: Uses PostgreSQL transactions with SERIALIZABLE isolation
- **Concurrency Safety**: Row-level locking with consistent ordering to prevent deadlocks
- **Idempotency**: Duplicate transactions are safely handled using unique transaction IDs
- **Three Core Operations**:
  - Wallet Top-up (credit purchase)
  - Bonus/Incentive distribution
  - In-app purchases/spending

## Technology Stack

- **Backend**: Node.js with Express
- **Database**: PostgreSQL 15
- **Containerization**: Docker & Docker Compose

### Why This Stack?

- **Node.js**: Lightweight, fast, and excellent for I/O-heavy operations
- **PostgreSQL**: Industry-standard RDBMS with robust ACID transaction support and excellent concurrency handling
- **Raw SQL**: Direct control over transactions, locking, and query optimization

## Architecture

### Database Schema

1. **asset_types**: Defines virtual currencies (Gold Coins, Diamonds, etc.)
2. **accounts**: User and system wallets
3. **transactions**: Transaction records with idempotency keys
4. **ledger_entries**: Double-entry bookkeeping ledger

### Concurrency Strategy

1. **SERIALIZABLE Isolation**: Prevents anomalies under concurrent access
2. **Row-Level Locking**: Locks accounts in consistent order (sorted by ID) to avoid deadlocks
3. **Idempotency Keys**: Transaction IDs prevent duplicate processing
4. **Optimistic Concurrency**: Serialization errors return HTTP 409 for client retry

## Quick Start

### Option 1: Docker (Recommended)

```bash
docker compose up --build
```

**Note**: Newer Docker Desktop versions use `docker compose` (with space). If you have an older version, use `docker-compose` (with hyphen).

The service will be available at `http://localhost:3000`

### Option 2: Manual Setup

1. **Install PostgreSQL**

```bash
brew install postgresql  # macOS
```

2. **Create Database**

```bash
createdb wallet_db
```

3. **Run Schema and Seed**

```bash
psql -d wallet_db -f database/schema.sql
psql -d wallet_db -f database/seed.sql
```

4. **Install Dependencies**

```bash
npm install
```

5. **Configure Environment**

```bash
cp .env.example .env
```

6. **Start Server**

```bash
npm start
```

## API Documentation

### Base URL

```
http://localhost:3000/api/wallet
```

### Endpoints

#### 1. Top-Up Wallet

```http
POST /api/wallet/topup
Content-Type: application/json

{
  "userId": "user_001",
  "assetType": "Gold Coins",
  "amount": 100,
  "transactionId": "optional-unique-id",
  "metadata": {
    "paymentMethod": "credit_card"
  }
}
```

#### 2. Give Bonus

```http
POST /api/wallet/bonus
Content-Type: application/json

{
  "userId": "user_001",
  "assetType": "Loyalty Points",
  "amount": 50,
  "transactionId": "bonus-2024-001",
  "metadata": {
    "reason": "referral_bonus"
  }
}
```

#### 3. Spend Credits

```http
POST /api/wallet/spend
Content-Type: application/json

{
  "userId": "user_001",
  "assetType": "Gold Coins",
  "amount": 25,
  "transactionId": "purchase-001",
  "metadata": {
    "itemId": "sword_legendary"
  }
}
```

#### 4. Check Balance

```http
GET /api/wallet/balance/user_001?assetType=Gold%20Coins
```

Get all balances:

```http
GET /api/wallet/balance/user_001
```

#### 5. Transaction History

```http
GET /api/wallet/history/user_001?limit=50
```

### Response Format

Success:

```json
{
  "success": true,
  "transactionId": "abc-123",
  "userId": "user_001",
  "assetType": "Gold Coins",
  "amount": 100,
  "type": "TOPUP",
  "balanceAfter": 1100
}
```

Error:

```json
{
  "error": "Insufficient balance"
}
```

## Testing Concurrency

Test concurrent transactions:

```bash
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/wallet/bonus \
    -H "Content-Type: application/json" \
    -d "{\"userId\":\"user_001\",\"assetType\":\"Gold Coins\",\"amount\":10,\"transactionId\":\"test-$i\"}" &
done
wait
```

## Pre-Seeded Data

The database comes with:

- **3 Asset Types**: Gold Coins, Diamonds, Loyalty Points
- **2 System Accounts**: Treasury and Revenue
- **2 User Accounts**:
  - user_001 (John Doe): 1000 Gold Coins, 500 Diamonds
  - user_002 (Jane Smith): 750 Gold Coins, 1200 Loyalty Points

## Project Structure

```
wallet-service/
├── src/
│   ├── config/
│   │   └── database.js       # Database connection pool
│   ├── middleware/
│   │   └── errorHandler.js   # Error handling
│   ├── routes/
│   │   └── wallet.js          # API routes
│   ├── services/
│   │   └── walletService.js   # Core business logic
│   └── index.js               # Application entry point
├── database/
│   ├── schema.sql             # Database schema
│   └── seed.sql               # Initial data
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

## Key Implementation Details

### Idempotency

Each transaction requires a unique `transactionId`. If the same ID is sent twice, the second request returns the original result without reprocessing.

### Double-Entry Ledger

Every transaction creates two ledger entries:
- One DEBIT entry (reduces balance)
- One CREDIT entry (increases balance)

This ensures perfect auditability and the books always balance.

### Deadlock Prevention

Accounts are locked in ascending order by ID, ensuring consistent lock acquisition across all transactions and preventing circular wait conditions.

### Balance Calculation

Balances are computed from the ledger, not stored in a column. This ensures:
- Complete audit trail
- No balance sync issues
- Historical balance queries possible

## Error Handling

- **400**: Invalid request (missing fields, negative amounts, insufficient balance)
- **404**: Resource not found (user or asset type)
- **409**: Concurrency conflict (retry recommended)
- **500**: Internal server error

## Health Check

```bash
curl http://localhost:3000/health
```

## Stopping the Service

```bash
docker compose down
```

To remove volumes:

```bash
docker compose down -v
```

## License

MIT
