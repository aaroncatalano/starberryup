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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Chart and Info */}
          <div className="lg:col-span-2 space-y-8">
            {/* Market Chart */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Market Price</h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-3xl font-bold text-blue-600">{market.currentPrice}%</span>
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
                  <div className="font-semibold">{market.volume}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500">Traders</div>
                  <div className="font-semibold">{market.traders}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500">Liquidity</div>
                  <div className="font-semibold">{market.liquidity}</div>
                </div>
              </div>
            </div>
            
            {/* Market Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Market Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Yes Price</span>
                    <span className="font-semibold text-green-600">{market.currentPrice}¢</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">No Price</span>
                    <span className="font-semibold text-red-600">{100 - market.currentPrice}¢</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">24h Volume</span>
                    <span className="font-semibold">$234,567</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">24h Change</span>
                    <span className="font-semibold text-green-600">+5.2%</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Volume</span>
                    <span className="font-semibold">{market.volume}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Open Interest</span>
                    <span className="font-semibold">{market.liquidity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Traders</span>
                    <span className="font-semibold">{market.traders}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Time Left</span>
                    <span className="font-semibold text-blue-600">2d 14h</span>
                  </div>
                </div>
              </div>
            </div>
            
            <CommentsSection />
            
            {/* Market Rules */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Rules</h3>
              <div className="space-y-3">
                {(market.rules || []).map((rule, index) => (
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
                  <strong>Market End:</strong> {market.endDate}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Trading Interface */}
          <div className="space-y-6">
            <TradingInterface market={market} />
            
            {/* Order Book Preview */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Book</h3>
              <div className="space-y-2">
                <div className="text-sm font-medium text-gray-600 grid grid-cols-3 gap-4">
                  <span>Price</span>
                  <span>Size</span>
                  <span>Total</span>
                </div>
                {/* Mock order book data */}
                <div className="space-y-1">
                  {[
                    { price: `${market.currentPrice + 1}¢`, size: "1,250", total: "$850", type: "yes" },
                    { price: `${market.currentPrice}¢`, size: "2,100", total: "$1,407", type: "yes" },
                    { price: `${market.currentPrice - 1}¢`, size: "890", total: "$587", type: "yes" },
                    { price: `${100 - market.currentPrice + 1}¢`, size: "1,680", total: "$571", type: "no" },
                    { price: `${100 - market.currentPrice}¢`, size: "2,340", total: "$772", type: "no" },
                    { price: `${100 - market.currentPrice - 1}¢`, size: "1,120", total: "$358", type: "no" },
                  ].map((order, index) => (
                    <div key={index} className={`text-sm grid grid-cols-3 gap-4 py-1 ${
                      order.type === 'yes' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      <span>{order.price}</span>
                      <span className="text-gray-600">{order.size}</span>
                      <span className="text-gray-600">{order.total}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Recent Activity */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
              <div className="space-y-3 text-sm">
                {[
                  { action: "Buy Yes", amount: "$150", price: `${market.currentPrice}¢`, time: "2m ago" },
                  { action: "Sell No", amount: "$89", price: `${100 - market.currentPrice}¢`, time: "5m ago" },
                  { action: "Buy Yes", amount: "$250", price: `${market.currentPrice - 1}¢`, time: "8m ago" },
                  { action: "Buy No", amount: "$75", price: `${100 - market.currentPrice + 1}¢`, time: "12m ago" },
                ].map((activity, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <div className="flex space-x-2">
                      <span className={`font-medium ${
                        activity.action.includes('Yes') ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {activity.action}
                      </span>
                      <span className="text-gray-600">{activity.amount}</span>
                    </div>
                    <div className="text-gray-500 text-xs">
                      {activity.time}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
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