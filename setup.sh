#!/bin/bash

set -e

echo "Setting up Wallet Service..."

if ! command -v psql &> /dev/null; then
    echo "PostgreSQL client not found. Please install PostgreSQL first."
    exit 1
fi

DB_NAME="${DB_NAME:-wallet_db}"
DB_USER="${DB_USER:-postgres}"

echo "Creating database: $DB_NAME"
createdb $DB_NAME 2>/dev/null || echo "Database already exists"

echo "Running schema..."
psql -U $DB_USER -d $DB_NAME -f database/schema.sql

echo "Running seed data..."
psql -U $DB_USER -d $DB_NAME -f database/seed.sql

echo "Installing Node.js dependencies..."
npm install

echo "Setup complete!"
echo "Start the server with: npm start"
