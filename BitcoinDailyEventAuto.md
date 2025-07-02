# Bitcoin Daily Event Automation - Production Implementation

## Overview
Automated system to create daily Bitcoin "Up or Down" events, resolve expired events, and initiate payouts using cron jobs.

## Components

### 1. Scripts Used
- `enhanced-market-cli.js` - Main automation script
- `automation-enhanced.sh` - Bash wrapper for cron execution
- `solana-payout.js` - Handles USDC payouts
- `wagering-handler.js` - Processes wagers and fees

### 2. Market Configuration
- **Format**: "Bitcoin Up or Down on [Date]?"
- **Odds**: Yes 65%, No 35%
- **Currency**: Testnet USDC (`Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr`)
- **Fee**: 4% to dev wallet (`A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ`)
- **Network**: Solana Devnet

## Production Cron Jobs

### Daily Market Creation
```bash
# Create new Bitcoin market at midnight EST (5 AM UTC)
0 5 * * * cd /app/scripts && ./automation-enhanced.sh bitcoin >> /var/log/bitcoin-markets.log 2>&1
```

### Auto-Resolution & Payouts  
```bash
# Resolve expired markets at 11:59 PM EST (4:59 AM UTC)
59 4 * * * cd /app/scripts && ./automation-enhanced.sh resolve >> /var/log/bitcoin-markets.log 2>&1
```

### Status Monitoring
```bash
# Daily status check at 9 AM EST (2 PM UTC)
0 14 * * * cd /app/scripts && ./automation-enhanced.sh status >> /var/log/market-status.log 2>&1
```

## Installation Steps

### 1. Install Cron Jobs
```bash
cd /app/scripts
./cron-setup.sh
```

### 2. Verify Installation
```bash
crontab -l
```

### 3. Test Manual Execution
```bash
# Test market creation
./automation-enhanced.sh bitcoin

# Test resolution
./automation-enhanced.sh resolve

# Check status
./automation-enhanced.sh status
```

## Frontend Integration

### Auto-Update Homepage
Markets are automatically added to homepage via:
1. Script creates market in `/app/frontend/src/daily-markets.json`
2. Components.js loads live markets array
3. App.js includes markets in homepage display
4. Frontend restart updates display

### Manual Frontend Update
```bash
# Update live markets in components.js
# Add new market to App.js mockMarkets
# Restart frontend
sudo supervisorctl restart frontend
```

## Resolution Process

### Automatic Resolution
1. **Trigger**: Daily at 11:59 PM EST
2. **Price Check**: CoinGecko API fetches current Bitcoin price
3. **Comparison**: Compare with baseline price from market creation
4. **Decision**: Mark as "Yes" (up) or "No" (down)
5. **Payouts**: Automatic USDC distribution to winners

### Manual Resolution
```bash
# Resolve specific market
node enhanced-market-cli.js resolve-bitcoin "bitcoin-up-july-5"
```

## Monitoring & Logs

### Log Files
- `/var/log/bitcoin-markets.log` - Creation/resolution logs
- `/var/log/market-status.log` - Daily status checks

### Key Commands
```bash
# View recent activity
tail -50 /var/log/bitcoin-markets.log

# List all markets
node enhanced-market-cli.js list

# Check market status
./automation-enhanced.sh status
```

## Production Checklist

- [ ] Cron jobs installed and active
- [ ] Log files created with proper permissions
- [ ] Testnet USDC configured correctly
- [ ] Dev wallet receiving fees
- [ ] Frontend auto-updates working
- [ ] Phantom wallet integration functional
- [ ] API endpoints responding (CoinGecko)
- [ ] Payout system tested

## Manual Operations

### Create Today's Market
```bash
cd /app/scripts
node enhanced-market-cli.js bitcoin-daily
```

### Force Resolution
```bash
cd /app/scripts  
node enhanced-market-cli.js auto-resolve
```

### Emergency Commands
```bash
# Stop automation
crontab -r

# Restart automation  
./cron-setup.sh

# View all markets
node enhanced-market-cli.js list
```

## Expected Daily Flow

1. **12:00 AM EST**: New Bitcoin market created automatically
2. **Throughout Day**: Users place wagers via frontend
3. **11:59 PM EST**: Previous day's market resolves automatically
4. **12:00 AM EST**: Payouts distributed to winners

System runs continuously with zero manual intervention required.