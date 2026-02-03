const express = require('express');
const { v4: uuidv4 } = require('uuid');
const walletService = require('../services/walletService');

const router = express.Router();

router.post('/topup', async (req, res, next) => {
  try {
    const { userId, assetType, amount, transactionId, metadata } = req.body;

    if (!userId || !assetType || !amount) {
      return res.status(400).json({
        error: 'Missing required fields: userId, assetType, amount'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be positive' });
    }

    const txnId = transactionId || uuidv4();
    const result = await walletService.topUp(txnId, userId, assetType, amount, metadata || {});

    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/bonus', async (req, res, next) => {
  try {
    const { userId, assetType, amount, transactionId, metadata } = req.body;

    if (!userId || !assetType || !amount) {
      return res.status(400).json({
        error: 'Missing required fields: userId, assetType, amount'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be positive' });
    }

    const txnId = transactionId || uuidv4();
    const result = await walletService.giveBonus(txnId, userId, assetType, amount, metadata || {});

    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/spend', async (req, res, next) => {
  try {
    const { userId, assetType, amount, transactionId, metadata } = req.body;

    if (!userId || !assetType || !amount) {
      return res.status(400).json({
        error: 'Missing required fields: userId, assetType, amount'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be positive' });
    }

    const txnId = transactionId || uuidv4();
    const result = await walletService.spend(txnId, userId, assetType, amount, metadata || {});

    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/balance/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { assetType } = req.query;

    if (assetType) {
      const balance = await walletService.getBalance(userId, assetType);
      res.json({ userId, assetType, balance });
    } else {
      const balances = await walletService.getAllBalances(userId);
      res.json({ userId, balances });
    }
  } catch (error) {
    next(error);
  }
});

router.get('/history/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { limit } = req.query;

    const history = await walletService.getTransactionHistory(
      userId,
      limit ? parseInt(limit) : 50
    );

    res.json({ userId, history });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
