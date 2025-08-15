#!/bin/bash

# Booking Guru Backend Startup Script

echo "Starting Booking Guru Backend Service..."
echo "=========================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "Node.js version: $(node -v)"

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "Failed to install dependencies"
        exit 1
    fi
    echo "Dependencies installed successfully"
else
    echo "Dependencies already installed"
fi

# Check if .env file exists, create if not
if [ ! -f ".env" ]; then
    echo "Creating default .env file..."
    cat > .env << EOF
# Booking Guru Backend Configuration
PORT=3000
NODE_ENV=development
LOG_LEVEL=info

# External API Configuration
POLLUTION_API_URL=https://be-recruitment-task.onrender.com
WIKIPEDIA_API_URL=https://en.wikipedia.org/api/rest_v1/page/summary

# Cache Configuration
CACHE_TTL=1800
CACHE_CHECK_PERIOD=600

# Rate Limiting
WIKIPEDIA_RATE_LIMIT_DELAY=100
MAX_RETRIES=3
EOF
    echo ".env file created"
fi

echo ""
echo "Server will start on: http://localhost:3000"
echo "API Endpoint: http://localhost:3000/cities"
echo "Health Check: http://localhost:3000/health"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the server
npm start
