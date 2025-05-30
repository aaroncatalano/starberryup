#!/usr/bin/env node

/**
 * Polymarket CLI Tool for Daily Market Creation and Resolution
 * Usage: node market-cli.js [command] [options]
 */

const { Connection, PublicKey, Keypair } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Configuration
const CONFIG = {
  RPC_URL: 'https://api.devnet.solana.com', // Change to mainnet for production
  DEV_WALLET: 'A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ',
  USDC_MINT: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  BITCOIN_API: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
  MARKETS_FILE: path.join(__dirname, '..', 'frontend', 'src', 'daily-markets.json')
};

// Market template
const createMarketTemplate = (date, odds = { yes: 60, no: 40 }, previousPrice = null) => {
  const marketDate = new Date(date);
  const dateStr = marketDate.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric',
    year: 'numeric'
  });
  
  return {
    id: `bitcoin-up-${date.replace(/\//g, '-')}`,
    title: `Bitcoin Up on ${dateStr}?`,
    description: `Will Bitcoin price be higher at 12:01 AM EST on ${dateStr} than it was 24 hours prior?`,
    category: 'Crypto',
    currentPrice: odds.yes,
    volume: "$0",
    traders: 0,
    liquidity: "$0",
    endDate: `${dateStr} 12:01 AM EST`,
    icon: "₿",
    color: "orange",
    status: "active",
    createdAt: new Date().toISOString(),
    previousPrice: previousPrice,
    rules: [
      `Market resolves 'Yes' if Bitcoin price at 12:01 AM EST on ${dateStr} is higher than 24 hours prior.`,
      "Price data sourced from CoinGecko API.",
      "Market resolves automatically at the specified time.",
      "Payouts are distributed immediately upon resolution."
    ],
    resolutionPrice: null,
    resolved: false,
    winner: null
  };
};

// Load existing markets
const loadMarkets = () => {
  try {
    if (fs.existsSync(CONFIG.MARKETS_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG.MARKETS_FILE, 'utf8'));
    }
  } catch (error) {
    console.error('Error loading markets:', error);
  }
  return [];
};

// Save markets
const saveMarkets = (markets) => {
  try {
    fs.writeFileSync(CONFIG.MARKETS_FILE, JSON.stringify(markets, null, 2));
    console.log(`✅ Markets saved to ${CONFIG.MARKETS_FILE}`);
  } catch (error) {
    console.error('Error saving markets:', error);
  }
};

// Get Bitcoin price
const getBitcoinPrice = async () => {
  try {
    const response = await axios.get(CONFIG.BITCOIN_API);
    return response.data.bitcoin.usd;
  } catch (error) {
    console.error('Error fetching Bitcoin price:', error);
    throw error;
  }
};

// Create new market
const createMarket = async (date, odds) => {
  console.log(`🚀 Creating market for ${date}...`);
  
  const markets = loadMarkets();
  const marketId = `bitcoin-up-${date.replace(/\//g, '-')}`;
  
  // Check if market already exists
  if (markets.find(m => m.id === marketId)) {
    console.log(`❌ Market for ${date} already exists!`);
    return;
  }
  
  // Get current Bitcoin price for reference
  let currentPrice = null;
  try {
    currentPrice = await getBitcoinPrice();
    console.log(`📊 Current Bitcoin price: $${currentPrice}`);
  } catch (error) {
    console.log('⚠️ Could not fetch current Bitcoin price, proceeding without reference');
  }
  
  const market = createMarketTemplate(date, odds, currentPrice);
  markets.push(market);
  saveMarkets(markets);
  
  console.log(`✅ Market created successfully:`);
  console.log(`   ID: ${market.id}`);
  console.log(`   Title: ${market.title}`);
  console.log(`   Odds: Yes ${odds.yes}% / No ${odds.no}%`);
  console.log(`   End Date: ${market.endDate}`);
};

// Resolve market
const resolveMarket = async (marketId) => {
  console.log(`🔍 Resolving market: ${marketId}...`);
  
  const markets = loadMarkets();
  const market = markets.find(m => m.id === marketId);
  
  if (!market) {
    console.log(`❌ Market ${marketId} not found!`);
    return;
  }
  
  if (market.resolved) {
    console.log(`⚠️ Market ${marketId} already resolved!`);
    return;
  }
  
  try {
    const currentPrice = await getBitcoinPrice();
    console.log(`📊 Current Bitcoin price: $${currentPrice}`);
    console.log(`📊 Previous Bitcoin price: $${market.previousPrice || 'N/A'}`);
    
    // Determine winner
    const winner = currentPrice > (market.previousPrice || 0) ? 'yes' : 'no';
    
    // Update market
    market.resolved = true;
    market.resolutionPrice = currentPrice;
    market.winner = winner;
    market.resolvedAt = new Date().toISOString();
    
    saveMarkets(markets);
    
    console.log(`✅ Market resolved successfully:`);
    console.log(`   Winner: ${winner.toUpperCase()}`);
    console.log(`   Resolution Price: $${currentPrice}`);
    console.log(`   Previous Price: $${market.previousPrice || 'N/A'}`);
    
    // Initiate payouts (placeholder - integrate with your payout system)
    console.log(`💰 Initiating payouts for ${winner.toUpperCase()} positions...`);
    console.log(`💡 Note: Integrate this with your actual payout mechanism`);
    
  } catch (error) {
    console.error('❌ Error resolving market:', error);
  }
};

