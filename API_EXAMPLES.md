# API Testing Examples

## Check Health

```bash
curl http://localhost:3000/health
```

## Get User Balance

```bash
curl http://localhost:3000/api/wallet/balance/user_001
```

Get specific asset balance:

```bash
curl "http://localhost:3000/api/wallet/balance/user_001?assetType=Gold%20Coins"
```

## Top-Up User Wallet

```bash
curl -X POST http://localhost:3000/api/wallet/topup \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user_001",
    "assetType": "Gold Coins",
    "amount": 100,
    "transactionId": "topup-001",
    "metadata": {
      "paymentMethod": "credit_card",
      "orderId": "ORDER123"
    }
  }'
```

## Give Bonus

```bash
curl -X POST http://localhost:3000/api/wallet/bonus \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user_002",
    "assetType": "Loyalty Points",
    "amount": 250,
    "transactionId": "bonus-002",
    "metadata": {
      "reason": "referral_reward",
      "referralCode": "REF123"
    }
  }'
```

## Spend Credits

```bash
curl -X POST http://localhost:3000/api/wallet/spend \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user_001",
    "assetType": "Gold Coins",
    "amount": 50,
    "transactionId": "spend-001",
    "metadata": {
      "itemId": "premium_sword",
      "itemName": "Legendary Sword"
    }
  }'
```

## View Transaction History

```bash
curl http://localhost:3000/api/wallet/history/user_001
```

With limit:

```bash
curl "http://localhost:3000/api/wallet/history/user_001?limit=10"
```

## Test Idempotency

Send the same transaction twice:

```bash
curl -X POST http://localhost:3000/api/wallet/bonus \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user_001",
    "assetType": "Diamonds",
    "amount": 100,
    "transactionId": "idempotent-test-001"
  }'
```

Run again - should return same result without duplicating:

```bash
curl -X POST http://localhost:3000/api/wallet/bonus \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user_001",
    "assetType": "Diamonds",
    "amount": 100,
    "transactionId": "idempotent-test-001"
  }'
```

## Test Insufficient Balance

```bash
curl -X POST http://localhost:3000/api/wallet/spend \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user_001",
    "assetType": "Gold Coins",
    "amount": 999999,
    "transactionId": "fail-test-001"
  }'
```

## Concurrent Transaction Test

```bash
for i in {1..20}; do
  curl -X POST http://localhost:3000/api/wallet/bonus \
    -H "Content-Type: application/json" \
    -d "{\"userId\":\"user_001\",\"assetType\":\"Loyalty Points\",\"amount\":5,\"transactionId\":\"concurrent-$i\"}" &
done
wait

curl http://localhost:3000/api/wallet/balance/user_001
```
