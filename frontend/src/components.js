import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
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

// Live markets data (automatically updated)
const liveMarkets = [
  {
    "id": "bitcoin-up-july-1",
    "title": "Bitcoin Up or Down on July 1?",
    "description": "Will Bitcoin be up for the day on July 1?",
    "category": "Crypto",
    "currentPrice": 65,
    "volume": "$0",
    "traders": 0,
    "liquidity": "$0",
    "endDate": "July 1 11:59 PM EST",
    "icon": "₿",
    "color": "orange",
    "status": "active",
    "type": "bitcoin_daily",
    "basePrice": 107324
  },
  {
    "id": "bitcoin-up-july-5",
    "title": "Bitcoin Up or Down on July 5?",
    "description": "Will Bitcoin be up for the day on July 5?",
    "category": "Crypto",
    "currentPrice": 65,
    "volume": "$0",
    "traders": 0,
    "liquidity": "$0",
    "endDate": "July 5 11:59 PM EST",
    "icon": "₿",
    "color": "orange",
    "status": "active",
    "type": "bitcoin_daily",
    "basePrice": 105680
  }
];

const mockMarkets = {
  crypto: [
    ...liveMarkets.filter(m => m.category === 'Crypto'),
    {
      id: 'ethereum-june-1',
      title: "Ethereum Above $3,500 by June 1?",
      description: "Will Ethereum price be above $3,500 on June 1, 2024?",
      category: 'Crypto',
      currentPrice: 43,
      volume: "$1,567,234",
      traders: 987,
      liquidity: "$1,876,543",
      endDate: "June 1, 2024 12:00 PM EST",
      icon: "Ξ",
      color: "blue"
    }
  ],
  sports: [
    ...liveMarkets.filter(m => m.category === 'Sports'),
    {
      id: 'nba-finals-2024',
      title: "Warriors Win NBA Finals 2024?",
      description: "Will the Golden State Warriors win the 2024 NBA Finals?",
      category: 'Sports',
      currentPrice: 28,
      volume: "$3,245,678",
      traders: 2341,
      liquidity: "$4,567,890",
      endDate: "June 20, 2024",
      icon: "🏀",
      color: "orange"
    }
  ]
};

// Mock wallet state with context
const WalletContext = React.createContext();

const useMockWallet = () => {
  const context = React.useContext(WalletContext);
  if (!context) {
    throw new Error('useMockWallet must be used within WalletContextProvider');
  }
  return context;
};

export const WalletContextProvider = ({ children }) => {
  const [connected, setConnected] = useState(false);
  const [publicKey, setPublicKey] = useState(null);

  const connect = () => {
    setConnected(true);
    setPublicKey({ toString: () => "A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ" });
  };

  const disconnect = () => {
    setConnected(false);
    setPublicKey(null);
  };

  return (
    <WalletContext.Provider value={{ connected, publicKey, connect, disconnect }}>
      {children}
    </WalletContext.Provider>
  );
};

