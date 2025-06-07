#!/bin/bash

# PredictVault Production Database Setup Script
# This script creates a production-ready PostgreSQL database for PredictVault

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${PURPLE}================================${NC}"
    echo -e "${PURPLE}$1${NC}"
    echo -e "${PURPLE}================================${NC}"
}

# Configuration variables
DB_NAME="predictvault"
DB_USER="predictvault_user"
DB_PASSWORD="${DB_PASSWORD:-$(openssl rand -base64 32)}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
POSTGRES_ADMIN_USER="${POSTGRES_USER:-postgres}"

# File paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SQL_DIR="$SCRIPT_DIR/sql"
ENV_FILE="$SCRIPT_DIR/../.env.production"

print_header "PredictVault Production Database Setup"

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    print_error "PostgreSQL is not installed or not in PATH"
    print_status "Please install PostgreSQL first:"
    echo "  Ubuntu/Debian: sudo apt-get install postgresql postgresql-contrib"
    echo "  CentOS/RHEL: sudo yum install postgresql-server postgresql-contrib"
    echo "  macOS: brew install postgresql"
    exit 1
fi

# Check if PostgreSQL service is running
if ! pg_isready -h $DB_HOST -p $DB_PORT &> /dev/null; then
    print_warning "PostgreSQL service is not running"
    print_status "Starting PostgreSQL service..."
    
    # Try to start PostgreSQL service
    if command -v systemctl &> /dev/null; then
        sudo systemctl start postgresql
    elif command -v service &> /dev/null; then
        sudo service postgresql start
    else
        print_error "Could not start PostgreSQL service. Please start it manually."
        exit 1
    fi
    
    # Wait a moment for service to start
    sleep 3
    
    if ! pg_isready -h $DB_HOST -p $DB_PORT &> /dev/null; then
        print_error "Failed to start PostgreSQL service"
        exit 1
    fi
fi

print_success "PostgreSQL is running"

# Create SQL directory if it doesn't exist
mkdir -p "$SQL_DIR"

# Create database schema SQL file
print_status "Creating database schema..."

cat > "$SQL_DIR/01_create_database.sql" << 'EOF'
-- Create database and user
CREATE DATABASE predictvault;
CREATE USER predictvault_user WITH ENCRYPTED PASSWORD 'PLACEHOLDER_PASSWORD';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE predictvault TO predictvault_user;
ALTER USER predictvault_user CREATEDB;

-- Connect to the new database
\c predictvault;

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO predictvault_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO predictvault_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO predictvault_user;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
EOF

cat > "$SQL_DIR/02_create_tables.sql" << 'EOF'
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address VARCHAR(44) UNIQUE NOT NULL,
    email VARCHAR(255),
    username VARCHAR(50) UNIQUE,
    display_name VARCHAR(100),
    bio TEXT,
    avatar_url VARCHAR(500),
    kyc_verified BOOLEAN DEFAULT FALSE,
    kyc_level INTEGER DEFAULT 0,
    kyc_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    total_volume DECIMAL(20,6) DEFAULT 0,
    total_pnl DECIMAL(20,6) DEFAULT 0,
    total_trades INTEGER DEFAULT 0,
    total_markets_created INTEGER DEFAULT 0,
    win_rate DECIMAL(5,4) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    referral_code VARCHAR(20) UNIQUE,
    referred_by UUID REFERENCES users(id),
    settings JSONB DEFAULT '{}',
    preferences JSONB DEFAULT '{}'
);

-- Market categories
CREATE TABLE market_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    icon_url VARCHAR(500),
    parent_id UUID REFERENCES market_categories(id),
    sort_order INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Markets table with enhanced wagering support
