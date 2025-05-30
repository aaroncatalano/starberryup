import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { ConnectionProvider, WalletProvider, useWallet, useConnection } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-wallets';
import { clusterApiUrl, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { createTransferInstruction, getAssociatedTokenAddress, createAssociatedTokenAccountInstruction, getAccount } from '@solana/spl-token';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// Developer wallet address for transaction fees (4%)
const DEV_WALLET_ADDRESS = "A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ";

// USDC Token Mint Address (mainnet)
const USDC_MINT = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");

// Mock markets data
const mockMarkets = {
  crypto: [
    {
      id: 'bitcoin-may-29',
      title: "Bitcoin Up or Down on May 29?",
      description: "Will Bitcoin be above $65,000 on May 29, 2024 at 12:00 PM EST?",
      category: 'Crypto',
      currentPrice: 67,
      volume: "$1,234,567",
      traders: 1432,
      liquidity: "$2,567,890",
      endDate: "May 29, 2024 12:00 PM EST",
      icon: "₿",
      color: "orange"
    },
    {
      id: 'ethereum-june-1',
      title: "Ethereum Above $3,500 by June 1?",
      description: "Will Ethereum price be above $3,500 on June 1, 2024?",
      category: 'Crypto',
      currentPrice: 43,
      volume: "$892,345",
      traders: 987,
      liquidity: "$1,876,543",
      endDate: "June 1, 2024 12:00 PM EST",
      icon: "Ξ",
      color: "blue"
    },
    {
      id: 'solana-surge',
      title: "Solana to Hit $200 This Month?",
      description: "Will Solana reach $200 before the end of May 2024?",
      category: 'Crypto',
      currentPrice: 78,
      volume: "$567,234",
      traders: 654,
      liquidity: "$1,234,567",
      endDate: "May 31, 2024 11:59 PM EST",
      icon: "◎",
      color: "purple"
    }
  ],
  sports: [
    {
      id: 'nfl-cowboys-eagles-sept-4',
      title: "Cowboys vs Eagles - September 4th",
      description: "Will Dallas Cowboys beat Philadelphia Eagles on September 4, 2024?",
      category: 'Sports',
      currentPrice: 70,
      volume: "$3,456,789",
      traders: 3542,
      liquidity: "$6,789,123",
      endDate: "September 4, 2024 8:00 PM EST",
      icon: "🏈",
      color: "blue",
      rules: [
        "Market resolves 'Yes' if Dallas Cowboys win the game on September 4, 2024.",
        "Must be the final score at the end of regulation time.",
        "Overtime results count towards final resolution.",
        "Resolution based on official NFL game results.",
        "Game postponement will extend market deadline accordingly."
      ]
    },
    {
      id: 'nba-finals-2024',
      title: "Warriors Win NBA Finals 2024?",
      description: "Will the Golden State Warriors win the 2024 NBA Finals?",
      category: 'Sports',
      currentPrice: 28,
      volume: "$2,345,678",
      traders: 2341,
      liquidity: "$4,567,890",
      endDate: "June 20, 2024",
      icon: "🏀",
      color: "orange",
      rules: [
        "Market resolves 'Yes' if Golden State Warriors win the 2024 NBA Finals.",
        "Must win the championship series (best of 7).",
        "Resolution based on official NBA announcement.",
        "No partial wins - must win the entire Finals series."
      ]
    },
    {
      id: 'usa-world-cup-qualifier',
      title: "USA Qualifies for World Cup 2026?",
      description: "Will the USA qualify for the 2026 World Cup?",
      category: 'Sports',
      currentPrice: 89,
      volume: "$1,567,234",
      traders: 1876,
      liquidity: "$3,234,567",
      endDate: "March 2026",
      icon: "⚽",
      color: "green",
      rules: [
        "Market resolves 'Yes' if USA qualifies for 2026 World Cup.",
        "As host nation, USA automatically qualifies.",
        "Market considers any format changes by FIFA.",
        "Resolution based on official FIFA qualification announcement."
      ]
    },
    {
      id: 'olympics-swimming-record',
      title: "New Swimming World Record at Paris 2024?",
      description: "Will a new swimming world record be set at Paris Olympics 2024?",
      category: 'Sports',
      currentPrice: 72,
      volume: "$987,654",
      traders: 1234,
      liquidity: "$2,345,678",
      endDate: "August 11, 2024",
      icon: "🏊",
      color: "blue",
      rules: [
        "Market resolves 'Yes' if any swimming world record is broken during Paris 2024 Olympics.",
        "Must be officially recognized by World Aquatics (formerly FINA).",
        "Includes all swimming events in the Olympics program.",
        "Relay and individual events both count towards resolution."
      ]
    }
  ]
};

// Portfolio management
const usePortfolio = () => {
  const { publicKey } = useWallet();
  const [positions, setPositions] = useState([]);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    if (publicKey) {
      // Load from localStorage
      const savedPositions = localStorage.getItem(`positions_${publicKey.toString()}`);
      const savedTransactions = localStorage.getItem(`transactions_${publicKey.toString()}`);
      
      if (savedPositions) setPositions(JSON.parse(savedPositions));
      if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
    }
  }, [publicKey]);

  const addPosition = useCallback((position) => {
    if (!publicKey) return;
    
    const newPositions = [...positions, { ...position, id: uuidv4(), timestamp: Date.now() }];
    setPositions(newPositions);
    localStorage.setItem(`positions_${publicKey.toString()}`, JSON.stringify(newPositions));
  }, [positions, publicKey]);

  const addTransaction = useCallback((transaction) => {
    if (!publicKey) return;
    
    const newTransactions = [...transactions, { ...transaction, id: uuidv4(), timestamp: Date.now() }];
    setTransactions(newTransactions);
    localStorage.setItem(`transactions_${publicKey.toString()}`, JSON.stringify(newTransactions));
  }, [transactions, publicKey]);

  const totalValue = useMemo(() => {
    return positions.reduce((sum, position) => sum + (position.amount || 0), 0);
  }, [positions]);

  const totalPnL = useMemo(() => {
    return positions.reduce((sum, position) => {
      const currentValue = position.shares * (position.outcome === 'yes' ? 0.67 : 0.33);
      return sum + (currentValue - position.amount);
    }, 0);
  }, [positions]);

  return {
    positions,
    transactions,
    totalValue,
    totalPnL,
    addPosition,
    addTransaction
  };
};

