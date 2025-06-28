#!/bin/bash

# Cron Setup Script for Market Automation
# Sets up automated daily Bitcoin markets and weekly NFL markets

echo "🕐 Setting up cron jobs for market automation..."

# Create cron entries
CRON_FILE="/tmp/market_cron"

cat > $CRON_FILE << 'EOF'
# Daily Bitcoin Market Creation (Midnight EST)
0 5 * * * cd /app/scripts && ./automation-enhanced.sh bitcoin >> /var/log/bitcoin-markets.log 2>&1

# Auto-resolve Bitcoin Markets (11:59 PM EST)  
59 4 * * * cd /app/scripts && ./automation-enhanced.sh resolve >> /var/log/bitcoin-markets.log 2>&1

# Weekly NFL Market Creation (Sunday 6 AM EST)
0 11 * * 0 cd /app/scripts && ./automation-enhanced.sh nfl >> /var/log/nfl-markets.log 2>&1

# Daily Status Check (9 AM EST)
0 14 * * * cd /app/scripts && ./automation-enhanced.sh status >> /var/log/market-status.log 2>&1
EOF

# Install cron jobs
crontab $CRON_FILE
rm $CRON_FILE

echo "✅ Cron jobs installed successfully!"
echo ""
echo "📅 Schedule:"
echo "  • Daily Bitcoin markets: Midnight EST"
echo "  • Bitcoin auto-resolve: 11:59 PM EST"  
echo "  • Weekly NFL markets: Sunday 6 AM EST"
echo "  • Status check: Daily 9 AM EST"
echo ""
echo "📝 Logs:"
echo "  • Bitcoin: /var/log/bitcoin-markets.log"
echo "  • NFL: /var/log/nfl-markets.log"
echo "  • Status: /var/log/market-status.log"
echo ""
echo "🛠️  Manual commands:"
echo "  ./automation-enhanced.sh bitcoin  # Create Bitcoin market"
echo "  ./automation-enhanced.sh nfl      # Create NFL markets"
echo "  ./automation-enhanced.sh resolve  # Resolve markets"
echo "  ./automation-enhanced.sh status   # Check status"