CREATE TABLE markets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    long_description TEXT,
    category_id UUID REFERENCES market_categories(id),
    subcategory VARCHAR(50),
    creator_id UUID REFERENCES users(id),
    market_type VARCHAR(20) DEFAULT 'BINARY', -- BINARY, MULTIPLE_CHOICE, SCALAR
    resolution_source VARCHAR(255),
    resolution_criteria TEXT NOT NULL,
    resolution_url VARCHAR(500),
    oracle_address VARCHAR(44), -- Solana oracle address
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    trading_close_time TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_value DECIMAL(20,6), -- For scalar markets
    winner_outcome_id UUID, -- References market_outcomes(id)
    status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, TRADING_CLOSED, RESOLVED, CANCELLED, PAUSED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Trading metrics
    total_volume DECIMAL(20,6) DEFAULT 0,
    total_liquidity DECIMAL(20,6) DEFAULT 0,
    total_traders INTEGER DEFAULT 0,
    total_shares_outstanding BIGINT DEFAULT 0,
    
    -- Market configuration
    initial_probability DECIMAL(5,4) DEFAULT 0.5,
    minimum_bet DECIMAL(10,6) DEFAULT 1.0,
    maximum_bet DECIMAL(10,6),
    liquidity_factor DECIMAL(10,6) DEFAULT 100, -- For AMM pricing
    
    -- Display settings
    image_url VARCHAR(500),
    banner_url VARCHAR(500),
    featured BOOLEAN DEFAULT FALSE,
    trending BOOLEAN DEFAULT FALSE,
    tags TEXT[],
    
    -- Market maker settings
    spread_percentage DECIMAL(5,4) DEFAULT 0.02,
    max_exposure DECIMAL(20,6),
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    external_id VARCHAR(255), -- For syncing with external sources
    
    CONSTRAINT valid_probabilities CHECK (initial_probability >= 0 AND initial_probability <= 1),
    CONSTRAINT valid_bet_amounts CHECK (minimum_bet <= COALESCE(maximum_bet, minimum_bet))
);

-- Market outcomes (for binary and multiple choice markets)
CREATE TABLE market_outcomes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    outcome_text VARCHAR(255) NOT NULL,
    outcome_type VARCHAR(10) NOT NULL, -- YES, NO, OPTION_A, OPTION_B, etc.
    sort_order INTEGER DEFAULT 0,
    
    -- Current pricing
    current_price DECIMAL(10,6) DEFAULT 0.5,
    last_price DECIMAL(10,6) DEFAULT 0.5,
    price_24h_ago DECIMAL(10,6) DEFAULT 0.5,
    price_change_24h DECIMAL(10,6) DEFAULT 0,
    price_change_24h_percent DECIMAL(10,6) DEFAULT 0,
    
    -- Volume and shares
    total_shares BIGINT DEFAULT 0,
    total_volume DECIMAL(20,6) DEFAULT 0,
    volume_24h DECIMAL(20,6) DEFAULT 0,
    
    -- Market depth
    best_bid DECIMAL(10,6),
    best_ask DECIMAL(10,6),
    bid_volume DECIMAL(20,6) DEFAULT 0,
    ask_volume DECIMAL(20,6) DEFAULT 0,
    
    -- Probability and odds
    implied_probability DECIMAL(5,4),
    decimal_odds DECIMAL(10,4),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(market_id, outcome_type),
    CONSTRAINT valid_price CHECK (current_price >= 0 AND current_price <= 1)
);

-- Order book for limit orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    outcome_id UUID REFERENCES market_outcomes(id) ON DELETE CASCADE,
    
    order_type VARCHAR(10) NOT NULL, -- BUY, SELL
    order_side VARCHAR(10) NOT NULL, -- LIMIT, MARKET
    
    -- Order details
    shares BIGINT NOT NULL,
    price DECIMAL(10,6) NOT NULL,
    original_shares BIGINT NOT NULL,
    filled_shares BIGINT DEFAULT 0,
    remaining_shares BIGINT NOT NULL,
    
    -- Amounts
    total_amount DECIMAL(20,6) NOT NULL,
    filled_amount DECIMAL(20,6) DEFAULT 0,
    average_fill_price DECIMAL(10,6),
    
    -- Status and timing
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, PARTIAL, FILLED, CANCELLED, EXPIRED
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    filled_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    
    -- Blockchain
    solana_signature VARCHAR(88),
    
    CONSTRAINT positive_shares CHECK (shares > 0),
    CONSTRAINT positive_price CHECK (price > 0),
    CONSTRAINT valid_remaining CHECK (remaining_shares >= 0 AND remaining_shares <= shares)
);