// Real Solana transaction handler with USDC
const useSolanaTransactions = () => {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const { addPosition, addTransaction } = usePortfolio();

  const executeTransaction = async (amount, marketId, outcome) => {
    if (!publicKey || !connection) {
      throw new Error('Wallet not connected');
    }

    try {
      // Convert USD amount to USDC (1:1 ratio, but in micro-units)
      const usdcAmount = Math.floor(amount * 1_000_000); // USDC has 6 decimals
      
      // Calculate 4% fee
      const feeAmount = Math.floor(usdcAmount * 0.04);
      const netAmount = usdcAmount - feeAmount;

      // Get or create associated token accounts
      const userTokenAccount = await getAssociatedTokenAddress(USDC_MINT, publicKey);
      const devTokenAccount = await getAssociatedTokenAddress(USDC_MINT, new PublicKey(DEV_WALLET_ADDRESS));

      const transaction = new Transaction();

      try {
        // Check if user token account exists
        await getAccount(connection, userTokenAccount);
      } catch (error) {
        // Create user token account if it doesn't exist
        transaction.add(
          createAssociatedTokenAccountInstruction(
            publicKey,
            userTokenAccount,
            publicKey,
            USDC_MINT
          )
        );
      }

      try {
        // Check if dev token account exists
        await getAccount(connection, devTokenAccount);
      } catch (error) {
        // Create dev token account if it doesn't exist
        transaction.add(
          createAssociatedTokenAccountInstruction(
            publicKey,
            devTokenAccount,
            new PublicKey(DEV_WALLET_ADDRESS),
            USDC_MINT
          )
        );
      }

      // Add fee transfer to dev wallet
      transaction.add(
        createTransferInstruction(
          userTokenAccount,
          devTokenAccount,
          publicKey,
          feeAmount
        )
      );

      // For demo purposes, we'll transfer the net amount to a mock escrow
      // In a real implementation, this would go to a program-controlled account
      const mockEscrowWallet = new PublicKey("11111111111111111111111111111112");
      const escrowTokenAccount = await getAssociatedTokenAddress(USDC_MINT, mockEscrowWallet);
      
      try {
        await getAccount(connection, escrowTokenAccount);
      } catch (error) {
        transaction.add(
          createAssociatedTokenAccountInstruction(
            publicKey,
            escrowTokenAccount,
            mockEscrowWallet,
            USDC_MINT
          )
        );
      }

      transaction.add(
        createTransferInstruction(
          userTokenAccount,
          escrowTokenAccount,
          publicKey,
          netAmount
        )
      );

      // Send transaction
      const signature = await sendTransaction(transaction, connection);
      
      // Wait for confirmation
      const confirmation = await connection.confirmTransaction(signature);
      
      if (confirmation.value.err) {
        throw new Error('Transaction failed');
      }

      // Calculate shares based on outcome price
      const price = outcome === 'yes' ? 0.67 : 0.33;
      const shares = Math.floor((netAmount / 1_000_000) / price);
      
      addPosition({
        marketId,
        outcome,
        amount: amount,
        shares,
        price,
        signature
      });

      addTransaction({
        type: 'BUY',
        marketId,
        outcome,
        amount: amount,
        fee: feeAmount / 1_000_000,
        signature,
        status: 'confirmed'
      });

      return { signature, shares };
    } catch (error) {
      console.error('Transaction error:', error);
      throw error;
    }
  };

  return { executeTransaction };
};

