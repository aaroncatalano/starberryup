# Polymarket CLI Tool

Automated market creation and resolution system for daily Bitcoin prediction markets.

## 🚀 Quick Start

### Install Dependencies
```bash
cd /app/scripts
npm install
```

### Basic Commands

```bash
# Create a market for specific date
node market-cli.js create "6/1/2024" 60

# Create daily market for tomorrow  
node market-cli.js daily

# Auto-resolve all due markets
node market-cli.js auto-resolve

# List all markets
node market-cli.js list

# Get current Bitcoin price
node market-cli.js price

# Show help
node market-cli.js help
```

## 📅 Daily Automation

### Option 1: Cron Jobs (Linux/Mac)
Add these to your crontab (`crontab -e`):

```bash
# Create daily market at midnight
0 0 * * * cd /app/scripts && node market-cli.js daily

# Auto-resolve markets at 12:01 AM
1 0 * * * cd /app/scripts && node market-cli.js auto-resolve

# Check status daily at 6 AM
0 6 * * * cd /app/scripts && node market-cli.js list
```

### Option 2: Run Automation Script
```bash
# Run the complete automation
./automation.sh

# Or make it executable and run
chmod +x automation.sh
./automation.sh
```

### Option 3: Manual Daily Workflow
```bash
# Morning routine (create next day's market)
node market-cli.js daily

# Midnight routine (resolve previous day's markets)
node market-cli.js auto-resolve
```

## 🎯 Market Templates

### Default Daily Bitcoin Market
- **Format**: "Bitcoin Up on [Date]?"
- **Default Odds**: Yes 60% / No 40%
- **Resolution**: Automatic at 12:01 AM EST
- **Data Source**: CoinGecko API

### Custom Market Creation
```bash
# Create with custom odds
node market-cli.js create "6/15/2024" 75  # 75% Yes, 25% No

# Create with default odds (60/40)
node market-cli.js create "6/15/2024"
```

## 📊 Market Management

### List Markets
```bash
node market-cli.js list
```

### Resolve Specific Market
```bash
node market-cli.js resolve bitcoin-up-6-1-2024
```

### Check Bitcoin Price
```bash
node market-cli.js price
```

## 🔧 Configuration

Edit the configuration in `market-cli.js`:

```javascript
const CONFIG = {
  RPC_URL: 'https://api.devnet.solana.com',
  DEV_WALLET: 'A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ',
  USDC_MINT: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  BITCOIN_API: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd'
};
```

## 📁 Files Created

- `daily-markets.json` - Stores all market data
- Market data automatically syncs with frontend

## 🤖 Automation Examples

### Create and Resolve Daily
```bash
# Create tomorrow's market
node market-cli.js daily

# Wait for resolution time...
# Then resolve automatically
node market-cli.js auto-resolve
```

### Batch Operations
```bash
# Create markets for next week
node market-cli.js create "6/1/2024" 65
node market-cli.js create "6/2/2024" 62
node market-cli.js create "6/3/2024" 58
node market-cli.js create "6/4/2024" 70
node market-cli.js create "6/5/2024" 55
```

## 💰 Payout Integration

The CLI includes payout initiation hooks. Integrate with your actual payout system by modifying the `resolveMarket` function in `market-cli.js`.

## 🔍 Troubleshooting

### Common Issues

1. **Markets not showing in frontend**
   - Check `daily-markets.json` exists
   - Restart frontend service

2. **Price fetching fails**
   - Check internet connection
   - Verify CoinGecko API access

3. **Permission errors**
   - Ensure script has write permissions
   - Check file paths are correct

### Debug Mode
Add debug logging by setting environment variable:
```bash
DEBUG=1 node market-cli.js [command]
```

## 🔗 Integration with Frontend

Markets created via CLI automatically appear in the frontend at:
- Homepage: All markets
- Crypto section: Crypto markets only
- Individual market pages: `/market/[market-id]`

The system integrates seamlessly with your existing USDC betting and portfolio tracking.