#!/usr/bin/env node

/**
 * Enhanced Market CLI Tool for Bitcoin & NFL Market Automation
 * Usage: node enhanced-market-cli.js [command] [options]
 */

const { Connection, PublicKey } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Configuration
const CONFIG = {
  RPC_URL: 'https://api.devnet.solana.com',
  DEV_WALLET: 'A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ',
  USDC_MINT: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr', // Testnet USDC
  BITCOIN_API: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
  NFL_API: 'https://api.sportsdata.io/v3/nfl/scores/json/ScoresByWeek/2024REG/{week}', // Placeholder
  MARKETS_FILE: path.join(__dirname, '..', 'frontend', 'src', 'daily-markets.json')
};

// Create Bitcoin market template
const createBitcoinMarket = (date, odds = { yes: 65, no: 35 }) => {
  const marketDate = new Date(date);
  const dateStr = marketDate.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric'
  });
  
  return {
    id: `bitcoin-up-${date.replace(/[\/\-\s]/g, '-').toLowerCase()}`,
    title: `Bitcoin Up or Down on ${dateStr}?`,
    description: `Will Bitcoin be up for the day on ${dateStr}?`,
    category: 'Crypto',
    currentPrice: odds.yes,
    volume: "$0",
    traders: 0,
    liquidity: "$0",
    endDate: `${dateStr} 11:59 PM EST`,
    icon: "₿",
    color: "orange",
    status: "active",
    createdAt: new Date().toISOString(),
    type: "bitcoin_daily",
    rules: [
      `Market resolves 'Yes' (${odds.yes}%) if Bitcoin price increases on ${dateStr}.`,
      "Price comparison: 12:01 AM vs 11:59 PM EST on the specified date.",
      "Data sourced from CoinGecko API.",
      "Payouts distributed immediately upon resolution."
    ],
    resolved: false,
    winner: null,
    basePrice: null,
    finalPrice: null
  };
};

// Create NFL market template
const createNFLMarket = (team1, team2, gameDate, odds = { team1: 50, team2: 50 }) => {
  const gameId = `${team1.toLowerCase().replace(/\s+/g, '-')}-vs-${team2.toLowerCase().replace(/\s+/g, '-')}-${gameDate.replace(/[\/\-\s]/g, '-')}`;
  
  return {
    id: gameId,
    title: `${team1} vs ${team2} - ${gameDate}`,
    description: `Will ${team1} beat ${team2} on ${gameDate}?`,
    category: 'Sports',
    currentPrice: odds.team1,
    volume: "$0",
    traders: 0,
    liquidity: "$0",
    endDate: gameDate,
    icon: "🏈",
    color: "blue",
    status: "active",
    createdAt: new Date().toISOString(),
    type: "nfl_weekly",
    teams: { team1, team2 },
    rules: [
      `Market resolves 'Yes' if ${team1} wins the game.`,
      "Based on final score at end of regulation + overtime.",
      "Data sourced from official NFL API.",
      "Payouts distributed after game conclusion."
    ],
    resolved: false,
    winner: null,
    finalScore: null
  };
};

// Utility functions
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

const saveMarkets = (markets) => {
  try {
    fs.writeFileSync(CONFIG.MARKETS_FILE, JSON.stringify(markets, null, 2));
    console.log(`✅ Markets saved`);
  } catch (error) {
    console.error('Error saving markets:', error);
  }
};

const getBitcoinPrice = async () => {
  try {
    const response = await axios.get(CONFIG.BITCOIN_API);
    return response.data.bitcoin.usd;
  } catch (error) {
    console.error('Error fetching Bitcoin price:', error);
    throw error;
  }
};

// Core functions
const createDailyBitcoin = async (targetDate = null) => {
  const date = targetDate || getNextTradingDay();
  const dateStr = targetDate || formatDateForMarket(date);
  
  console.log(`🟠 Creating Bitcoin market for ${dateStr}...`);
  
  const markets = loadMarkets();
  const marketId = `bitcoin-up-${dateStr.replace(/[\/\-\s]/g, '-').toLowerCase()}`;
  
  if (markets.find(m => m.id === marketId)) {
    console.log(`❌ Bitcoin market for ${dateStr} already exists!`);
    return;
  }
  
  const market = createBitcoinMarket(dateStr, { yes: 65, no: 35 });
  
  // Get current price as baseline
  try {
    market.basePrice = await getBitcoinPrice();
    console.log(`📊 Base Bitcoin price: $${market.basePrice}`);
  } catch (error) {
    console.log('⚠️ Could not fetch Bitcoin price');
  }
  
  markets.push(market);
  saveMarkets(markets);
  
  console.log(`✅ Bitcoin market created: ${market.title}`);
  console.log(`   Odds: Yes ${market.currentPrice}% / No ${100 - market.currentPrice}%`);
};