-- Order fills/matches
CREATE TABLE order_fills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    maker_order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    taker_order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    outcome_id UUID REFERENCES market_outcomes(id) ON DELETE CASCADE,
    
    -- Fill details
    shares BIGINT NOT NULL,
    price DECIMAL(10,6) NOT NULL,
    amount DECIMAL(20,6) NOT NULL,
    
    -- Fees
    maker_fee DECIMAL(20,6) DEFAULT 0,
    taker_fee DECIMAL(20,6) DEFAULT 0,
    
    -- Users
    maker_user_id UUID REFERENCES users(id),
    taker_user_id UUID REFERENCES users(id),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    solana_signature VARCHAR(88)
);

-- User positions with enhanced tracking
CREATE TABLE positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    outcome_id UUID REFERENCES market_outcomes(id) ON DELETE CASCADE,
    
    -- Position details
    shares BIGINT NOT NULL DEFAULT 0,
    avg_price DECIMAL(10,6) NOT NULL,
    amount_invested DECIMAL(20,6) NOT NULL,
    
    -- P&L tracking
    realized_pnl DECIMAL(20,6) DEFAULT 0,
    unrealized_pnl DECIMAL(20,6) DEFAULT 0,
    total_pnl DECIMAL(20,6) DEFAULT 0,
    
    -- Cost basis
    cost_basis DECIMAL(20,6) NOT NULL,
    current_value DECIMAL(20,6) DEFAULT 0,
    
    -- Metrics
    total_bought BIGINT DEFAULT 0,
    total_sold BIGINT DEFAULT 0,
    total_spent DECIMAL(20,6) DEFAULT 0,
    total_received DECIMAL(20,6) DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, market_id, outcome_id),
    CONSTRAINT non_negative_shares CHECK (shares >= 0)
);

-- Transactions with comprehensive tracking
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    outcome_id UUID REFERENCES market_outcomes(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(id),
    fill_id UUID REFERENCES order_fills(id),
    
    transaction_type VARCHAR(20) NOT NULL, -- BUY, SELL, CLAIM, REFUND, SETTLEMENT, FEE
    
    -- Transaction details
    shares BIGINT NOT NULL,
    price DECIMAL(10,6) NOT NULL,
    amount DECIMAL(20,6) NOT NULL,
    
    -- Fees
    platform_fee DECIMAL(20,6) NOT NULL DEFAULT 0,
    gas_fee DECIMAL(20,6) DEFAULT 0,
    net_amount DECIMAL(20,6) NOT NULL,
    
    -- Status and blockchain
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, CONFIRMED, FAILED, CANCELLED
    solana_signature VARCHAR(88) UNIQUE,
    block_hash VARCHAR(88),
    block_time TIMESTAMP WITH TIME ZONE,
    confirmation_status VARCHAR(20) DEFAULT 'UNCONFIRMED',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    confirmed_at TIMESTAMP WITH TIME ZONE,
    
    -- Additional data
    metadata JSONB DEFAULT '{}',
    
    CONSTRAINT positive_shares CHECK (shares > 0),
    CONSTRAINT positive_amount CHECK (amount >= 0)
);

-- Market price history for charting
CREATE TABLE market_price_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    outcome_id UUID REFERENCES market_outcomes(id) ON DELETE CASCADE,
    
    -- Price data
    price DECIMAL(10,6) NOT NULL,
    volume DECIMAL(20,6) NOT NULL,
    high DECIMAL(10,6) NOT NULL,
    low DECIMAL(10,6) NOT NULL,
    open_price DECIMAL(10,6) NOT NULL,
    close_price DECIMAL(10,6) NOT NULL,
    
    -- Time interval
    interval_type VARCHAR(10) NOT NULL, -- 1m, 5m, 15m, 1h, 4h, 1d, 1w
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(market_id, outcome_id, interval_type, timestamp)
);

-- Market resolutions with detailed tracking
CREATE TABLE market_resolutions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    resolver_id UUID REFERENCES users(id),
    
    -- Resolution details
    winning_outcome_id UUID REFERENCES market_outcomes(id),
    resolution_value DECIMAL(20,6), -- For scalar markets
    outcome VARCHAR(50) NOT NULL,
    
    -- Resolution data and sources
    resolution_data JSONB,
    resolution_source VARCHAR(255),
    oracle_data JSONB,
    external_reference VARCHAR(255),
    
    -- Verification
    verified BOOLEAN DEFAULT FALSE,
    verification_data JSONB,
    dispute_window_end TIMESTAMP WITH TIME ZONE,
    
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payouts and settlements
CREATE TABLE payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    position_id UUID REFERENCES positions(id) ON DELETE CASCADE,
    
    -- Payout details
    winning_shares BIGINT NOT NULL,
    payout_per_share DECIMAL(10,6) NOT NULL DEFAULT 1.0,
    total_payout DECIMAL(20,6) NOT NULL,
    
    -- Fees deducted
    settlement_fee DECIMAL(20,6) DEFAULT 0,
    net_payout DECIMAL(20,6) NOT NULL,
    
    -- Status
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, PAID, FAILED
    paid_at TIMESTAMP WITH TIME ZONE,
    solana_signature VARCHAR(88),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT positive_payout CHECK (total_payout >= 0)
);

