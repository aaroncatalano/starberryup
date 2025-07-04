import React, { useState, useEffect, useRef } from 'react';

// Mock wallet hook for chat
const useMockWallet = () => {
  const [connected, setConnected] = useState(false);
  const [publicKey, setPublicKey] = useState(null);

  useEffect(() => {
    // Simulate connected state
    setConnected(true);
    setPublicKey({ toString: () => "A7GZ...qVXFZ" });
  }, []);

  return { connected, publicKey };
};

// Chat System Component
export const ChatSystem = ({ marketId = null }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeUsers, setActiveUsers] = useState([]);
  const { connected, publicKey } = useMockWallet();
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Simulate live users
    const users = [
      { id: 1, name: 'BitcoinBull', wallet: 'A7GZ...qVXFZ', status: 'online' },
      { id: 2, name: 'CryptoTrader', wallet: 'B8H2...rWYG', status: 'online' },
      { id: 3, name: 'PredictorPro', wallet: 'C9I3...sXZH', status: 'online' },
      { id: 4, name: 'SolanaFan', wallet: 'D0J4...tYAI', status: 'online' },
      { id: 5, name: 'MarketMaker', wallet: 'E1K5...uZBJ', status: 'online' }
    ];
    setActiveUsers(users);

    // Simulate incoming messages
    const demoMessages = [
      { id: 1, user: 'BitcoinBull', message: 'Bitcoin looking bullish today! 🚀', timestamp: Date.now() - 300000, type: 'chat' },
      { id: 2, user: 'CryptoTrader', message: 'Just placed 50 USDC on YES', timestamp: Date.now() - 240000, type: 'trade' },
      { id: 3, user: 'PredictorPro', message: 'Anyone checking the technicals?', timestamp: Date.now() - 180000, type: 'chat' },
      { id: 4, user: 'SolanaFan', message: 'Wagered 25 USDC on NO', timestamp: Date.now() - 120000, type: 'trade' },
      { id: 5, user: 'MarketMaker', message: 'Volume is picking up 📈', timestamp: Date.now() - 60000, type: 'chat' }
    ];
    setMessages(demoMessages);
  }, []);

  const sendMessage = () => {
    if (!newMessage.trim() || !connected) return;

    const message = {
      id: Date.now(),
      user: publicKey ? publicKey.toString().slice(0, 8) + '...' : 'Anonymous',
      message: newMessage,
      timestamp: Date.now(),
      type: 'chat',
      isOwn: true
    };

    setMessages(prev => [...prev, message]);
    setNewMessage('');

    // Simulate response
    setTimeout(() => {
      const responses = [
        'Interesting perspective!',
        'I agree with that',
        'What do you think about the charts?',
        'Thanks for sharing!',
        'Good call!'
      ];
      const response = {
        id: Date.now() + 1,
        user: 'CommunityMember',
        message: responses[Math.floor(Math.random() * responses.length)],
        timestamp: Date.now(),
        type: 'chat'
      };
      setMessages(prev => [...prev, response]);
    }, 2000);
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 h-96 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Live Chat {marketId && `- ${marketId}`}
          </h3>
          <p className="text-sm text-gray-600">{activeUsers.length} users online</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-gray-600">Live</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start space-x-3 ${msg.isOwn ? 'justify-end' : ''}`}>
            {!msg.isOwn && (
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">
                  {msg.user.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div className={`max-w-xs lg:max-w-md ${msg.isOwn ? 'order-first' : ''}`}>
              <div className={`rounded-lg p-3 ${
                msg.isOwn 
                  ? 'bg-purple-600 text-white' 
                  : msg.type === 'trade' 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-gray-100'
              }`}>
                {!msg.isOwn && (
                  <div className="flex items-center space-x-2 mb-1">
                    <span className={`text-xs font-medium ${
                      msg.type === 'trade' ? 'text-green-700' : 'text-gray-600'
                    }`}>
                      {msg.user}
                    </span>
                    {msg.type === 'trade' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                        Trade
                      </span>
                    )}
                  </div>
                )}
                <p className={`text-sm ${msg.isOwn ? 'text-white' : 'text-gray-900'}`}>
                  {msg.message}
                </p>
                <p className={`text-xs mt-1 ${
                  msg.isOwn ? 'text-purple-200' : 'text-gray-500'
                }`}>
                  {formatTime(msg.timestamp)}
                </p>
              </div>
            </div>
            {msg.isOwn && (
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">You</span>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200">
        {connected ? (
          <div className="flex space-x-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <button
              onClick={sendMessage}
              disabled={!newMessage.trim()}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        ) : (
          <div className="text-center text-gray-500">
            <p className="text-sm">Connect your wallet to join the chat</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Live Players List Component
export const LivePlayersList = () => {
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    // Simulate live players data
    const livePlayersData = [
      { 
        id: 1, 
        name: 'BitcoinBull', 
        wallet: 'A7GZ...qVXFZ', 
        totalWagers: 2340,
        winRate: 67,
        status: 'online',
        lastSeen: 'Now'
      },
      { 
        id: 2, 
        name: 'CryptoTrader', 
        wallet: 'B8H2...rWYG', 
        totalWagers: 1890,
        winRate: 72,
        status: 'online',
        lastSeen: '2m ago'
      },
      { 
        id: 3, 
        name: 'PredictorPro', 
        wallet: 'C9I3...sXZH', 
        totalWagers: 3456,
        winRate: 58,
        status: 'online',
        lastSeen: 'Now'
      },
      { 
        id: 4, 
        name: 'SolanaFan', 
        wallet: 'D0J4...tYAI', 
        totalWagers: 987,
        winRate: 64,
        status: 'online',
        lastSeen: '1m ago'
      },
      { 
        id: 5, 
        name: 'MarketMaker', 
        wallet: 'E1K5...uZBJ', 
        totalWagers: 5234,
        winRate: 75,
        status: 'online',
        lastSeen: 'Now'
      },
      { 
        id: 6, 
        name: 'DegenTrader', 
        wallet: 'F2L6...vCMK', 
        totalWagers: 1234,
        winRate: 45,
        status: 'online',
        lastSeen: '3m ago'
      }
    ];
    
    setPlayers(livePlayersData);

    // Simulate real-time updates
    const interval = setInterval(() => {
      setPlayers(prev => prev.map(player => ({
        ...player,
        lastSeen: Math.random() > 0.7 ? 'Now' : player.lastSeen
      })));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Live Players</h3>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-gray-600">{players.length} online</span>
        </div>
      </div>

      <div className="space-y-3">
        {players.map((player) => (
          <div key={player.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {player.name.charAt(0)}
                  </span>
                </div>
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
              </div>
              <div>
                <div className="font-medium text-gray-900">{player.name}</div>
                <div className="text-xs text-gray-500">{player.wallet}</div>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-sm font-medium text-gray-900">
                {player.totalWagers} USDC
              </div>
              <div className="text-xs text-gray-500">
                {player.winRate}% win rate
              </div>
              <div className="text-xs text-green-600">
                {player.lastSeen}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-purple-50 rounded-lg">
        <div className="flex items-center justify-between text-sm">
          <span className="text-purple-700 font-medium">Total Volume Today:</span>
          <span className="text-purple-900 font-bold">
            {players.reduce((sum, p) => sum + p.totalWagers, 0).toLocaleString()} USDC
          </span>
        </div>
      </div>
    </div>
  );
};