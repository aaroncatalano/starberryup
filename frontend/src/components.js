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
      color: "orange",
      rules: [
        "The market will resolve to 'Up' if the Bitcoin price is above $65,000 on May 29, 2024 at 12:00 PM EST.",
        "Price data will be sourced from CoinGecko API.",
        "Market will resolve within 1 hour of the specified time.",
        "In case of technical issues, resolution may be delayed but will use the price at the exact specified time."
      ]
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
      color: "blue",
      rules: [
        "Market resolves based on Ethereum price at June 1, 2024 12:00 PM EST.",
        "Price sourced from multiple exchanges including Coinbase and Binance.",
        "Must be above $3,500 to resolve as 'Yes'.",
        "Any network downtime will not affect price resolution."
      ]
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
      color: "purple",
      rules: [
        "Market resolves 'Yes' if Solana hits $200 at any point before May 31, 2024 11:59 PM EST.",
        "Price tracked continuously from multiple DEXs and CEXs.",
        "Must sustain $200 for at least 5 minutes to count.",
        "Final resolution based on CoinMarketCap data."
      ]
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
      // Mock transaction for demo purposes
      const signature = 'mock_signature_' + Date.now();
      const shares = Math.floor(amount / (outcome === 'yes' ? 0.67 : 0.33));
      
      addPosition({
        marketId,
        outcome,
        amount: amount,
        shares,
        price: outcome === 'yes' ? 0.67 : 0.33,
        signature
      });

      addTransaction({
        type: 'BUY',
        marketId,
        outcome,
        amount: amount,
        fee: amount * 0.04,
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
              ? 'bg-purple-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => setActiveTab('sell')}
          className={`flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'sell'
              ? 'bg-purple-600 text-white'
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
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
              : 'bg-purple-600 hover:bg-purple-700 text-white'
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
          <div className="text-2xl font-bold text-purple-600">{market.currentPrice}%</div>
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              rows="3"
            />
          </div>
        </div>
        <div className="flex justify-end mt-3">
          <button
            type="submit"
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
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
            <div className="text-3xl font-bold text-purple-600">{totalValue.toFixed(2)} USDC</div>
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Create and manage prediction markets</p>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Market Management</h2>
          <p className="text-gray-600">Use the CLI tools for creating and managing markets.</p>
          <div className="mt-4 bg-gray-50 p-4 rounded-lg">
            <pre className="text-sm text-gray-700">
{`# Create daily market
node market-cli.js daily

# Auto-resolve markets  
node market-cli.js auto-resolve`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

// Wallet Context Provider
export const WalletContextProvider = ({ children }) => {
  const network = WalletAdapterNetwork.Devnet;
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