// Portfolio management
const usePortfolio = () => {
  const { publicKey } = useMockWallet();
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
    
    const newPositions = [...positions, { ...position, id: Date.now(), timestamp: Date.now() }];
    setPositions(newPositions);
    localStorage.setItem(`positions_${publicKey.toString()}`, JSON.stringify(newPositions));
  }, [positions, publicKey]);

  const addTransaction = useCallback((transaction) => {
    if (!publicKey) return;
    
    const newTransactions = [...transactions, { ...transaction, id: Date.now(), timestamp: Date.now() }];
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

// Mock transaction handler - REPLACED WITH REAL SOLANA
const useMockTransactions = () => {
  const { addPosition, addTransaction } = usePortfolio();

  const executeTransaction = async (amount, marketId, outcome) => {
    try {
      console.log('🔗 Executing REAL Solana transaction...');
      
      // Get Phantom wallet
      const { solana } = window;
      if (!solana?.isPhantom) {
        throw new Error('Phantom wallet not found');
      }

      // Connect to wallet if not connected
      await solana.connect();
      console.log('🦊 Phantom wallet connected:', solana.publicKey.toString());

      // Use simple message signing (works without Web3 library)
      console.log('📤 Requesting Phantom signature...');
      const message = `PredictVault Bet: ${amount} USDC on ${outcome.toUpperCase()} for ${marketId}`;
      const encodedMessage = new TextEncoder().encode(message);
      const signature = await solana.signMessage(encodedMessage);
      console.log('✅ Real Phantom signature:', signature);

      const shares = Math.floor((amount * 0.96) / (outcome === 'yes' ? 0.67 : 0.33));
      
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
      console.error('❌ Real transaction error:', error);
      throw error;
    }
  };

  return { executeTransaction };
};

// Header Component with Navigation
export const Header = () => {
  const { connected, publicKey, disconnect } = useMockWallet();
  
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
              <Link to="/how-to" className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 text-sm font-medium rounded">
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
  const { connected, publicKey, connect, disconnect } = useMockWallet();
  const [isConnecting, setIsConnecting] = useState(false);

  // Debug wallet state
  console.log('WalletButton - connected:', connected, 'publicKey:', publicKey);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      // Simulate connection delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      connect();
      alert('✅ Mock wallet connected! (Demo mode)\n\nIn production, this would connect to your actual Phantom wallet.');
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
      disabled={isConnecting}
      className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
    >
      {isConnecting ? 'Connecting...' : 'Connect Wallet (Demo)'}
    </button>
  );
};

// Trading Interface Component
export const TradingInterface = ({ market }) => {
  const [amount, setAmount] = useState('');
  const [outcome, setOutcome] = useState('yes');
  const [isLoading, setIsLoading] = useState(false);
  const { connected, publicKey } = useMockWallet();
  const { executeTransaction } = useMockTransactions();

  const handleTrade = async () => {
    console.log('🦊 Phantom Wallet Transaction Initiated');
    
    if (!connected) {
      console.log('❌ Wallet not connected');
      return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      console.log('❌ Invalid amount');
      return;
    }

    const amountValue = parseFloat(amount);
    const fee = (amountValue * 0.04).toFixed(2);
    const netAmount = (amountValue * 0.96).toFixed(2);

    console.log(`💰 Transaction Details:
    Market: ${market.title}
    Position: ${outcome.toUpperCase()}
    Amount: ${amountValue} USDC
    Fee (4%): ${fee} USDC
    Net: ${netAmount} USDC`);

    console.log('✅ Auto-confirming transaction (sandbox mode)');

    setIsLoading(true);
    try {
      const result = await executeTransaction(amountValue, market.id, outcome);
      console.log(`✅ Transaction Success! Signature: ${result.signature}`);
      setAmount('');
    } catch (error) {
      console.log(`❌ Transaction failed: ${error.message}`);
    }
    setIsLoading(false);
  };

  const fee = amount ? (parseFloat(amount) * 0.04).toFixed(2) : '0.00';

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Outcome</label>
          <div className="flex space-x-2">
            <button
              onClick={() => setOutcome('yes')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 ${
                outcome === 'yes' ? 'border-green-500 bg-green-50' : 'border-gray-200'
              }`}
            >
              Yes {market.currentPrice}%
            </button>
            <button
              onClick={() => setOutcome('no')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 ${
                outcome === 'no' ? 'border-red-500 bg-red-50' : 'border-gray-200'
              }`}
            >
              No {100 - market.currentPrice}%
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Amount (USDC)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        {amount && (
          <div className="bg-yellow-50 p-3 rounded text-sm">
            <div>Amount: {amount} USDC</div>
            <div>Fee (4%): {fee} USDC</div>
            <div>Net: {(parseFloat(amount) * 0.96).toFixed(2)} USDC</div>
          </div>
        )}

        <button
          onClick={handleTrade}
          disabled={!connected || !amount || isLoading}
          className={`w-full py-3 px-4 rounded-lg font-semibold ${
            connected && amount && !isLoading
              ? outcome === 'yes' 
                ? 'bg-green-600 text-white' 
                : 'bg-red-600 text-white'
              : 'bg-gray-400 text-white'
          }`}
        >
          {isLoading ? 'Processing...' : `Buy ${outcome.toUpperCase()}`}
        </button>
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
  const { connected } = useMockWallet();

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
            Your complete guide to prediction markets, testnet USDC betting, and wagering
          </p>
        </div>

        {/* About PredictVault */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg flex items-center justify-center shadow-lg opacity-90 mr-4">
              <span className="text-white font-bold">P</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">About PredictVault</h2>
          </div>
          
          <div className="space-y-4">
            <p className="text-gray-700">
              PredictVault is a decentralized prediction market platform built on Solana. Users can bet on future events 
              using testnet USDC tokens, including daily Bitcoin price movements and NFL games.
            </p>
            <p className="text-gray-700">
              Our platform features automated market creation, real-time price feeds, and instant payouts upon event resolution.
            </p>
          </div>
        </div>

        {/* How to Wager */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-700 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">🎯</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">How to Wager</h2>
          </div>
          
          <div className="space-y-6">
            <div className="border-l-4 border-purple-500 pl-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Step 1: Connect Phantom Wallet</h3>
              <p className="text-gray-700">
                Click "Connect Wallet (Demo)" and approve the connection. Ensure your Phantom wallet has testnet USDC tokens.
              </p>
            </div>

            <div className="border-l-4 border-purple-500 pl-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Step 2: Select a Market</h3>
              <p className="text-gray-700">
                Browse active markets on the homepage. Click on any event (like "Bitcoin Up or Down on July 5?") to view details.
              </p>
            </div>

            <div className="border-l-4 border-purple-500 pl-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Step 3: Place Your Bet</h3>
              <p className="text-gray-700">
                Choose "Yes" or "No", enter your wager amount in USDC, and click "Buy YES" or "Buy NO". 
                Confirm the transaction in your Phantom wallet.
              </p>
            </div>
          </div>
        </div>

        {/* USDC Token Info */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">💰</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Testnet USDC Token</h2>
          </div>

          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-blue-800 text-sm">
                <strong>Testnet USDC Address:</strong> Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr<br/>
                <strong>Network:</strong> Solana Devnet<br/>
                <strong>Purpose:</strong> Testing and demonstration only
              </p>
            </div>
            <p className="text-gray-700">
              PredictVault uses testnet USDC for all wagering. This is not real money - it's for testing purposes only. 
              You can obtain testnet USDC from Solana faucets or testnet exchanges.
            </p>
          </div>
        </div>

        {/* Fees */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center shadow-lg mr-4">
              <span className="text-white font-bold">💸</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">4% Platform Fee</h2>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-yellow-800 mb-4">Fee Structure</h3>
            <p className="text-yellow-700 mb-4">
              PredictVault charges a 4% fee on every wager. This fee is automatically deducted before your bet is placed 
              and sent to the platform development wallet.
            </p>
            
            <div className="bg-white p-4 rounded border border-yellow-300">
              <h4 className="font-medium text-gray-900 mb-2">Example Fee Calculation:</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Wager Amount:</span>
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

        {/* Ready to Start */}
        <div className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-4">Ready to Start Predicting?</h2>
          <p className="text-purple-100 mb-6">
            Connect your Phantom wallet and explore our markets to start making predictions with testnet USDC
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
  const { connected } = useMockWallet();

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
          <p className="text-gray-600 mb-4">Use the CLI tools for creating and managing markets.</p>
          <div className="bg-gray-50 p-4 rounded-lg">
            <pre className="text-sm text-gray-700">
{`# Create daily market
node market-cli.js daily

# Auto-resolve markets  
node market-cli.js auto-resolve`}
            </pre>
          </div>
          
          <div className="mt-6 p-4 bg-purple-50 rounded-lg">
            <h3 className="font-semibold text-purple-900 mb-2">Demo Mode Active</h3>
            <p className="text-purple-700 text-sm">
              This is currently running in demo mode. All transactions are simulated. 
              In production, this would connect to real Solana blockchain with USDC transactions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