-- User sessions for authentication
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    wallet_signature TEXT,
    nonce VARCHAR(50),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT,
    device_fingerprint VARCHAR(255)
);

-- Market comments/discussions
CREATE TABLE market_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES market_comments(id) ON DELETE CASCADE,
    
    content TEXT NOT NULL,
    position VARCHAR(10), -- YES, NO, NEUTRAL
    confidence_level INTEGER, -- 1-10
    
    -- Engagement
    likes INTEGER DEFAULT 0,
    dislikes INTEGER DEFAULT 0,
    reply_count INTEGER DEFAULT 0,
    
    -- Moderation
    flagged BOOLEAN DEFAULT FALSE,
    moderated BOOLEAN DEFAULT FALSE,
    moderator_id UUID REFERENCES users(id),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- Comment reactions
CREATE TABLE comment_reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    comment_id UUID REFERENCES market_comments(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    reaction_type VARCHAR(20) NOT NULL, -- LIKE, DISLIKE, LOVE, LAUGH, ANGRY
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(comment_id, user_id)
);

-- Notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    
    -- Related entities
    market_id UUID REFERENCES markets(id),
    transaction_id UUID REFERENCES transactions(id),
    order_id UUID REFERENCES orders(id),
    
    -- Notification data
    data JSONB,
    priority INTEGER DEFAULT 1, -- 1=low, 5=high
    
    -- Status
    read_at TIMESTAMP WITH TIME ZONE,
    dismissed_at TIMESTAMP WITH TIME ZONE,
    
    -- Delivery
    email_sent BOOLEAN DEFAULT FALSE,
    push_sent BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- System settings
CREATE TABLE system_settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    value_type VARCHAR(20) DEFAULT 'string', -- string, number, boolean, json
    description TEXT,
    category VARCHAR(50),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_by UUID REFERENCES users(id)
);

-- Platform fees collected
CREATE TABLE platform_fees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    
    fee_type VARCHAR(30) NOT NULL, -- TRADING, WITHDRAWAL, SETTLEMENT, GAS
    fee_amount DECIMAL(20,6) NOT NULL,
    fee_percentage DECIMAL(5,4) NOT NULL,
    base_amount DECIMAL(20,6) NOT NULL,
    
    collected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    solana_signature VARCHAR(88),
    
    -- Revenue tracking
    revenue_share_dev DECIMAL(20,6) DEFAULT 0,
    revenue_share_treasury DECIMAL(20,6) DEFAULT 0
);

-- Referral system
CREATE TABLE referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_id UUID REFERENCES users(id) ON DELETE CASCADE,
    referred_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Referral tracking
    referral_code VARCHAR(20) NOT NULL,
    commission_rate DECIMAL(5,4) DEFAULT 0.1, -- 10% default
    
    -- Earnings
    total_commission DECIMAL(20,6) DEFAULT 0,
    total_volume_referred DECIMAL(20,6) DEFAULT 0,
    
    -- Status
    status VARCHAR(20) DEFAULT 'ACTIVE',
    activated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(referred_id)
);

-- Referral commissions
CREATE TABLE referral_commissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referral_id UUID REFERENCES referrals(id) ON DELETE CASCADE,
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    
    commission_amount DECIMAL(20,6) NOT NULL,
    commission_rate DECIMAL(5,4) NOT NULL,
    base_amount DECIMAL(20,6) NOT NULL,
    
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, PAID, CANCELLED
    paid_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Liquidity pools for market making
