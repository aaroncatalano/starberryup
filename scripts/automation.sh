#!/bin/bash

# Polymarket Daily Automation Script
# This script handles daily market creation and resolution

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Polymarket Daily Automation Started${NC}"
echo "Time: $(date)"

# Change to script directory
cd "$(dirname "$0")"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Installing dependencies...${NC}"
    npm install
fi

# Function to log with timestamp
log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
}

# Create daily market
log "Creating daily market..."
if node market-cli.js daily; then
    log "✅ Daily market created successfully"
else
    error "❌ Failed to create daily market"
fi

# Auto-resolve due markets
log "Checking for markets to resolve..."
if node market-cli.js auto-resolve; then
    log "✅ Auto-resolution completed"
else
    error "❌ Auto-resolution failed"
fi

# Show current status
log "Current market status:"
node market-cli.js list

echo -e "${BLUE}🏁 Polymarket Daily Automation Completed${NC}"
echo "Time: $(date)"