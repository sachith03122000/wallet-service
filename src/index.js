require('dotenv').config();
const express = require('express');
const walletRoutes = require('./routes/wallet');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/wallet', walletRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Wallet service running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
