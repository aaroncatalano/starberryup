#!/usr/bin/env node

const { Connection, PublicKey, Transaction, SystemProgram, Keypair } = require('@solana/web3.js');
const { TOKEN_PROGRAM_ID, createTransferInstruction, getAssociatedTokenAddress } = require('@solana/spl-token');
const fs = require('fs');

const CONFIG = {
  RPC_URL: 'https://api.devnet.solana.com',
  DEV_WALLET: 'A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ',
  USDC_MINT: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr', // Testnet USDC
  MARKETS_FILE: '../frontend/src/daily-markets.json'
};

class SolanaPayoutHandler {
  constructor() {
    this.connection = new Connection(CONFIG.RPC_URL, 'confirmed');
    this.devWallet = new PublicKey(CONFIG.DEV_WALLET);
    this.usdcMint = new PublicKey(CONFIG.USDC_MINT);
  }

  async processPayouts(marketId) {
    console.log(`💰 Processing payouts for market: ${marketId}`);
    
    const markets = this.loadMarkets();
    const market = markets.find(m => m.id === marketId);
    
    if (!market || !market.resolved) {
      console.log('❌ Market not found or not resolved');
      return;
    }

    // Load positions from localStorage simulation
    const positions = this.loadPositions(marketId);
    const winningPositions = positions.filter(p => p.outcome === market.winner);
    
    console.log(`📊 Found ${winningPositions.length} winning positions`);
    
    for (const position of winningPositions) {
      await this.sendPayout(position, market);
    }
    
    console.log('✅ All payouts processed');
  }

  async sendPayout(position, market) {
    try {
      const userPubkey = new PublicKey(position.userWallet);
      const payoutAmount = this.calculatePayout(position, market);
      
      console.log(`💸 Sending ${payoutAmount} USDC to ${userPubkey.toString().slice(0,8)}...`);
      
      // Simulate transaction (testnet)
      const signature = `mock_payout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // In production, create actual USDC transfer transaction
      // const transaction = await this.createPayoutTransaction(userPubkey, payoutAmount);
      // const signature = await this.connection.sendTransaction(transaction, [payerKeypair]);
      
      console.log(`✅ Payout sent: ${signature}`);
      return signature;
      
    } catch (error) {
      console.error(`❌ Payout failed:`, error.message);
    }
  }

  calculatePayout(position, market) {
    // Calculate winnings based on position size and market odds
    const multiplier = position.outcome === 'yes' ? 
      (100 / market.currentPrice) : 
      (100 / (100 - market.currentPrice));
    
    return position.amount * multiplier;
  }

  loadMarkets() {
    try {
      return JSON.parse(fs.readFileSync(CONFIG.MARKETS_FILE, 'utf8'));
    } catch (error) {
      console.error('Error loading markets:', error);
      return [];
    }
  }

  loadPositions(marketId) {
    // Simulate loading positions - in production, load from database
    return [
      {
        userWallet: 'A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ',
        marketId,
        outcome: 'yes',
        amount: 100,
        shares: 150
      }
    ];
  }

  async createPayoutTransaction(userPubkey, amount) {
    const transaction = new Transaction();
    
    // Get token accounts
    const userTokenAccount = await getAssociatedTokenAddress(this.usdcMint, userPubkey);
    const devTokenAccount = await getAssociatedTokenAddress(this.usdcMint, this.devWallet);
    
    // Transfer instruction
    transaction.add(
      createTransferInstruction(
        devTokenAccount,
        userTokenAccount,
        this.devWallet,
        amount * 1000000, // Convert to micro-USDC
        [],
        TOKEN_PROGRAM_ID
      )
    );
    
    return transaction;
  }
}

// CLI interface
const main = async () => {
  const args = process.argv.slice(2);
  const marketId = args[0];
  
  if (!marketId) {
    console.log('Usage: node solana-payout.js <market-id>');
    console.log('Example: node solana-payout.js bitcoin-up-june-29');
    return;
  }
  
  const handler = new SolanaPayoutHandler();
  await handler.processPayouts(marketId);
};

if (require.main === module) {
  main();
}

module.exports = SolanaPayoutHandler;