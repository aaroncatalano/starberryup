import React, { useState } from 'react';
import { ChatSystem, LivePlayersList } from './ChatSystem';

// Social Features Container
export const SocialFeatures = ({ marketId }) => {
  const [activeTab, setActiveTab] = useState('chat');

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'chat'
              ? 'bg-white text-purple-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          💬 Live Chat
        </button>
        <button
          onClick={() => setActiveTab('players')}
          className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'players'
              ? 'bg-white text-purple-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          👥 Live Players
        </button>
      </div>

      {/* Content */}
      {activeTab === 'chat' && <ChatSystem marketId={marketId} />}
      {activeTab === 'players' && <LivePlayersList />}
    </div>
  );
};

// Activity Feed Component
export const ActivityFeed = () => {
  const activities = [
    {
      id: 1,
      type: 'wager',
      user: 'BitcoinBull',
      action: 'wagered 50 USDC on',
      market: 'Bitcoin Up July 5',
      outcome: 'YES',
      timestamp: '2 minutes ago'
    },
    {
      id: 2,
      type: 'win',
      user: 'CryptoTrader',
      action: 'won 89.2 USDC from',
      market: 'Bitcoin Up July 1',
      outcome: 'YES',
      timestamp: '5 minutes ago'
    },
    {
      id: 3,
      type: 'wager',
      user: 'SolanaFan',
      action: 'wagered 25 USDC on',
      market: 'Cowboys vs Eagles',
      outcome: 'NO',
      timestamp: '8 minutes ago'
    },
    {
      id: 4,
      type: 'resolve',
      user: 'System',
      action: 'resolved market',
      market: 'Bitcoin Up July 1',
      outcome: 'YES',
      timestamp: '12 minutes ago'
    }
  ];

  const getActivityIcon = (type) => {
    switch (type) {
      case 'wager': return '🎯';
      case 'win': return '🏆';
      case 'resolve': return '✅';
      default: return '📊';
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'wager': return 'text-blue-600 bg-blue-50';
      case 'win': return 'text-green-600 bg-green-50';
      case 'resolve': return 'text-purple-600 bg-purple-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
      
      <div className="space-y-3">
        {activities.map((activity) => (
          <div key={activity.id} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getActivityColor(activity.type)}`}>
              <span className="text-sm">{getActivityIcon(activity.type)}</span>
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-900">
                <span className="font-medium">{activity.user}</span>
                {' '}{activity.action}{' '}
                <span className="font-medium">{activity.market}</span>
                {activity.outcome && (
                  <span className={`ml-1 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    activity.outcome === 'YES' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {activity.outcome}
                  </span>
                )}
              </p>
              <p className="text-xs text-gray-500 mt-1">{activity.timestamp}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 text-center">
        <button className="text-sm text-purple-600 hover:text-purple-700 font-medium">
          View All Activity
        </button>
      </div>
    </div>
  );
};