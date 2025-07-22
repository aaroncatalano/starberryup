import React from 'react';
import { BrowserRouter as Router, Routes, Route, useParams } from 'react-router-dom';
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
import './App.css';
import { 
  Header, 
  MarketChart, 
  TradingInterface, 
  CommentsSection, 
  MarketRules,
  MarketCard,
  Portfolio,
  AdminDashboard,
  HowToGuide,
  WalletContextProvider 
} from './components';
import { SocialFeatures, ActivityFeed } from './SocialFeatures';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// Mock markets data - Only active markets
const mockMarkets = {
  crypto: [
    {
      id: 'bitcoin-up-july-1',
      title: "Bitcoin Up or Down on July 1?",
      description: "Will Bitcoin be up for the day on July 1?",
      category: 'Crypto',
      currentPrice: 65,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: "July 1 11:59 PM EST",
      icon: "₿",
      color: "orange"
    },
    {
      id: 'bitcoin-up-july-5',
      title: "Bitcoin Up or Down on July 5?",
      description: "Will Bitcoin be up for the day on July 5?",
      category: 'Crypto',
      currentPrice: 65,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: "July 5 11:59 PM EST",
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
      color: "blue",
      rules: [
        "Market resolves based on Ethereum price at June 1, 2024 12:00 PM EST.",
        "Price sourced from multiple exchanges including Coinbase and Binance.",
        "Must be above $3,500 to resolve as 'Yes'.",
        "Any network downtime will not affect price resolution."
      ]
    }
  ],
  sports: [
    {
      id: 'new-england-patriots-vs-buffalo-bills-9-2-2024',
      title: "New England Patriots vs Buffalo Bills - 9/2/2024",
      description: "Will New England Patriots beat Buffalo Bills on 9/2/2024?",
      category: 'Sports',
      currentPrice: 50,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: "9/2/2024",
      icon: "🏈",
      color: "blue",
      rules: [
        "Market resolves 'Yes' if New England Patriots wins the game.",
        "Based on final score at end of regulation + overtime.",
        "Data sourced from official NFL API.",
        "Payouts distributed after game conclusion."
      ]
    },
    {
      id: 'green-bay-packers-vs-chicago-bears-9-3-2024',
      title: "Green Bay Packers vs Chicago Bears - 9/3/2024",
      description: "Will Green Bay Packers beat Chicago Bears on 9/3/2024?",
      category: 'Sports',
      currentPrice: 50,
      volume: "$0",
      traders: 0,
      liquidity: "$0",
      endDate: "9/3/2024",
      icon: "🏈",
      color: "blue",
      rules: [
        "Market resolves 'Yes' if Green Bay Packers wins the game.",
        "Based on final score at end of regulation + overtime.",
        "Data sourced from official NFL API.",
        "Payouts distributed after game conclusion."
      ]
    }
  ]
};

// Get all markets for homepage
const getAllMarkets = () => {
  return [...mockMarkets.crypto, ...mockMarkets.sports];
};

// Find market by ID
const findMarketById = (id) => {
  const allMarkets = getAllMarkets();
  return allMarkets.find(market => market.id === id);
};

// Homepage Component
const HomePage = () => {
  const allMarkets = getAllMarkets();
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Trending Markets</h1>
          <p className="text-gray-600">Bet on your predictions about future events with USDC</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allMarkets.map((market) => (
            <MarketCard key={market.id} market={market} />
          ))}
        </div>
      </main>
    </div>
  );
};

// Category Pages
const CategoryPage = ({ category }) => {
  const markets = mockMarkets[category] || [];
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 capitalize">{category} Markets</h1>
          <p className="text-gray-600">Predictions related to {category}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {markets.map((market) => (
            <MarketCard key={market.id} market={market} />
          ))}
        </div>
      </main>
    </div>
  );
};

// Market Detail Page Component
const MarketDetailPage = () => {
  const { id } = useParams();
  const market = findMarketById(id);

  if (!market) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Market Not Found</h1>
            <p className="text-gray-600 mt-2">The requested market does not exist.</p>
          </div>
        </div>
      </div>
    );
  }

  const chartData = {
    labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4'],
    datasets: [
      {
        label: 'Chance %',
        data: [45, 52, 61, market.currentPrice],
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Event Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className={`w-12 h-12 bg-${market.color}-500 rounded-lg flex items-center justify-center`}>
              <span className="text-white font-bold text-xl">{market.icon}</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{market.title}</h1>
              <p className="text-gray-600 mt-1">{market.description}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-6 text-sm text-gray-500">
            <span>{market.volume} Vol</span>
            <span>{market.endDate}</span>
            <span>{market.traders} traders</span>
          </div>
        </div>

        {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-8">
        {/* Main Content - Market Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Price Chart */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Price Chart</h3>
            <div style={{ height: '300px' }}>
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>

          {/* Market Rules */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Market Rules</h3>
            <ul className="space-y-2">
              {(market.rules || []).map((rule, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-blue-500 mr-2">•</span>
                  <span className="text-gray-700 text-sm">{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Trading Interface */}
        <div className="lg:col-span-1">
          <TradingInterface market={market} />
        </div>

        {/* Social Features */}
        <div className="lg:col-span-1">
          <SocialFeatures marketId={market.id} />
        </div>
      </div>

      {/* Activity Feed */}
      <div className="mt-8">
        <ActivityFeed />
      </div>
      </main>
    </div>
  );
};

function App() {
  return (
    <WalletContextProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/crypto" element={<CategoryPage category="crypto" />} />
            <Route path="/sports" element={<CategoryPage category="sports" />} />
            <Route path="/how-to" element={<HowToGuide />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/market/:id" element={<MarketDetailPage />} />
          </Routes>
        </div>
      </Router>
    </WalletContextProvider>
  );
}

export default App;