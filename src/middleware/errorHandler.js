module.exports = (err, req, res, next) => {
  console.error('Error:', err.message);
  console.error(err.stack);

  if (err.message === 'Insufficient balance') {
    return res.status(400).json({ error: err.message });
  }

  if (err.message && err.message.includes('not found')) {
    return res.status(404).json({ error: err.message });
  }

  if (err.code === '40001') {
    return res.status(409).json({
      error: 'Transaction conflict detected. Please retry.'
    });
  }

  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
};