const createWeeklyNFL = async (week = null) => {
  const currentWeek = week || getCurrentNFLWeek();
  
  console.log(`🏈 Creating NFL markets for week ${currentWeek}...`);
  
  // Sample NFL games - in production, fetch from API
  const weeklyGames = [
    { team1: "Dallas Cowboys", team2: "Philadelphia Eagles", date: getGameDate(currentWeek, 0) },
    { team1: "New England Patriots", team2: "Buffalo Bills", date: getGameDate(currentWeek, 1) },
    { team1: "Green Bay Packers", team2: "Chicago Bears", date: getGameDate(currentWeek, 2) }
  ];
  
  const markets = loadMarkets();
  let created = 0;
  
  for (const game of weeklyGames) {
    const marketId = `${game.team1.toLowerCase().replace(/\s+/g, '-')}-vs-${game.team2.toLowerCase().replace(/\s+/g, '-')}-week-${currentWeek}`;
    
    if (!markets.find(m => m.id === marketId)) {
      const market = createNFLMarket(game.team1, game.team2, game.date);
      markets.push(market);
      created++;
      console.log(`✅ Created: ${market.title}`);
    }
  }
  
  if (created > 0) {
    saveMarkets(markets);
    console.log(`🏆 Created ${created} NFL markets for week ${currentWeek}`);
  } else {
    console.log(`📝 All NFL markets for week ${currentWeek} already exist`);
  }
};

const resolveBitcoinMarket = async (marketId) => {
  console.log(`🔍 Resolving Bitcoin market: ${marketId}...`);
  
  const markets = loadMarkets();
  const market = markets.find(m => m.id === marketId);
  
  if (!market || market.resolved) {
    console.log(`❌ Market not found or already resolved`);
    return;
  }
  
  try {
    const currentPrice = await getBitcoinPrice();
    const priceUp = currentPrice > (market.basePrice || 0);
    
    market.resolved = true;
    market.finalPrice = currentPrice;
    market.winner = priceUp ? 'yes' : 'no';
    market.resolvedAt = new Date().toISOString();
    
    saveMarkets(markets);
    
    console.log(`✅ Bitcoin market resolved:`);
    console.log(`   Winner: ${market.winner.toUpperCase()}`);
    console.log(`   Base: $${market.basePrice} → Final: $${currentPrice}`);
    console.log(`💰 Initiating payouts for ${market.winner.toUpperCase()} positions...`);
    
    // Execute Solana payouts
    const SolanaPayoutHandler = require('./solana-payout');
    const payoutHandler = new SolanaPayoutHandler();
    await payoutHandler.processPayouts(marketId);
    
  } catch (error) {
    console.error('❌ Error resolving Bitcoin market:', error);
  }
};

const resolveNFLMarket = async (marketId, winningTeam) => {
  console.log(`🏈 Resolving NFL market: ${marketId}...`);
  
  const markets = loadMarkets();
  const market = markets.find(m => m.id === marketId);
  
  if (!market || market.resolved) {
    console.log(`❌ Market not found or already resolved`);
    return;
  }
  
  // Determine winner based on team
  const winner = winningTeam.toLowerCase() === market.teams.team1.toLowerCase() ? 'yes' : 'no';
  
  market.resolved = true;
  market.winner = winner;
  market.finalScore = `${winningTeam} wins`;
  market.resolvedAt = new Date().toISOString();
  
  saveMarkets(markets);
  
  console.log(`✅ NFL market resolved:`);
  console.log(`   Winner: ${winningTeam} (${winner.toUpperCase()})`);
  console.log(`💰 Initiating payouts for ${winner.toUpperCase()} positions...`);
  
  // Execute Solana payouts
  const SolanaPayoutHandler = require('./solana-payout');
  const payoutHandler = new SolanaPayoutHandler();
  await payoutHandler.processPayouts(marketId);
};

const autoResolve = async () => {
  console.log(`🤖 Running auto-resolution...`);
  
  const markets = loadMarkets();
  const now = new Date();
  let resolved = 0;
  
  for (const market of markets) {
    if (!market.resolved && new Date(market.endDate) <= now) {
      if (market.type === 'bitcoin_daily') {
        await resolveBitcoinMarket(market.id);
        resolved++;
      }
      // NFL markets need manual resolution with game results
    }
  }
  
  console.log(`✅ Auto-resolved ${resolved} markets`);
};