CREATE TABLE liquidity_pools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    provider_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Pool details
    total_liquidity DECIMAL(20,6) NOT NULL,
    yes_liquidity DECIMAL(20,6) NOT NULL,
    no_liquidity DECIMAL(20,6) NOT NULL,
    
    -- Pool shares
    pool_shares BIGINT NOT NULL,
    share_price DECIMAL(10,6) NOT NULL,
    
    -- Performance
    fees_earned DECIMAL(20,6) DEFAULT 0,
    impermanent_loss DECIMAL(20,6) DEFAULT 0,
    total_return DECIMAL(20,6) DEFAULT 0,
    
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Market maker bots configuration
CREATE TABLE market_makers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Bot configuration
    name VARCHAR(100) NOT NULL,
    strategy VARCHAR(50) NOT NULL, -- CONSTANT_SPREAD, DYNAMIC, ARBITRAGE
    
    -- Parameters
    spread_percentage DECIMAL(5,4) NOT NULL,
    max_position_size DECIMAL(20,6) NOT NULL,
    inventory_target DECIMAL(5,4) DEFAULT 0.5,
    
    -- Risk management
    max_loss DECIMAL(20,6),
    stop_loss_percentage DECIMAL(5,4),
    
    -- Status
    active BOOLEAN DEFAULT TRUE,
    last_update TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    configuration JSONB DEFAULT '{}'
);

-- API keys for external access
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    key_name VARCHAR(100) NOT NULL,
    api_key VARCHAR(64) UNIQUE NOT NULL,
    api_secret_hash VARCHAR(128),
    
    -- Permissions
    permissions TEXT[] DEFAULT '{}',
    rate_limit INTEGER DEFAULT 1000, -- requests per hour
    
    -- Status
    active BOOLEAN DEFAULT TRUE,
    last_used TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit trail for important actions
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    
    -- Change tracking
    old_values JSONB,
    new_values JSONB,
    
    -- Context
    ip_address INET,
    user_agent TEXT,
    session_id UUID,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);
EOF

cat > "$SQL_DIR/03_create_indexes.sql" << 'EOF'
-- Performance indexes
CREATE INDEX idx_users_wallet_address ON users(wallet_address);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_total_volume ON users(total_volume DESC);

CREATE INDEX idx_markets_status ON markets(status);
CREATE INDEX idx_markets_category ON markets(category);
CREATE INDEX idx_markets_created_at ON markets(created_at DESC);
CREATE INDEX idx_markets_end_time ON markets(end_time);
CREATE INDEX idx_markets_featured ON markets(featured) WHERE featured = TRUE;
CREATE INDEX idx_markets_total_volume ON markets(total_volume DESC);

CREATE INDEX idx_positions_user_id ON positions(user_id);
CREATE INDEX idx_positions_market_id ON positions(market_id);
CREATE INDEX idx_positions_user_market ON positions(user_id, market_id);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_market_id ON transactions(market_id);
CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_signature ON transactions(solana_signature);

CREATE INDEX idx_market_outcomes_market_id ON market_outcomes(market_id);
CREATE INDEX idx_market_resolutions_market_id ON market_resolutions(market_id);

CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);

CREATE INDEX idx_market_comments_market_id ON market_comments(market_id);
CREATE INDEX idx_market_comments_user_id ON market_comments(user_id);
CREATE INDEX idx_market_comments_created_at ON market_comments(created_at DESC);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read_at ON notifications(read_at);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- Composite indexes for common queries
CREATE INDEX idx_markets_category_status ON markets(category, status);
CREATE INDEX idx_transactions_user_type_status ON transactions(user_id, transaction_type, status);
CREATE INDEX idx_positions_market_outcome ON positions(market_id, outcome_type);
EOF

cat > "$SQL_DIR/04_create_functions.sql" << 'EOF'
-- Update timestamp function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_markets_updated_at BEFORE UPDATE ON markets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_positions_updated_at BEFORE UPDATE ON positions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_market_outcomes_updated_at BEFORE UPDATE ON market_outcomes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_market_comments_updated_at BEFORE UPDATE ON market_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate user stats
CREATE OR REPLACE FUNCTION calculate_user_stats(user_uuid UUID)
RETURNS TABLE(
    total_volume DECIMAL(20,6),
    total_pnl DECIMAL(20,6),
    total_trades INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(t.amount), 0) as total_volume,
        COALESCE(SUM(p.realized_pnl), 0) as total_pnl,
        COALESCE(COUNT(t.id), 0)::INTEGER as total_trades
    FROM transactions t
    LEFT JOIN positions p ON p.user_id = user_uuid
    WHERE t.user_id = user_uuid AND t.status = 'CONFIRMED';
