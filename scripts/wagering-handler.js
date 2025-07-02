#!/usr/bin/env node

const { Connection, PublicKey, Transaction, SystemProgram } = require('@solana/web3.js');
const { TOKEN_PROGRAM_ID, createTransferInstruction, getAssociatedTokenAddress } = require('@solana/spl-token');

const CONFIG = {
  RPC_URL: 'https://api.devnet.solana.com',
  DEV_WALLET: 'A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ',
  USDC_MINT: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr', // Testnet USDC
  FEE_RATE: 0.04 // 4%
};

class WageringHandler {
  constructor() {
    this.connection = new Connection(CONFIG.RPC_URL, 'confirmed');
    this.devWallet = new PublicKey(CONFIG.DEV_WALLET);
    this.usdcMint = new PublicKey(CONFIG.USDC_MINT);
  }

  async executeWager(userWallet, amount, marketId, outcome) {
    console.log(`🎯 Processing wager: ${amount} USDC on ${outcome.toUpperCase()}`);
    
    const userPubkey = new PublicKey(userWallet);
    const fee = amount * CONFIG.FEE_RATE;
    const netAmount = amount - fee;
    
    try {
      // Simulate fee transfer to dev wallet
      const feeSignature = await this.sendFee(userPubkey, fee);
      console.log(`💸 Fee sent to dev wallet: ${fee} USDC (${feeSignature})`);
      
      // Record position
      const position = {
        id: `pos_${Date.now()}`,
        userWallet: userWallet,
        marketId,
        outcome,
        amount: netAmount,
        fee,
        timestamp: new Date().toISOString(),
        signature: feeSignature
      };
      
      console.log(`✅ Wager executed successfully`);
      console.log(`   Net amount: ${netAmount} USDC`);
      console.log(`   Fee: ${fee} USDC`);
      
      return position;
      
    } catch (error) {
      console.error('❌ Wager failed:', error.message);
      throw error;
    }
  }

  async sendFee(userPubkey, feeAmount) {
    // Simulate fee transaction (testnet)
    const signature = `fee_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`📤 Simulating fee transfer: ${feeAmount} USDC to dev wallet`);
    
    // In production, create actual USDC transfer
    // const transaction = await this.createFeeTransaction(userPubkey, feeAmount);
    // const signature = await this.connection.sendTransaction(transaction, [userKeypair]);
    
    return signature;
  }

  async createFeeTransaction(userPubkey, feeAmount) {
    const transaction = new Transaction();
    
    // Get token accounts
    const userTokenAccount = await getAssociatedTokenAddress(this.usdcMint, userPubkey);
    const devTokenAccount = await getAssociatedTokenAddress(this.usdcMint, this.devWallet);
    
    // Fee transfer instruction
    transaction.add(
      createTransferInstruction(
        userTokenAccount,
        devTokenAccount,
        userPubkey,
        feeAmount * 1000000, // Convert to micro-USDC
        [],
        TOKEN_PROGRAM_ID
      )
    );
    
    return transaction;
  }

  async verifyWalletBalance(userWallet) {
    try {
      const pubkey = new PublicKey(userWallet);
      const balance = await this.connection.getBalance(pubkey);
      console.log(`💰 Wallet balance: ${balance / 1000000000} SOL`);
      return balance;
    } catch (error) {
      console.error('❌ Balance check failed:', error.message);
      return 0;
    }
  }
}

// CLI interface
const main = async () => {
  const args = process.argv.slice(2);
  const [command, userWallet, amount, marketId, outcome] = args;
  
  const handler = new WageringHandler();
  
  if (command === 'wager') {
    if (!userWallet || !amount || !marketId || !outcome) {
      console.log('Usage: node wagering-handler.js wager <wallet> <amount> <market-id> <outcome>');
      console.log('Example: node wagering-handler.js wager A7GZ... 100 bitcoin-up-june-29 yes');
      return;
    }
    
    await handler.executeWager(userWallet, parseFloat(amount), marketId, outcome);
    
  } else if (command === 'balance') {
    if (!userWallet) {
      console.log('Usage: node wagering-handler.js balance <wallet>');
      return;
    }
    
    await handler.verifyWalletBalance(userWallet);
    
  } else {
    console.log('Commands: wager, balance');
  }
};

if (require.main === module) {
  main();
}

module.exports = WageringHandler;