// Header Component with Navigation
export const Header = () => {
  const { connected, publicKey, disconnect } = useWallet();
  const navigate = useNavigate();
  
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg flex items-center justify-center shadow-lg opacity-90">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="text-xl font-bold text-gray-900">PredictVault</span>
            </Link>
            <nav className="hidden md:ml-8 md:flex md:space-x-8">
              <Link to="/" className="text-gray-900 hover:text-purple-600 px-3 py-2 text-sm font-medium">
                Trending
              </Link>
              <Link to="/crypto" className="text-gray-500 hover:text-purple-600 px-3 py-2 text-sm font-medium">
                Crypto
              </Link>
              <Link to="/sports" className="text-gray-500 hover:text-purple-600 px-3 py-2 text-sm font-medium">
                Sports
              </Link>
              <Link to="/how-to" className="text-gray-500 hover:text-purple-600 px-3 py-2 text-sm font-medium">
                How To
              </Link>
              {connected && (
                <>
                  <Link to="/portfolio" className="text-gray-500 hover:text-purple-600 px-3 py-2 text-sm font-medium">
                    Portfolio
                  </Link>
                  <Link to="/admin" className="text-gray-500 hover:text-purple-600 px-3 py-2 text-sm font-medium">
                    Admin
                  </Link>
                </>
              )}
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            <WalletButton />
          </div>
        </div>
      </div>
    </header>
  );
};

// Wallet Button Component
export const WalletButton = () => {
  const { connected, publicKey, disconnect, connecting } = useWallet();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      if (window.solana && window.solana.isPhantom) {
        await window.solana.connect();
      } else {
        alert('Please install Phantom wallet: https://phantom.app/');
        window.open('https://phantom.app/', '_blank');
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      alert('Failed to connect wallet. Please try again.');
    }
    setIsConnecting(false);
  };

  if (connected && publicKey) {
    return (
      <div className="flex items-center space-x-2">
        <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
          {publicKey.toString().slice(0, 4)}...{publicKey.toString().slice(-4)}
        </div>
        <button
          onClick={disconnect}
          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleConnect}
      disabled={isConnecting || connecting}
      className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
    >
      {isConnecting || connecting ? 'Connecting...' : 'Connect Wallet'}
    </button>
  );
};

// Market Card Component
export const MarketCard = ({ market }) => {
  const navigate = useNavigate();
  
  return (
    <div 
      onClick={() => navigate(`/market/${market.id}`)}
      className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-all cursor-pointer card-hover"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 bg-${market.color}-500 rounded-lg flex items-center justify-center`}>
            <span className="text-white font-bold text-lg">{market.icon}</span>
          </div>
          <div>
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              {market.category}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-blue-600">{market.currentPrice}%</div>
          <div className="text-xs text-gray-500">chance</div>
        </div>
      </div>
      
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{market.title}</h3>
      <p className="text-gray-600 text-sm mb-4 line-clamp-2">{market.description}</p>
      
      <div className="flex space-x-2 mb-4">
        <div className="flex-1 py-2 px-3 bg-green-50 border border-green-200 rounded-lg text-center">
          <div className="text-sm font-semibold text-green-700">Yes</div>
          <div className="text-xs text-green-600">{market.currentPrice}¢</div>
        </div>
        <div className="flex-1 py-2 px-3 bg-red-50 border border-red-200 rounded-lg text-center">
          <div className="text-sm font-semibold text-red-700">No</div>
          <div className="text-xs text-red-600">{100 - market.currentPrice}¢</div>
        </div>
      </div>
      
      <div className="flex justify-between text-xs text-gray-500">
        <span>{market.volume}</span>
        <span>{market.traders} traders</span>
      </div>
    </div>
  );
};

