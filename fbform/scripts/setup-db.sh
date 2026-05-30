#!/bin/bash
# FBFORM - Database Setup Script

set -e

echo "=== FBFORM Database Setup ==="

# Check PostgreSQL
if ! command -v psql &> /dev/null; then
  echo "PostgreSQL not found. Install with: apt-get install postgresql"
  exit 1
fi

# Start PostgreSQL
service postgresql start 2>/dev/null || true
sleep 2

# Create database and user
sudo -u postgres psql << 'EOF'
CREATE DATABASE fbform;
CREATE USER fbform_user WITH PASSWORD 'fbform123';
GRANT ALL PRIVILEGES ON DATABASE fbform TO fbform_user;
ALTER USER fbform_user CREATEDB;
\connect fbform
GRANT ALL ON SCHEMA public TO fbform_user;
EOF

echo "Database created."

# Run migrations
npx prisma migrate deploy

# Seed
npx tsx prisma/seed.ts

echo ""
echo "=== Setup complete ==="
echo "Login: admin@froebel.edu / admin123"
