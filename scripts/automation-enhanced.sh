#!/bin/bash

# Enhanced Automation Script for Bitcoin & NFL Markets
# Minimal, efficient automation for daily/weekly market management

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() {
    echo -e "${GREEN}[$(date '+%H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[$(date '+%H:%M:%S')] ERROR: $1${NC}"
}

cd "$(dirname "$0")"

# Main automation logic
case "$1" in
    "bitcoin")
        log "🟠 Creating daily Bitcoin market (65% Yes, 35% No)..."
        if node enhanced-market-cli.js bitcoin-daily; then
            log "✅ Bitcoin market created"
        else
            error "❌ Bitcoin market creation failed"
            exit 1
        fi
        ;;
        
    "nfl") 
        WEEK=${2:-$(date +%U)}
        log "🏈 Creating NFL markets for week $WEEK..."
        if node enhanced-market-cli.js nfl-weekly $WEEK; then
            log "✅ NFL markets created"
        else
            error "❌ NFL market creation failed"
            exit 1
        fi
        ;;
        
    "resolve")
        log "🤖 Auto-resolving expired Bitcoin markets..."
        if node enhanced-market-cli.js auto-resolve; then
            log "✅ Auto-resolution completed"
        else
            error "❌ Auto-resolution failed"
            exit 1
        fi
        ;;
        
    "status")
        log "📊 Current market status:"
        node enhanced-market-cli.js list
        ;;
        
    *)
        echo "Usage: $0 {bitcoin|nfl|resolve|status} [week]"
        echo "Examples:"
        echo "  $0 bitcoin          # Create daily Bitcoin market"
        echo "  $0 nfl 5           # Create NFL markets for week 5"
        echo "  $0 resolve         # Auto-resolve expired markets"
        echo "  $0 status          # Show market status"
        exit 1
        ;;
esac

log "🏁 Automation completed successfully"