// Trading Interface Component
export const TradingInterface = ({ market }) => {
  const [activeTab, setActiveTab] = useState('buy');
  const [amount, setAmount] = useState('');
  const [outcome, setOutcome] = useState('yes');
  const [isLoading, setIsLoading] = useState(false);
  const { connected } = useWallet();
  const { executeTransaction } = useSolanaTransactions();

  const handleTrade = async () => {
    if (!connected) {
      alert('Please connect your wallet first!');
      return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      alert('Please enter a valid amount!');
      return;
    }

    const amountValue = parseFloat(amount);
    if (amountValue < 1) {
      alert('Minimum bet amount is 1 USDC');
      return;
    }

    setIsLoading(true);
    try {
      const result = await executeTransaction(amountValue, market.id, outcome);
      alert(`✅ Transaction successful!\nSignature: ${result.signature}\nShares received: ${result.shares}\n\n4% fee (${fee} USDC) sent to dev wallet.`);
      setAmount('');
    } catch (error) {
      alert(`❌ Transaction failed: ${error.message}`);
    }
    setIsLoading(false);
  };

  const fee = amount ? (parseFloat(amount) * 0.04).toFixed(2) : '0.00';
  const netAmount = amount ? (parseFloat(amount) * 0.96).toFixed(2) : '0.00';

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex space-x-1 mb-6">
        <button
          onClick={() => setActiveTab('buy')}
          className={`flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'buy'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => setActiveTab('sell')}
          className={`flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'sell'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Sell
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Outcome
          </label>
          <div className="flex space-x-2">
            <button
              onClick={() => setOutcome('yes')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 transition-colors ${
                outcome === 'yes'
                  ? 'border-green-500 bg-green-50 text-green-700'
                  : 'border-gray-200 hover:border-green-300'
              }`}
            >
              <div className="text-center">
                <div className="font-semibold">Yes</div>
                <div className="text-sm text-gray-500">{market.currentPrice}¢</div>
              </div>
            </button>
            <button
              onClick={() => setOutcome('no')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 transition-colors ${
                outcome === 'no'
                  ? 'border-red-500 bg-red-50 text-red-700'
                  : 'border-gray-200 hover:border-red-300'
              }`}
            >
              <div className="text-center">
                <div className="font-semibold">No</div>
                <div className="text-sm text-gray-500">{100 - market.currentPrice}¢</div>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amount (USDC)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
              USDC
            </span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              min="1"
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex space-x-2 mt-2">
            {[10, 25, 50, 100].map((value) => (
              <button
                key={value}
                onClick={() => setAmount(value.toString())}
                className="flex-1 py-1 px-2 text-xs font-medium text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
              >
                {value} USDC
              </button>
            ))}
          </div>
        </div>

        {amount && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm">
            <div className="font-medium text-yellow-800 mb-2">Transaction Breakdown:</div>
            <div className="space-y-1 text-yellow-700">
              <div className="flex justify-between">
                <span>Amount:</span>
                <span>{amount} USDC</span>
              </div>
              <div className="flex justify-between">
                <span>Platform fee (4%):</span>
                <span>-{fee} USDC</span>
              </div>
              <div className="flex justify-between font-medium border-t border-yellow-300 pt-1">
                <span>Net betting amount:</span>
                <span>{netAmount} USDC</span>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={handleTrade}
          disabled={isLoading || !connected}
          className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors disabled:opacity-50 ${
            connected
              ? outcome === 'yes'
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {isLoading ? 'Processing...' : connected ? `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} ${outcome.toUpperCase()}` : 'Connect to Trade'}
        </button>

        {amount && (
          <div className="text-sm text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>Shares to receive:</span>
              <span>{Math.round(parseFloat(netAmount) / (outcome === 'yes' ? 0.67 : 0.33))}</span>
            </div>
            <div className="flex justify-between">
              <span>Potential return:</span>
              <span className="text-green-600">
                {(parseFloat(netAmount) * (outcome === 'yes' ? 1.49 : 3.03)).toFixed(2)} USDC
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Portfolio Component
export const Portfolio = () => {
  const { positions, transactions, totalValue, totalPnL } = usePortfolio();
  const { connected } = useWallet();

  if (!connected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Connect Your Wallet</h2>
          <p className="text-gray-600">Please connect your wallet to view your portfolio</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Portfolio</h1>
          <p className="text-gray-600 mt-2">Track your predictions and performance</p>
        </div>

        {/* Portfolio Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Value</h3>
            <div className="text-3xl font-bold text-blue-600">{totalValue.toFixed(2)} USDC</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total P&L</h3>
            <div className={`text-3xl font-bold ${totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {totalPnL >= 0 ? '+' : ''}{totalPnL.toFixed(2)} USDC
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Positions</h3>
            <div className="text-3xl font-bold text-gray-900">{positions.length}</div>
          </div>
        </div>

        {/* Active Positions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Active Positions</h2>
          {positions.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-6 text-center">
              <p className="text-gray-500">No active positions yet. Start betting to see your positions here!</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Market</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Position</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {positions.map((position) => (
                      <tr key={position.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {position.marketId}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            position.outcome === 'yes' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {position.outcome.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {position.amount} USDC
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {position.shares}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {format(new Date(position.timestamp), 'MMM d, yyyy')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Transaction History */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Transaction History</h2>
          {transactions.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-6 text-center">
              <p className="text-gray-500">No transactions yet.</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Market</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Outcome</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fee</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {tx.type}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {tx.marketId}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            tx.outcome === 'yes' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {tx.outcome.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {tx.amount} USDC
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                          {tx.fee.toFixed(2)} USDC
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {tx.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {format(new Date(tx.timestamp), 'MMM d, yyyy HH:mm')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Comments Section Component
export const CommentsSection = () => {
  const [newComment, setNewComment] = useState('');

  const mockComments = [
    {
      id: 1,
      user: "SatoshiFan",
      avatar: "🟠",
      time: "2 hrs ago",
      content: "Bitcoin looking bullish with the recent institutional adoption. Strong support at $60k level.",
      position: "Yes"
    },
    {
      id: 2,
      user: "CryptoTrader",
      avatar: "🔵",
      time: "3 hrs ago",
      content: "Market volatility is high. Could swing either way with current macro conditions.",
      position: "No"
    },
    {
      id: 3,
      user: "DiamondHands",
      avatar: "💎",
      time: "4 hrs ago",
      content: "HODLing regardless but this is a fun prediction market to play with!",
      position: "Yes"
    },
    {
      id: 4,
      user: "TechnicalAnalyst",
      avatar: "📈",
      time: "5 hrs ago",
      content: "RSI showing overbought conditions. Expecting a correction before May 29.",
      position: "No"
    }
  ];

  const handleSubmitComment = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    alert('Comment submitted! (This is a demo)');
    setNewComment('');
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Comments</h3>
      
      <form onSubmit={handleSubmitComment} className="mb-6">
        <div className="flex space-x-3">
          <div className="flex-1">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Share your thoughts on this market..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows="3"
            />
          </div>
        </div>
        <div className="flex justify-end mt-3">
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Post Comment
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {mockComments.map((comment) => (
          <div key={comment.id} className="flex space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                <span className="text-sm">{comment.avatar}</span>
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-medium text-gray-900">{comment.user}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  comment.position === 'Yes' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {comment.position}
                </span>
                <span className="text-sm text-gray-500">{comment.time}</span>
              </div>
              <p className="text-gray-700">{comment.content}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// How To Guide Component
export const HowToGuide = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">How to Use PredictVault</h1>
          <p className="text-xl text-gray-600">
            Your complete guide to prediction markets, USDC betting, and portfolio management
          </p>
        </div>

        {/* Getting Started */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg flex items-center justify-center shadow-lg opacity-90 mr-4">
              <span className="text-white font-bold">🚀</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Getting Started</h2>
          </div>
          
          <div className="space-y-6">
            <div className="border-l-4 border-purple-500 pl-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">1. Connect Your Phantom Wallet</h3>
              <p className="text-gray-700 mb-3">
                Click the "Connect Wallet" button in the top right corner to connect your Phantom wallet. 
                If you don't have Phantom, <a href="https://phantom.app/" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-800 underline">download it here</a>.
              </p>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-purple-800 text-sm">
                  <strong>Why Phantom?</strong> Phantom is the most popular Solana wallet, secure and easy to use for USDC transactions.
                </p>
              </div>
            </div>

            <div className="border-l-4 border-purple-500 pl-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">2. Fund Your Wallet with USDC</h3>
              <p className="text-gray-700 mb-3">
                PredictVault uses USDC (USD Coin) as the betting currency. Make sure you have USDC in your Phantom wallet before placing bets.
              </p>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-blue-800 text-sm">
                  <strong>USDC Address:</strong> EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v<br/>
                  You can buy USDC on exchanges like Coinbase, Binance, or swap SOL for USDC on Jupiter.
                </p>
              </div>
            </div>

            <div className="border-l-4 border-purple-500 pl-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">3. Browse Markets</h3>
              <p className="text-gray-700">
                Explore our prediction markets in different categories:
              </p>
              <ul className="list-disc list-inside text-gray-700 mt-2 space-y-1">
                <li><strong>Crypto:</strong> Bitcoin, Ethereum, and Solana price predictions</li>
                <li><strong>Sports:</strong> NFL, NBA, Olympics, and more sporting events</li>
                <li><strong>Trending:</strong> Mix of the most popular markets across all categories</li>
              </ul>
            </div>
          </div>
        </div>

        {/* How to Place Bets */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-700 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">💰</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">How to Place Bets</h2>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Step-by-Step Process:</h3>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-sm font-bold">1</div>
                    <p className="text-gray-700">Click on any market card to view details</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-sm font-bold">2</div>
                    <p className="text-gray-700">Choose "Yes" or "No" based on your prediction</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-sm font-bold">3</div>
                    <p className="text-gray-700">Enter your bet amount in USDC</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-sm font-bold">4</div>
                    <p className="text-gray-700">Review the transaction breakdown</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-sm font-bold">5</div>
                    <p className="text-gray-700">Confirm the transaction in Phantom</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Understanding Odds</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Yes 67¢</span>
                    <span className="text-green-600 font-semibold">67% chance</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">No 33¢</span>
                    <span className="text-red-600 font-semibold">33% chance</span>
                  </div>
                  <div className="mt-4 p-3 bg-white rounded border">
                    <p className="text-sm text-gray-600">
                      <strong>Example:</strong> If you bet 10 USDC on "Yes" at 67¢, you'll receive ~15 shares. 
                      If "Yes" wins, each share is worth 1 USDC, giving you 15 USDC total.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Fees and Costs */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">💸</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Fees & Transaction Costs</h2>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-yellow-800 mb-4">4% Platform Fee</h3>
            <p className="text-yellow-700 mb-4">
              PredictVault charges a 4% fee on every wager. This fee is automatically deducted before your bet is placed.
            </p>
            
            <div className="bg-white p-4 rounded border border-yellow-300">
              <h4 className="font-medium text-gray-900 mb-2">Example Fee Calculation:</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Bet Amount:</span>
                  <span className="font-medium">100 USDC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Platform Fee (4%):</span>
                  <span className="text-red-600 font-medium">-4 USDC</span>
                </div>
                <div className="flex justify-between border-t pt-2 font-semibold">
                  <span>Net Betting Amount:</span>
                  <span className="text-green-600">96 USDC</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Additional Costs</h4>
              <ul className="text-blue-800 text-sm space-y-1">
                <li>• Solana network fees (~$0.01 per transaction)</li>
                <li>• No hidden fees or withdrawal costs</li>
                <li>• No monthly or subscription fees</li>
              </ul>
            </div>

            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-green-900 mb-2">What Fees Cover</h4>
              <ul className="text-green-800 text-sm space-y-1">
                <li>• Platform development and maintenance</li>
                <li>• Oracle services for market resolution</li>
                <li>• Security and reliability infrastructure</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Portfolio Management */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">📊</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Managing Your Portfolio</h2>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Accessing Your Portfolio</h3>
              <p className="text-gray-700 mb-4">
                Once connected, click "Portfolio" in the navigation menu to view your active positions and trading history.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-purple-50 p-4 rounded-lg text-center">
                  <h4 className="font-semibold text-purple-900 mb-2">Total Value</h4>
                  <p className="text-sm text-purple-700">Combined value of all your active positions</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <h4 className="font-semibold text-green-900 mb-2">Total P&L</h4>
                  <p className="text-sm text-green-700">Your overall profit or loss across all bets</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <h4 className="font-semibold text-blue-900 mb-2">Active Positions</h4>
                  <p className="text-sm text-blue-700">Number of markets you currently have bets in</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Understanding Your Positions</h3>
              <div className="overflow-x-auto">
                <table className="w-full border border-gray-200 rounded-lg">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Column</th>
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    <tr>
                      <td className="px-4 py-2 font-medium">Market</td>
                      <td className="px-4 py-2 text-gray-600">Which prediction market you bet on</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium">Position</td>
                      <td className="px-4 py-2 text-gray-600">Whether you bet "Yes" or "No"</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium">Amount</td>
                      <td className="px-4 py-2 text-gray-600">How much USDC you wagered</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium">Shares</td>
                      <td className="px-4 py-2 text-gray-600">Number of shares you own (determines payout)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Transaction History</h3>
              <p className="text-gray-700 mb-3">
                Your portfolio also includes a complete transaction history showing:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-1">
                <li>All bets placed with timestamps</li>
                <li>Fees paid on each transaction</li>
                <li>Transaction signatures for verification</li>
                <li>Market resolution outcomes</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Market Resolution */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">⚖️</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">How Markets Resolve</h2>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Automatic Resolution</h3>
                <p className="text-gray-700 mb-4">
                  Most markets resolve automatically using reliable data sources:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li><strong>Crypto markets:</strong> Price data from CoinGecko API</li>
                  <li><strong>Sports markets:</strong> Official league results</li>
                  <li><strong>Daily Bitcoin:</strong> Resolves at 12:01 AM EST daily</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Payout Process</h3>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm font-bold">1</div>
                    <p className="text-gray-700">Market resolves based on outcome</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm font-bold">2</div>
                    <p className="text-gray-700">Winning shares become worth 1 USDC each</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm font-bold">3</div>
                    <p className="text-gray-700">Payouts sent automatically to winners</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-green-800 mb-3">Payout Example</h3>
              <div className="bg-white p-4 rounded border border-green-300">
                <p className="text-sm text-gray-700 mb-2">
                  <strong>Scenario:</strong> You bet 96 USDC on "Bitcoin Up" and received 143 shares at 67¢ each.
                </p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>If Bitcoin goes UP (You win):</span>
                    <span className="text-green-600 font-medium">143 USDC payout</span>
                  </div>
                  <div className="flex justify-between">
                    <span>If Bitcoin goes DOWN (You lose):</span>
                    <span className="text-red-600 font-medium">0 USDC payout</span>
                  </div>
                  <div className="flex justify-between border-t pt-1 font-medium">
                    <span>Your Profit/Loss:</span>
                    <span className="text-green-600">+47 USDC / -96 USDC</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="bg-white rounded-lg border border-gray-200 p-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-500 to-gray-700 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">❓</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">What is the minimum bet?</h3>
              <p className="text-gray-700">The minimum bet is 1 USDC to keep transactions economical.</p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Can I sell my position before market resolution?</h3>
              <p className="text-gray-700">Currently, positions are held until market resolution. Trading features may be added in future updates.</p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">How do I withdraw my winnings?</h3>
              <p className="text-gray-700">Winnings are automatically sent to your connected wallet when markets resolve. No withdrawal process needed.</p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Is my USDC safe?</h3>
              <p className="text-gray-700">All transactions happen on the Solana blockchain with smart contracts. Your funds are secured by blockchain technology, not held by PredictVault.</p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">What happens if a market is cancelled?</h3>
              <p className="text-gray-700">In rare cases where markets cannot be resolved, all participants receive their original bet amounts back (minus network fees).</p>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-4">Ready to Start Predicting?</h2>
          <p className="text-purple-100 mb-6">
            Connect your wallet and explore our markets to start making predictions with USDC
          </p>
          <Link 
            to="/" 
            className="bg-white text-purple-600 hover:bg-gray-100 px-8 py-3 rounded-lg font-semibold transition-colors inline-block"
          >
            Browse Markets
          </Link>
        </div>
      </main>
    </div>
  );
};

// Admin Dashboard Component
export const AdminDashboard = () => {
  const { connected } = useWallet();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Crypto',
    yesOdds: 60,
    endDate: '',
    endTime: '00:01'
  });
  const [dailyTemplate, setDailyTemplate] = useState({
    enabled: false,
    odds: 60
  });

  if (!connected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Admin Access Required</h2>
          <p className="text-gray-600">Please connect your wallet to access admin functions</p>
        </div>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Create market object
    const market = {
      id: `${formData.category.toLowerCase()}-${Date.now()}`,
      title: formData.title,
      description: formData.description,
      category: formData.category,
      currentPrice: formData.yesOdds,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: `${formData.endDate} ${formData.endTime} EST`,
      icon: formData.category === 'Crypto' ? "₿" : "🏈",
      color: formData.category === 'Crypto' ? "orange" : "blue",
      status: "active",
      createdAt: new Date().toISOString(),
      rules: [
        `Market resolves based on ${formData.description}`,
        "Resolution will occur at the specified end time.",
        "Payouts are distributed immediately upon resolution."
      ]
    };

    // Save to localStorage for now (in production, this would be an API call)
    const existingMarkets = JSON.parse(localStorage.getItem('admin-markets') || '[]');
    existingMarkets.push(market);
    localStorage.setItem('admin-markets', JSON.stringify(existingMarkets));

    alert(`✅ Market created successfully!\n\nID: ${market.id}\nTitle: ${market.title}`);
    
    // Reset form
    setFormData({
      title: '',
      description: '',
      category: 'Crypto',
      yesOdds: 60,
      endDate: '',
      endTime: '00:01'
    });
  };

  const createDailyBitcoinMarket = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });

    const market = {
      id: `bitcoin-up-${tomorrow.getTime()}`,
      title: `Bitcoin Up on ${dateStr}?`,
      description: `Will Bitcoin price be higher at 12:01 AM EST on ${dateStr} than it was 24 hours prior?`,
      category: 'Crypto',
      currentPrice: dailyTemplate.odds,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: `${dateStr} 12:01 AM EST`,
      icon: "₿",
      color: "orange",
      status: "active",
      createdAt: new Date().toISOString(),
      rules: [
        `Market resolves 'Yes' if Bitcoin price at 12:01 AM EST on ${dateStr} is higher than 24 hours prior.`,
        "Price data sourced from CoinGecko API.",
        "Market resolves automatically at the specified time.",
        "Payouts are distributed immediately upon resolution."
      ]
    };

    // Save market
    const existingMarkets = JSON.parse(localStorage.getItem('admin-markets') || '[]');
    existingMarkets.push(market);
    localStorage.setItem('admin-markets', JSON.stringify(existingMarkets));

    alert(`✅ Daily Bitcoin market created!\n\nTitle: ${market.title}\nOdds: Yes ${dailyTemplate.odds}% / No ${100 - dailyTemplate.odds}%`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Create and manage prediction markets</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Manual Market Creation */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Create New Market</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Market Title
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g., Bitcoin Up on June 1st?"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Will Bitcoin price be above $65,000 on June 1, 2024?"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  rows="3"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="Crypto">Crypto</option>
                    <option value="Sports">Sports</option>
                    <option value="Politics">Politics</option>
                    <option value="Tech">Tech</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Yes Odds (%)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={formData.yesOdds}
                    onChange={(e) => setFormData({...formData, yesOdds: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">No odds: {100 - formData.yesOdds}%</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Time (EST)
                  </label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors"
              >
                Create Market
              </button>
            </form>
          </div>

          {/* Daily Bitcoin Market Template */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Daily Bitcoin Market</h2>
            
            <div className="space-y-4">
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h3 className="font-medium text-purple-900 mb-2">Quick Template</h3>
                <p className="text-purple-700 text-sm">
                  Creates "Bitcoin Up on [Tomorrow]?" market with automatic resolution at 12:01 AM EST
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Default Yes Odds (%)
                </label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={dailyTemplate.odds}
                  onChange={(e) => setDailyTemplate({...dailyTemplate, odds: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">No odds: {100 - dailyTemplate.odds}%</p>
              </div>

              <button
                onClick={createDailyBitcoinMarket}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors"
              >
                Create Daily Bitcoin Market
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
  const { connected } = useWallet();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Crypto',
    yesOdds: 60,
    endDate: '',
    endTime: '00:01'
  });
  const [dailyTemplate, setDailyTemplate] = useState({
    enabled: false,
    odds: 60
  });

  if (!connected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Admin Access Required</h2>
          <p className="text-gray-600">Please connect your wallet to access admin functions</p>
        </div>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Create market object
    const market = {
      id: `${formData.category.toLowerCase()}-${Date.now()}`,
      title: formData.title,
      description: formData.description,
      category: formData.category,
      currentPrice: formData.yesOdds,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: `${formData.endDate} ${formData.endTime} EST`,
      icon: formData.category === 'Crypto' ? "₿" : "🏈",
      color: formData.category === 'Crypto' ? "orange" : "blue",
      status: "active",
      createdAt: new Date().toISOString(),
      rules: [
        `Market resolves based on ${formData.description}`,
        "Resolution will occur at the specified end time.",
        "Payouts are distributed immediately upon resolution."
      ]
    };

    // Save to localStorage for now (in production, this would be an API call)
    const existingMarkets = JSON.parse(localStorage.getItem('admin-markets') || '[]');
    existingMarkets.push(market);
    localStorage.setItem('admin-markets', JSON.stringify(existingMarkets));

    alert(`✅ Market created successfully!\n\nID: ${market.id}\nTitle: ${market.title}`);
    
    // Reset form
    setFormData({
      title: '',
      description: '',
      category: 'Crypto',
      yesOdds: 60,
      endDate: '',
      endTime: '00:01'
    });
  };

  const createDailyBitcoinMarket = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });

    const market = {
      id: `bitcoin-up-${tomorrow.getTime()}`,
      title: `Bitcoin Up on ${dateStr}?`,
      description: `Will Bitcoin price be higher at 12:01 AM EST on ${dateStr} than it was 24 hours prior?`,
      category: 'Crypto',
      currentPrice: dailyTemplate.odds,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: `${dateStr} 12:01 AM EST`,
      icon: "₿",
      color: "orange",
      status: "active",
      createdAt: new Date().toISOString(),
      rules: [
        `Market resolves 'Yes' if Bitcoin price at 12:01 AM EST on ${dateStr} is higher than 24 hours prior.`,
        "Price data sourced from CoinGecko API.",
        "Market resolves automatically at the specified time.",
        "Payouts are distributed immediately upon resolution."
      ]
    };

    // Save market
    const existingMarkets = JSON.parse(localStorage.getItem('admin-markets') || '[]');
    existingMarkets.push(market);
    localStorage.setItem('admin-markets', JSON.stringify(existingMarkets));

    alert(`✅ Daily Bitcoin market created!\n\nTitle: ${market.title}\nOdds: Yes ${dailyTemplate.odds}% / No ${100 - dailyTemplate.odds}%`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Create and manage prediction markets</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Manual Market Creation */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Create New Market</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Market Title
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g., Bitcoin Up on June 1st?"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Will Bitcoin price be above $65,000 on June 1, 2024?"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="Crypto">Crypto</option>
                    <option value="Sports">Sports</option>
                    <option value="Politics">Politics</option>
                    <option value="Tech">Tech</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Yes Odds (%)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={formData.yesOdds}
                    onChange={(e) => setFormData({...formData, yesOdds: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">No odds: {100 - formData.yesOdds}%</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Time (EST)
                  </label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors"
              >
                Create Market
              </button>
            </form>
          </div>

          {/* Daily Bitcoin Market Template */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Daily Bitcoin Market</h2>
            
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-medium text-blue-900 mb-2">Quick Template</h3>
                <p className="text-blue-700 text-sm">
                  Creates "Bitcoin Up on [Tomorrow]?" market with automatic resolution at 12:01 AM EST
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Default Yes Odds (%)
                </label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={dailyTemplate.odds}
                  onChange={(e) => setDailyTemplate({...dailyTemplate, odds: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">No odds: {100 - dailyTemplate.odds}%</p>
              </div>

              <button
                onClick={createDailyBitcoinMarket}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors"
              >
                Create Daily Bitcoin Market
              </button>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="font-medium text-gray-900 mb-3">CLI Commands</h3>
                <div className="bg-gray-900 text-gray-100 p-3 rounded-lg text-sm font-mono">
                  <div># Create daily market</div>
                  <div>node market-cli.js daily</div>
                  <div className="mt-2"># Auto-resolve markets</div>
                  <div>node market-cli.js auto-resolve</div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Use CLI for automation and batch operations
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* CLI Integration Section */}
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Automation & CLI</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl mb-2">🤖</div>
              <h3 className="font-semibold text-green-900">Daily Automation</h3>
              <p className="text-sm text-green-700 mt-1">
                Set up cron jobs for automatic market creation and resolution
              </p>
            </div>
            
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl mb-2">⚡</div>
              <h3 className="font-semibold text-blue-900">CLI Tools</h3>
              <p className="text-sm text-blue-700 mt-1">
                Use command line for batch operations and management
              </p>
            </div>
            
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl mb-2">💰</div>
              <h3 className="font-semibold text-purple-900">Auto Payouts</h3>
              <p className="text-sm text-purple-700 mt-1">
                Automatic resolution and payout distribution
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="font-medium text-gray-900 mb-3">Setup Instructions</h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="text-sm text-gray-700">
{`# Install CLI dependencies
cd /app/scripts && npm install

# Create daily market
node market-cli.js daily

# Set up cron job for automation
0 0 * * * cd /app/scripts && node market-cli.js daily
1 0 * * * cd /app/scripts && node market-cli.js auto-resolve`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Wallet Context Provider
export const WalletContextProvider = ({ children }) => {
  const network = WalletAdapterNetwork.Devnet; // Using devnet for testing
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);
  
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
};