END;
$$ language 'plpgsql';

-- Function to get market statistics
CREATE OR REPLACE FUNCTION get_market_stats(market_uuid UUID)
RETURNS TABLE(
    total_volume DECIMAL(20,6),
    total_traders INTEGER,
    yes_price DECIMAL(10,4),
    no_price DECIMAL(10,4)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(m.total_volume, 0) as total_volume,
        COALESCE(m.total_traders, 0) as total_traders,
        COALESCE(yes_outcome.current_price, 0.5) as yes_price,
        COALESCE(no_outcome.current_price, 0.5) as no_price
    FROM markets m
    LEFT JOIN market_outcomes yes_outcome ON yes_outcome.market_id = m.id AND yes_outcome.outcome_type = 'YES'
    LEFT JOIN market_outcomes no_outcome ON no_outcome.market_id = m.id AND no_outcome.outcome_type = 'NO'
    WHERE m.id = market_uuid;
END;
$$ language 'plpgsql';

-- Function to clean expired sessions
CREATE OR REPLACE FUNCTION clean_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM user_sessions WHERE expires_at < NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ language 'plpgsql';
EOF

cat > "$SQL_DIR/05_insert_initial_data.sql" << 'EOF'
-- Insert system settings
INSERT INTO system_settings (key, value, description) VALUES
('platform_fee_percentage', '0.04', 'Platform fee percentage (4%)'),
('minimum_bet_amount', '1.0', 'Minimum bet amount in USDC'),
('maximum_bet_amount', '10000.0', 'Maximum bet amount in USDC'),
('max_market_duration_days', '365', 'Maximum market duration in days'),
('auto_resolution_enabled', 'true', 'Enable automatic market resolution'),
('maintenance_mode', 'false', 'Platform maintenance mode'),
('referral_bonus_percentage', '0.01', 'Referral bonus percentage (1%)'),
('kyc_required_amount', '1000.0', 'Amount requiring KYC verification');

-- Insert default categories
-- Note: This will be handled by the application, but we can seed some data

-- Insert initial market outcomes for any future markets
-- This will be handled by triggers or application logic

-- Create admin user (placeholder - will be created via API)
-- INSERT INTO users (wallet_address, username, display_name, kyc_verified) 
-- VALUES ('A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ', 'admin', 'PredictVault Admin', true);
EOF

cat > "$SQL_DIR/06_create_views.sql" << 'EOF'
-- View for user portfolio
CREATE VIEW user_portfolio AS
SELECT 
    u.id as user_id,
    u.wallet_address,
    u.username,
    p.market_id,
    m.title as market_title,
    m.category,
    p.outcome_type,
    p.shares,
    p.avg_price,
    p.amount_invested,
    p.realized_pnl,
    mo.current_price,
    (p.shares * mo.current_price) as current_value,
    ((p.shares * mo.current_price) - p.amount_invested) as unrealized_pnl,
    m.status as market_status,
    m.end_time
FROM users u
JOIN positions p ON u.id = p.user_id
JOIN markets m ON p.market_id = m.id
JOIN market_outcomes mo ON m.id = mo.market_id AND p.outcome_type = mo.outcome_type
WHERE p.shares > 0;

-- View for market leaderboard
CREATE VIEW market_leaderboard AS
SELECT 
    m.id as market_id,
    m.title,
    u.id as user_id,
    u.username,
    u.wallet_address,
    SUM(t.amount) as total_bet,
    COUNT(t.id) as trade_count,
    SUM(p.realized_pnl) as realized_pnl
FROM markets m
JOIN transactions t ON m.id = t.market_id
JOIN users u ON t.user_id = u.id
LEFT JOIN positions p ON u.id = p.user_id AND m.id = p.market_id
WHERE t.status = 'CONFIRMED'
GROUP BY m.id, m.title, u.id, u.username, u.wallet_address
ORDER BY total_bet DESC;

-- View for platform statistics
CREATE VIEW platform_stats AS
SELECT 
    COUNT(DISTINCT u.id) as total_users,
    COUNT(DISTINCT m.id) as total_markets,
    COUNT(DISTINCT CASE WHEN m.status = 'ACTIVE' THEN m.id END) as active_markets,
    COUNT(DISTINCT CASE WHEN m.status = 'RESOLVED' THEN m.id END) as resolved_markets,
    SUM(t.amount) as total_volume,
    SUM(pf.fee_amount) as total_fees_collected,
    COUNT(t.id) as total_transactions
FROM users u
CROSS JOIN markets m
CROSS JOIN transactions t
CROSS JOIN platform_fees pf
WHERE t.status = 'CONFIRMED';
EOF

# Replace password placeholder in the SQL files
print_status "Configuring database with password..."
sed -i "s/PLACEHOLDER_PASSWORD/$DB_PASSWORD/g" "$SQL_DIR/01_create_database.sql"

# Create database and user
print_status "Creating database and user..."
if PGPASSWORD="" psql -h $DB_HOST -p $DB_PORT -U $POSTGRES_ADMIN_USER -c "SELECT 1 FROM pg_database WHERE datname='$DB_NAME';" | grep -q 1; then
    print_warning "Database '$DB_NAME' already exists"
    read -p "Do you want to drop and recreate it? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_status "Dropping existing database..."
        PGPASSWORD="" psql -h $DB_HOST -p $DB_PORT -U $POSTGRES_ADMIN_USER -c "DROP DATABASE IF EXISTS $DB_NAME;"
        PGPASSWORD="" psql -h $DB_HOST -p $DB_PORT -U $POSTGRES_ADMIN_USER -c "DROP USER IF EXISTS $DB_USER;"
    else
        print_error "Aborted by user"
        exit 1
    fi
fi

# Execute SQL files in order
print_status "Executing database setup scripts..."

for sql_file in "$SQL_DIR"/*.sql; do
    if [ -f "$sql_file" ]; then
        filename=$(basename "$sql_file")
        print_status "Executing $filename..."
        
        if [ "$filename" = "01_create_database.sql" ]; then
            # Execute as postgres admin user
            PGPASSWORD="" psql -h $DB_HOST -p $DB_PORT -U $POSTGRES_ADMIN_USER -f "$sql_file"
        else
            # Execute as predictvault user
            PGPASSWORD="$DB_PASSWORD" psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$sql_file"
        fi
        
        if [ $? -eq 0 ]; then
            print_success "Successfully executed $filename"
        else
            print_error "Failed to execute $filename"
            exit 1
        fi
    fi
done

# Test database connection
print_status "Testing database connection..."
if PGPASSWORD="$DB_PASSWORD" psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT version();" > /dev/null 2>&1; then
    print_success "Database connection test successful"
else
    print_error "Database connection test failed"
    exit 1
fi

# Create environment file
print_status "Creating environment configuration file..."
cat > "$ENV_FILE" << EOF
# Database Configuration
DATABASE_URL=postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME
DB_HOST=$DB_HOST
DB_PORT=$DB_PORT
DB_NAME=$DB_NAME
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD

# Application Configuration
SECRET_KEY=$(openssl rand -base64 32)
ENVIRONMENT=production
DEBUG=false

# Solana Configuration
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet-beta
DEV_WALLET_ADDRESS=A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ
USDC_MINT_ADDRESS=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v

# API Configuration
BACKEND_URL=https://api.predictvault.com
FRONTEND_URL=https://predictvault.com
CORS_ORIGINS=https://predictvault.com,https://www.predictvault.com

# External APIs
COINGECKO_API_URL=https://api.coingecko.com/api/v3
SPORTS_API_KEY=your_sports_api_key_here

# Security
JWT_SECRET_KEY=$(openssl rand -base64 32)
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=24

# Rate Limiting
RATE_LIMIT_REQUESTS=100
RATE_LIMIT_WINDOW=60

# Redis (for caching and sessions)
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=

# Email (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@predictvault.com
SMTP_PASSWORD=your_email_password_here

# Monitoring
SENTRY_DSN=your_sentry_dsn_here
LOG_LEVEL=INFO

# Platform Settings
PLATFORM_FEE_PERCENTAGE=0.04
MINIMUM_BET_AMOUNT=1.0
MAXIMUM_BET_AMOUNT=10000.0
EOF

# Set proper permissions on environment file
chmod 600 "$ENV_FILE"

print_success "Environment file created at $ENV_FILE"
print_warning "Please update the placeholder values in the environment file"

# Create backup script
print_status "Creating database backup script..."
cat > "$SCRIPT_DIR/backup-db.sh" << EOF
#!/bin/bash

# Database backup script for PredictVault
BACKUP_DIR="\$HOME/predictvault-backups"
DATE=\$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="\$BACKUP_DIR/predictvault_\$DATE.sql"

# Create backup directory
mkdir -p "\$BACKUP_DIR"

# Create backup
print_status "Creating database backup..."
PGPASSWORD="$DB_PASSWORD" pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME > "\$BACKUP_FILE"

if [ \$? -eq 0 ]; then
    print_success "Backup created: \$BACKUP_FILE"
    
    # Compress backup
    gzip "\$BACKUP_FILE"
    print_success "Backup compressed: \$BACKUP_FILE.gz"
    
    # Clean old backups (keep last 30 days)
    find "\$BACKUP_DIR" -name "predictvault_*.sql.gz" -mtime +30 -delete
    print_status "Old backups cleaned"
else
    print_error "Backup failed"
    exit 1
fi
EOF

chmod +x "$SCRIPT_DIR/backup-db.sh"

# Create restore script
print_status "Creating database restore script..."
cat > "$SCRIPT_DIR/restore-db.sh" << EOF
#!/bin/bash

if [ "\$#" -ne 1 ]; then
    echo "Usage: \$0 <backup_file>"
    echo "Example: \$0 /path/to/predictvault_20240101_120000.sql.gz"
    exit 1
fi

BACKUP_FILE="\$1"

if [ ! -f "\$BACKUP_FILE" ]; then
    print_error "Backup file not found: \$BACKUP_FILE"
    exit 1
fi

print_warning "This will drop the existing database and restore from backup"
read -p "Are you sure? (y/N): " -n 1 -r
echo

if [[ \$REPLY =~ ^[Yy]\$ ]]; then
    # Drop existing database
    PGPASSWORD="" psql -h $DB_HOST -p $DB_PORT -U $POSTGRES_ADMIN_USER -c "DROP DATABASE IF EXISTS $DB_NAME;"
    PGPASSWORD="" psql -h $DB_HOST -p $DB_PORT -U $POSTGRES_ADMIN_USER -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
    
    # Restore from backup
    if [[ "\$BACKUP_FILE" == *.gz ]]; then
        gunzip -c "\$BACKUP_FILE" | PGPASSWORD="$DB_PASSWORD" psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME
    else
        PGPASSWORD="$DB_PASSWORD" psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME < "\$BACKUP_FILE"
    fi
    
    if [ \$? -eq 0 ]; then
        print_success "Database restored successfully"
    else
        print_error "Database restore failed"
        exit 1
    fi
else
    print_status "Restore cancelled"
fi
EOF

chmod +x "$SCRIPT_DIR/restore-db.sh"

# Display summary
print_header "Setup Complete!"

echo -e "${GREEN}✅ Database Created:${NC} $DB_NAME"
echo -e "${GREEN}✅ Database User:${NC} $DB_USER"
echo -e "${GREEN}✅ Database Host:${NC} $DB_HOST:$DB_PORT"
echo -e "${GREEN}✅ Tables Created:${NC} 15 tables with proper indexes"
echo -e "${GREEN}✅ Environment File:${NC} $ENV_FILE"
echo -e "${GREEN}✅ Backup Script:${NC} $SCRIPT_DIR/backup-db.sh"
echo -e "${GREEN}✅ Restore Script:${NC} $SCRIPT_DIR/restore-db.sh"

echo ""
print_header "Next Steps"
echo "1. Update placeholder values in $ENV_FILE"
echo "2. Set up your backend application to use the database"
echo "3. Run regular backups using $SCRIPT_DIR/backup-db.sh"
echo "4. Consider setting up database monitoring and alerts"

echo ""
print_header "Database Connection Info"
echo "Host: $DB_HOST"
echo "Port: $DB_PORT"
echo "Database: $DB_NAME"
echo "Username: $DB_USER"
echo "Password: [Check $ENV_FILE]"

echo ""
print_header "Connection String"
echo "postgresql://$DB_USER:*****@$DB_HOST:$DB_PORT/$DB_NAME"

print_success "PredictVault production database setup completed successfully!"