// Helper functions
const getNextTradingDay = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow;
};

const formatDateForMarket = (date) => {
  return date.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric'
  });
};

const getCurrentNFLWeek = () => {
  // Simple calculation - in production, use proper NFL calendar API
  const weekStart = new Date('2024-09-01'); // NFL season start
  const now = new Date();
  const diffWeeks = Math.floor((now - weekStart) / (7 * 24 * 60 * 60 * 1000));
  return Math.max(1, Math.min(18, diffWeeks + 1));
};

const getGameDate = (week, gameIndex) => {
  const sunday = new Date('2024-09-01');
  sunday.setDate(sunday.getDate() + (week - 1) * 7 + gameIndex);
  return sunday.toLocaleDateString('en-US');
};

// CLI Commands
const commands = {
  'bitcoin-daily': async (args) => {
    const customDate = args[0];
    await createDailyBitcoin(customDate);
  },
  
  'nfl-weekly': async (args) => {
    const week = args[0] ? parseInt(args[0]) : null;
    await createWeeklyNFL(week);
  },
  
  'resolve-bitcoin': async (args) => {
    const marketId = args[0];
    if (!marketId) {
      console.log('Usage: resolve-bitcoin <market-id>');
      return;
    }
    await resolveBitcoinMarket(marketId);
  },
  
  'resolve-nfl': async (args) => {
    const [marketId, winningTeam] = args;
    if (!marketId || !winningTeam) {
      console.log('Usage: resolve-nfl <market-id> <winning-team>');
      return;
    }
    await resolveNFLMarket(marketId, winningTeam);
  },
  
  'auto-resolve': async () => {
    await autoResolve();
  },
  
  list: () => {
    const markets = loadMarkets();
    console.log(`📊 Total markets: ${markets.length}`);
    
    const bitcoin = markets.filter(m => m.type === 'bitcoin_daily');
    const nfl = markets.filter(m => m.type === 'nfl_weekly');
    
    console.log(`\n🟠 Bitcoin Markets (${bitcoin.length}):`);
    bitcoin.forEach(m => {
      const status = m.resolved ? `RESOLVED (${m.winner?.toUpperCase()})` : 'ACTIVE';
      console.log(`  ${m.title} - ${status}`);
    });
    
    console.log(`\n🏈 NFL Markets (${nfl.length}):`);
    nfl.forEach(m => {
      const status = m.resolved ? `RESOLVED (${m.winner?.toUpperCase()})` : 'ACTIVE';
      console.log(`  ${m.title} - ${status}`);
    });
  },
  
  help: () => {
    console.log(`
🎯 Enhanced Market CLI - Bitcoin & NFL Automation

COMMANDS:
  bitcoin-daily              Create daily Bitcoin market (65% Yes, 35% No)
  nfl-weekly [week]          Create NFL markets for specified week
  resolve-bitcoin <id>       Resolve Bitcoin market with current price
  resolve-nfl <id> <team>    Resolve NFL market with winning team
  auto-resolve              Auto-resolve expired Bitcoin markets
  list                      List all markets by type
  help                      Show this help

EXAMPLES:
  node enhanced-market-cli.js bitcoin-daily
  node enhanced-market-cli.js nfl-weekly 5
  node enhanced-market-cli.js resolve-nfl cowboys-vs-eagles-week-5 "Dallas Cowboys"
  node enhanced-market-cli.js auto-resolve

AUTOMATION SETUP:
  # Daily Bitcoin markets (runs at midnight EST)
  0 0 * * * cd /app/scripts && node enhanced-market-cli.js bitcoin-daily
  
  # Auto-resolve Bitcoin markets (runs at 11:59 PM EST)
  59 23 * * * cd /app/scripts && node enhanced-market-cli.js auto-resolve
  
  # Weekly NFL markets (runs Sunday morning)
  0 6 * * 0 cd /app/scripts && node enhanced-market-cli.js nfl-weekly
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
      console.error(`❌ Error executing '${command}':`, error.message);
    }
  } else {
    console.log(`❌ Unknown command: ${command}`);
    commands.help();
  }
};

if (require.main === module) {
  main();
}

module.exports = { createDailyBitcoin, createWeeklyNFL, resolveBitcoinMarket, resolveNFLMarket, autoResolve };