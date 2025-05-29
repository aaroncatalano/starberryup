import React, { useState, useMemo } from 'react';
import { ConnectionProvider, WalletProvider, useWallet } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js';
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

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// Mock data for Bitcoin event
const bitcoinEventData = {
  title: "Bitcoin Up or Down on May 29?",
  description: "Will Bitcoin be above $65,000 on May 29, 2024 at 12:00 PM EST?",
  currentPrice: 67,
  volume: "$1,234,567",
  traders: 1432,
  liquidity: "$2,567,890",
  endDate: "May 29, 2024 12:00 PM EST",
  rules: [
    "The market will resolve to 'Up' if the Bitcoin price is above $65,000 on May 29, 2024 at 12:00 PM EST.",
    "Price data will be sourced from CoinGecko API.",
    "Market will resolve within 1 hour of the specified time.",
    "In case of technical issues, resolution may be delayed but will use the price at the exact specified time."
  ]
};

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

// Chart data for price movement
const chartData = {
  labels: ['May 26', 'May 27', 'May 28', 'May 29'],
  datasets: [
    {
      label: 'Chance %',
      data: [45, 52, 61, 67],
      borderColor: '#3B82F6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4,
      fill: true,
    },
  ],
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      mode: 'index',
      intersect: false,
    },
  },
  scales: {
    x: {
      display: true,
      grid: {
        display: false,
      },
    },
    y: {
      display: true,
      min: 0,
      max: 100,
      grid: {
        color: 'rgba(0, 0, 0, 0.1)',
      },
      ticks: {
        callback: function(value) {
          return value + '%';
        },
      },
    },
  },
  interaction: {
    mode: 'nearest',
    axis: 'x',
    intersect: false,
  },
};

// Header Component
export const Header = () => {
  const { connected, publicKey, disconnect } = useWallet();
  
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">P</span>
                </div>
                <span className="text-xl font-bold text-gray-900">Polymarket</span>
              </div>
            </div>
            <nav className="hidden md:ml-8 md:flex md:space-x-8">
              <a href="#" className="text-gray-900 hover:text-blue-600 px-3 py-2 text-sm font-medium">
                Trending
              </a>
              <a href="#" className="text-gray-500 hover:text-blue-600 px-3 py-2 text-sm font-medium">
                New
              </a>
              <a href="#" className="text-gray-500 hover:text-blue-600 px-3 py-2 text-sm font-medium">
                Politics
              </a>
              <a href="#" className="text-gray-500 hover:text-blue-600 px-3 py-2 text-sm font-medium">
                Sports
              </a>
              <a href="#" className="text-gray-500 hover:text-blue-600 px-3 py-2 text-sm font-medium">
                Crypto
              </a>
              <a href="#" className="text-gray-500 hover:text-blue-600 px-3 py-2 text-sm font-medium">
                Tech
              </a>
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="hidden md:flex items-center space-x-4">
              <button className="text-gray-500 hover:text-blue-600 px-3 py-2 text-sm font-medium">
                Portfolio
              </button>
            </div>
            <WalletButton />
          </div>
        </div>
      </div>
    </header>
  );
};

// Wallet Button Component
export const WalletButton = () => {
  const { connected, publicKey, disconnect } = useWallet();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      if (window.solana && window.solana.isPhantom) {
        await window.solana.connect();
      } else {
        alert('Please install Phantom wallet!');
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    }
    setIsConnecting(false);
  };

  const handleDisconnect = () => {
    disconnect();
  };

  if (connected && publicKey) {
    return (
      <div className="flex items-center space-x-2">
        <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
          {publicKey.toString().slice(0, 4)}...{publicKey.toString().slice(-4)}
        </div>
        <button
          onClick={handleDisconnect}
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
      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
    >
      {isConnecting ? 'Connecting...' : 'Connect Wallet'}
    </button>
  );
};

// Trading Interface Component
export const TradingInterface = () => {
  const [activeTab, setActiveTab] = useState('buy');
  const [amount, setAmount] = useState('');
  const [outcome, setOutcome] = useState('yes');
  const { connected } = useWallet();

  const handleTrade = () => {
    if (!connected) {
      alert('Please connect your wallet first!');
      return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      alert('Please enter a valid amount!');
      return;
    }

    // Mock transaction
    alert(`Mock ${activeTab} order placed: $${amount} on ${outcome.toUpperCase()}`);
  };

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
                <div className="text-sm text-gray-500">67¢</div>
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
                <div className="text-sm text-gray-500">33¢</div>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amount
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
              $
            </span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex space-x-2 mt-2">
            {[10, 25, 50, 100].map((value) => (
              <button
                key={value}
                onClick={() => setAmount(value.toString())}
                className="flex-1 py-1 px-2 text-xs font-medium text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
              >
                ${value}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleTrade}
          className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors ${
            connected
              ? outcome === 'yes'
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {connected ? `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} ${outcome.toUpperCase()}` : 'Connect to Trade'}
        </button>

        {amount && (
          <div className="text-sm text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>Shares to receive:</span>
              <span>{Math.round(parseFloat(amount) / (outcome === 'yes' ? 0.67 : 0.33))}</span>
            </div>
            <div className="flex justify-between">
              <span>Potential return:</span>
              <span className="text-green-600">
                ${(parseFloat(amount) * (outcome === 'yes' ? 1.49 : 3.03)).toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Market Chart Component
export const MarketChart = () => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Market Price</h3>
          <div className="flex items-center space-x-2">
            <span className="text-3xl font-bold text-blue-600">67%</span>
            <span className="text-sm text-green-600 bg-green-100 px-2 py-1 rounded">
              +5.2%
            </span>
          </div>
        </div>
        <div className="text-sm text-gray-500">
          Last updated: 2 mins ago
        </div>
      </div>
      
      <div className="h-64">
        <Line data={chartData} options={chartOptions} />
      </div>
      
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200">
        <div className="text-center">
          <div className="text-sm text-gray-500">Volume</div>
          <div className="font-semibold">{bitcoinEventData.volume}</div>
        </div>
        <div className="text-center">
          <div className="text-sm text-gray-500">Traders</div>
          <div className="font-semibold">{bitcoinEventData.traders}</div>
        </div>
        <div className="text-center">
          <div className="text-sm text-gray-500">Liquidity</div>
          <div className="font-semibold">{bitcoinEventData.liquidity}</div>
        </div>
      </div>
    </div>
  );
};

// Comments Section Component
export const CommentsSection = () => {
  const [newComment, setNewComment] = useState('');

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

// Market Rules Component
export const MarketRules = () => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Rules</h3>
      <div className="space-y-3">
        {bitcoinEventData.rules.map((rule, index) => (
          <div key={index} className="flex space-x-3">
            <div className="flex-shrink-0">
              <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                {index + 1}
              </div>
            </div>
            <p className="text-gray-700 text-sm leading-relaxed">{rule}</p>
          </div>
        ))}
      </div>
      
      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="text-sm text-gray-600">
          <strong>Market End:</strong> {bitcoinEventData.endDate}
        </div>
      </div>
    </div>
  );
};

// Wallet Context Provider
export const WalletContextProvider = ({ children }) => {
  const network = WalletAdapterNetwork.Mainnet;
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