const pool = require('../config/database');

class WalletService {
  async getBalance(userId, assetTypeName) {
    const query = `
      SELECT COALESCE(SUM(
        CASE
          WHEN le.entry_type = 'CREDIT' THEN le.amount
          WHEN le.entry_type = 'DEBIT' THEN -le.amount
          ELSE 0
        END
      ), 0) as balance
      FROM ledger_entries le
      JOIN accounts a ON le.account_id = a.id
      JOIN asset_types at ON le.asset_type_id = at.id
      WHERE a.user_id = $1 AND at.name = $2
    `;

    const result = await pool.query(query, [userId, assetTypeName]);
    return parseFloat(result.rows[0].balance);
  }

  async getAllBalances(userId) {
    const query = `
      SELECT
        at.name as asset_type,
        COALESCE(SUM(
          CASE
            WHEN le.entry_type = 'CREDIT' THEN le.amount
            WHEN le.entry_type = 'DEBIT' THEN -le.amount
            ELSE 0
          END
        ), 0) as balance
      FROM asset_types at
      CROSS JOIN accounts a
      LEFT JOIN ledger_entries le ON le.account_id = a.id AND le.asset_type_id = at.id
      WHERE a.user_id = $1
      GROUP BY at.id, at.name
      ORDER BY at.name
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  async topUp(transactionId, userId, assetTypeName, amount, metadata = {}) {
    return this._executeTransaction(
      transactionId,
      'TOPUP',
      userId,
      assetTypeName,
      amount,
      'SYSTEM_REVENUE',
      metadata
    );
  }

  async giveBonus(transactionId, userId, assetTypeName, amount, metadata = {}) {
    return this._executeTransaction(
      transactionId,
      'BONUS',
      userId,
      assetTypeName,
      amount,
      'SYSTEM_TREASURY',
      metadata
    );
  }

  async spend(transactionId, userId, assetTypeName, amount, metadata = {}) {
    return this._executeTransaction(
      transactionId,
      'SPEND',
      userId,
      assetTypeName,
      amount,
      'SYSTEM_REVENUE',
      metadata,
      true
    );
  }

  async _executeTransaction(
    transactionId,
    transactionType,
    userId,
    assetTypeName,
    amount,
    systemAccountUserId,
    metadata,
    isDebit = false
  ) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');

      const existingTxn = await client.query(
        'SELECT id, status FROM transactions WHERE transaction_id = $1',
        [transactionId]
      );

      if (existingTxn.rows.length > 0) {
        await client.query('ROLLBACK');
        return {
          success: true,
          message: 'Transaction already processed',
          transactionId,
          idempotent: true
        };
      }

      const accountsQuery = `
        SELECT id, user_id FROM accounts
        WHERE user_id = ANY($1::text[])
        ORDER BY id ASC
        FOR UPDATE
      `;
      const accounts = await client.query(accountsQuery, [[userId, systemAccountUserId]]);

      if (accounts.rows.length !== 2) {
        throw new Error('Required accounts not found');
      }

      const userAccount = accounts.rows.find(a => a.user_id === userId);
      const systemAccount = accounts.rows.find(a => a.user_id === systemAccountUserId);

      const assetResult = await client.query(
        'SELECT id FROM asset_types WHERE name = $1',
        [assetTypeName]
      );

      if (assetResult.rows.length === 0) {
        throw new Error(`Asset type '${assetTypeName}' not found`);
      }

      const assetTypeId = assetResult.rows[0].id;

      const currentBalance = await this._getBalanceInTransaction(
        client,
        userAccount.id,
        assetTypeId
      );

      if (isDebit && currentBalance < amount) {
        throw new Error('Insufficient balance');
      }

      await client.query(
        'INSERT INTO transactions (transaction_id, transaction_type, status, metadata) VALUES ($1, $2, $3, $4)',
        [transactionId, transactionType, 'COMPLETED', JSON.stringify(metadata)]
      );

      if (isDebit) {
        await this._createLedgerEntry(
          client,
          transactionId,
          userAccount.id,
          assetTypeId,
          amount,
          'DEBIT',
          currentBalance - amount
        );

        const systemBalance = await this._getBalanceInTransaction(
          client,
          systemAccount.id,
          assetTypeId
        );

        await this._createLedgerEntry(
          client,
          transactionId,
          systemAccount.id,
          assetTypeId,
          amount,
          'CREDIT',
          systemBalance + amount
        );
      } else {
        const systemBalance = await this._getBalanceInTransaction(
          client,
          systemAccount.id,
          assetTypeId
        );

        await this._createLedgerEntry(
          client,
          transactionId,
          systemAccount.id,
          assetTypeId,
          amount,
          'DEBIT',
          systemBalance - amount
        );

        await this._createLedgerEntry(
          client,
          transactionId,
          userAccount.id,
          assetTypeId,
          amount,
          'CREDIT',
          currentBalance + amount
        );
      }

      await client.query('COMMIT');

      return {
        success: true,
        transactionId,
        userId,
        assetType: assetTypeName,
        amount,
        type: transactionType,
        balanceAfter: isDebit ? currentBalance - amount : currentBalance + amount
      };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async _getBalanceInTransaction(client, accountId, assetTypeId) {
    const query = `
      SELECT COALESCE(SUM(
        CASE
          WHEN entry_type = 'CREDIT' THEN amount
          WHEN entry_type = 'DEBIT' THEN -amount
          ELSE 0
        END
      ), 0) as balance
      FROM ledger_entries
      WHERE account_id = $1 AND asset_type_id = $2
    `;

    const result = await client.query(query, [accountId, assetTypeId]);
    return parseFloat(result.rows[0].balance);
  }

  async _createLedgerEntry(
    client,
    transactionId,
    accountId,
    assetTypeId,
    amount,
    entryType,
    balanceAfter
  ) {
    await client.query(
      `INSERT INTO ledger_entries
       (transaction_id, account_id, asset_type_id, amount, entry_type, balance_after)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [transactionId, accountId, assetTypeId, amount, entryType, balanceAfter]
    );
  }

  async getTransactionHistory(userId, limit = 50) {
    const query = `
      SELECT
        t.transaction_id,
        t.transaction_type,
        t.status,
        t.metadata,
        t.created_at,
        at.name as asset_type,
        le.amount,
        le.entry_type,
        le.balance_after
      FROM transactions t
      JOIN ledger_entries le ON t.transaction_id = le.transaction_id
      JOIN accounts a ON le.account_id = a.id
      JOIN asset_types at ON le.asset_type_id = at.id
      WHERE a.user_id = $1
      ORDER BY t.created_at DESC
      LIMIT $2
    `;

    const result = await pool.query(query, [userId, limit]);
    return result.rows;
  }
}

module.exports = new WalletService();