// Auto-resolve markets that should be resolved
const autoResolve = async () => {
  console.log(`🤖 Running auto-resolution check...`);
  
  const markets = loadMarkets();
  const now = new Date();
  const estOffset = -5; // EST is UTC-5
  const nowEST = new Date(now.getTime() + (estOffset * 60 * 60 * 1000));
  
  for (const market of markets) {
    if (!market.resolved && market.status === 'active') {
      const endDate = new Date(market.endDate);
      
      // Check if market should be resolved (past end date)
      if (nowEST >= endDate) {
        console.log(`⏰ Market ${market.id} is due for resolution`);
        await resolveMarket(market.id);
        
        // Wait a bit between resolutions
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }
  
  console.log(`✅ Auto-resolution check complete`);
};

// Create daily market for today
const createDailyMarket = async () => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const dateStr = `${tomorrow.getMonth() + 1}/${tomorrow.getDate()}/${tomorrow.getFullYear()}`;
  
  console.log(`📅 Creating daily market for ${dateStr}`);
  await createMarket(dateStr, { yes: 60, no: 40 });
};

// List all markets
const listMarkets = () => {
  const markets = loadMarkets();
  
  console.log(`📊 Total markets: ${markets.length}`);
  console.log('\n--- MARKETS ---');
  
  markets.forEach(market => {
    const status = market.resolved ? `RESOLVED (${market.winner?.toUpperCase()})` : 'ACTIVE';
    console.log(`${market.id}: ${market.title} - ${status}`);
  });
};

// CLI Commands
const commands = {
  create: async (args) => {
    const date = args[0];
    const yesOdds = parseInt(args[1]) || 60;
    const noOdds = 100 - yesOdds;
    
    if (!date) {
      console.log('Usage: node market-cli.js create <date> [yes-odds]');
      console.log('Example: node market-cli.js create "6/1/2024" 60');
      return;
    }
    
    await createMarket(date, { yes: yesOdds, no: noOdds });
  },
  
  resolve: async (args) => {
    const marketId = args[0];
    
    if (!marketId) {
      console.log('Usage: node market-cli.js resolve <market-id>');
      console.log('Example: node market-cli.js resolve bitcoin-up-6-1-2024');
      return;
    }
    
    await resolveMarket(marketId);
  },
  
  'auto-resolve': async () => {
    await autoResolve();
  },
  
  daily: async () => {
    await createDailyMarket();
  },
  
  list: () => {
    listMarkets();
  },
  
  price: async () => {
    try {
      const price = await getBitcoinPrice();
      console.log(`₿ Current Bitcoin price: $${price}`);
    } catch (error) {
      console.error('❌ Error fetching price:', error);
    }
  },
  
  help: () => {
    console.log(`
🎯 Polymarket CLI - Market Management Tool

COMMANDS:
  create <date> [yes-odds]    Create new market for specified date
  resolve <market-id>         Resolve a specific market
  auto-resolve               Auto-resolve all due markets
  daily                      Create daily market for tomorrow
  list                       List all markets
  price                      Get current Bitcoin price
  help                       Show this help

EXAMPLES:
  node market-cli.js create "6/1/2024" 65     # Create market with 65% Yes odds
  node market-cli.js daily                    # Create tomorrow's market
  node market-cli.js auto-resolve             # Resolve all due markets
  node market-cli.js resolve bitcoin-up-6-1-2024
  node market-cli.js list
  node market-cli.js price

AUTOMATION:
  # Add to crontab for daily automation:
  # 0 0 * * * cd /app/scripts && node market-cli.js daily
  # 1 0 * * * cd /app/scripts && node market-cli.js auto-resolve
`);
  }
};

// Main execution
const main = async () => {
  const args = process.argv.slice(2);
  const command = args[0];
  const commandArgs = args.slice(1);
  
  if (!command || command === 'help') {
    commands.help();
    return;
  }
  
  if (commands[command]) {
    try {
      await commands[command](commandArgs);
    } catch (error) {
      console.error(`❌ Error executing command '${command}':`, error);
    }
  } else {
    console.log(`❌ Unknown command: ${command}`);
    console.log('Run "node market-cli.js help" for available commands');
  }
};

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  createMarket,
  resolveMarket,
  autoResolve,
  getBitcoinPrice,
  loadMarkets,
  saveMarkets
};