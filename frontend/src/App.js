import React from 'react';
import './App.css';
import { 
  Header, 
  MarketChart, 
  TradingInterface, 
  CommentsSection, 
  MarketRules,
  WalletContextProvider 
} from './components';

const BitcoinEventPage = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Event Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">₿</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Bitcoin Up or Down on May 29?
              </h1>
              <p className="text-gray-600 mt-1">
                Will Bitcoin be above $65,000 on May 29, 2024 at 12:00 PM EST?
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-6 text-sm text-gray-500">
            <span>$1,234,567 Vol</span>
            <span>May 31</span>
            <span>1,432 traders</span>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Chart and Info */}
          <div className="lg:col-span-2 space-y-8">
            <MarketChart />
            
            {/* Market Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Market Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Yes Price</span>
                    <span className="font-semibold text-green-600">67¢</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">No Price</span>
                    <span className="font-semibold text-red-600">33¢</span>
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
                    <span className="font-semibold">$1.23M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Open Interest</span>
                    <span className="font-semibold">$2.57M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Traders</span>
                    <span className="font-semibold">1,432</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Time Left</span>
                    <span className="font-semibold text-blue-600">2d 14h</span>
                  </div>
                </div>
              </div>
            </div>
            
            <CommentsSection />
            <MarketRules />
          </div>

          {/* Right Column - Trading Interface */}
          <div className="space-y-6">
            <TradingInterface />
            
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
                    { price: "68¢", size: "1,250", total: "$850", type: "yes" },
                    { price: "67¢", size: "2,100", total: "$1,407", type: "yes" },
                    { price: "66¢", size: "890", total: "$587", type: "yes" },
                    { price: "34¢", size: "1,680", total: "$571", type: "no" },
                    { price: "33¢", size: "2,340", total: "$772", type: "no" },
                    { price: "32¢", size: "1,120", total: "$358", type: "no" },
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
                  { action: "Buy Yes", amount: "$150", price: "67¢", time: "2m ago" },
                  { action: "Sell No", amount: "$89", price: "33¢", time: "5m ago" },
                  { action: "Buy Yes", amount: "$250", price: "66¢", time: "8m ago" },
                  { action: "Buy No", amount: "$75", price: "34¢", time: "12m ago" },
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
      <div className="App">
        <BitcoinEventPage />
      </div>
    </WalletContextProvider>
  );
}

export default App;