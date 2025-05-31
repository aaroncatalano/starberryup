# PredictVault Production Roadmap 🚀

## Current State vs Production Ready

### Current State (Demo)
- ✅ Frontend UI/UX complete
- ✅ Mock wallet connection
- ✅ Simulated USDC transactions
- ✅ CLI tools for market management
- ❌ No real blockchain integration
- ❌ No persistent database
- ❌ No user authentication
- ❌ No real transaction processing

### Production Ready Goals
- ✅ Real Solana blockchain integration
- ✅ PostgreSQL database with proper schema
- ✅ FastAPI backend with authentication
- ✅ Real USDC token transfers
- ✅ Market resolution system
- ✅ User management and KYC
- ✅ Security and monitoring
- ✅ Scalable deployment

---

## Phase 1: Backend Infrastructure Setup 🏗️

### 1.1 Database Schema Design

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address VARCHAR(44) UNIQUE NOT NULL,
    email VARCHAR(255),
    username VARCHAR(50),
    kyc_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    total_volume DECIMAL(20,6) DEFAULT 0,
    total_pnl DECIMAL(20,6) DEFAULT 0
);

-- Markets table
CREATE TABLE markets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    creator_id UUID REFERENCES users(id),
    resolution_source VARCHAR(255),
    resolution_criteria TEXT,
    end_time TIMESTAMP,
    resolved_at TIMESTAMP,
    winner VARCHAR(10), -- 'YES', 'NO', 'INVALID'
    status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, RESOLVED, CANCELLED
    created_at TIMESTAMP DEFAULT NOW(),
    total_volume DECIMAL(20,6) DEFAULT 0,
    total_liquidity DECIMAL(20,6) DEFAULT 0
);

-- Market outcomes (YES/NO shares)
CREATE TABLE market_outcomes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id),
    outcome_type VARCHAR(10) NOT NULL, -- YES, NO
    current_price DECIMAL(10,4),
    total_shares BIGINT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User positions
CREATE TABLE positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    market_id UUID REFERENCES markets(id),
    outcome_type VARCHAR(10),
    shares BIGINT,
    avg_price DECIMAL(10,4),
    amount_invested DECIMAL(20,6),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Transactions
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    market_id UUID REFERENCES markets(id),
    transaction_type VARCHAR(20), -- BUY, SELL, CLAIM
    outcome_type VARCHAR(10),
    shares BIGINT,
    price DECIMAL(10,4),
    amount DECIMAL(20,6),
    platform_fee DECIMAL(20,6),
    solana_signature VARCHAR(88),
    status VARCHAR(20) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Market resolutions
CREATE TABLE market_resolutions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_id UUID REFERENCES markets(id),
    resolver_id UUID REFERENCES users(id),
    outcome VARCHAR(10),
    resolution_data JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### 1.2 Backend API Structure

```
/app/backend/
├── main.py                 # FastAPI app entry point
├── config.py              # Configuration settings
├── database.py            # Database connection
├── models/                # SQLAlchemy models
│   ├── __init__.py
│   ├── user.py
│   ├── market.py
│   ├── position.py
│   └── transaction.py
├── schemas/               # Pydantic schemas
│   ├── __init__.py
│   ├── user.py
│   ├── market.py
│   └── transaction.py
├── routers/               # API routes
│   ├── __init__.py
│   ├── auth.py
│   ├── markets.py
│   ├── trading.py
│   ├── portfolio.py
│   └── admin.py
├── services/              # Business logic
│   ├── __init__.py
│   ├── solana_service.py
│   ├── market_service.py
│   ├── trading_service.py
│   └── resolution_service.py
├── utils/                 # Utilities
│   ├── __init__.py
│   ├── auth.py
│   ├── validation.py
│   └── pricing.py
└── requirements.txt
```

---

## Phase 2: Real Solana Integration 🪙

### 2.1 Solana Program Development

Create a Solana program for prediction markets:

```rust
// /app/solana-program/src/lib.rs
use anchor_lang::prelude::*;

declare_id!("YourProgramID");

#[program]
pub mod predict_vault {
    use super::*;

    pub fn create_market(
        ctx: Context<CreateMarket>,
        title: String,
        description: String,
        resolution_time: i64,
    ) -> Result<()> {
        let market = &mut ctx.accounts.market;
        market.authority = ctx.accounts.authority.key();
        market.title = title;
        market.description = description;
        market.resolution_time = resolution_time;
        market.total_volume = 0;
        market.resolved = false;
        Ok(())
    }

    pub fn place_bet(
        ctx: Context<PlaceBet>,
        outcome: bool, // true for YES, false for NO
        amount: u64,
    ) -> Result<()> {
        // Transfer USDC from user to escrow
        // Update market state
        // Issue shares to user
        Ok(())
    }

    pub fn resolve_market(
        ctx: Context<ResolveMarket>,
        outcome: bool,
    ) -> Result<()> {
        // Only market authority can resolve
        // Distribute winnings to correct side
        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateMarket<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + 32 + 256 + 512 + 8 + 8 + 1
    )]
    pub market: Account<'info, Market>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct Market {
    pub authority: Pubkey,
    pub title: String,
    pub description: String,
    pub resolution_time: i64,
    pub total_volume: u64,
    pub resolved: bool,
    pub winner: Option<bool>,
}
```

### 2.2 Backend Solana Service

```python
# /app/backend/services/solana_service.py
from solana.rpc.async_api import AsyncClient
from solana.transaction import Transaction
from spl.token.instructions import transfer, get_associated_token_address
from solders.pubkey import Pubkey
import aiohttp

class SolanaService:
    def __init__(self):
        self.client = AsyncClient("https://api.mainnet-beta.solana.com")
        self.usdc_mint = Pubkey.from_string("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")
        self.dev_wallet = Pubkey.from_string("A7GZMJLFzGSPn1nYHsGhLbU5pby4q96AessVHn5qVXFZ")
        
    async def process_bet_transaction(
        self, 
        user_wallet: str, 
        amount: float, 
        market_id: str,
        outcome: str
    ):
        """Process real USDC bet transaction"""
        user_pubkey = Pubkey.from_string(user_wallet)
        
        # Calculate amounts
        platform_fee = amount * 0.04
        net_amount = amount - platform_fee
        
        # Get user's USDC token account
        user_usdc_account = get_associated_token_address(user_pubkey, self.usdc_mint)
        dev_usdc_account = get_associated_token_address(self.dev_wallet, self.usdc_mint)
        
        # Create transaction
        transaction = Transaction()
        
        # Transfer platform fee to dev wallet
        transaction.add(transfer(
            source=user_usdc_account,
            dest=dev_usdc_account,
            owner=user_pubkey,
            amount=int(platform_fee * 1_000_000)  # USDC has 6 decimals
        ))
        
        # Call program to place bet with net amount
        # ... program interaction code
        
        return transaction
    
    async def verify_transaction(self, signature: str) -> bool:
        """Verify transaction was successful"""
        try:
            result = await self.client.get_transaction(signature)
            return result.value is not None and result.value.meta.err is None
        except:
            return False
```

---

## Phase 3: Authentication & User Management 👤

### 3.1 Wallet-based Authentication

```python
# /app/backend/routers/auth.py
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer
from nacl.signing import VerifyKey
from nacl.encoding import Base58Encoder
import time

router = APIRouter(prefix="/auth", tags=["authentication"])
security = HTTPBearer()

@router.post("/connect")
async def connect_wallet(wallet_data: WalletConnectSchema):
    """Authenticate user via wallet signature"""
    
    # Verify the signature
    message = f"Sign this message to authenticate with PredictVault: {wallet_data.timestamp}"
    
    try:
        verify_key = VerifyKey(wallet_data.public_key, encoder=Base58Encoder)
        verify_key.verify(message.encode(), wallet_data.signature, encoder=Base58Encoder)
    except:
        raise HTTPException(status_code=401, detail="Invalid signature")
    
    # Check timestamp (prevent replay attacks)
    if abs(time.time() - wallet_data.timestamp) > 300:  # 5 minutes
        raise HTTPException(status_code=401, detail="Signature expired")
    
    # Create or get user
    user = await get_or_create_user(wallet_data.wallet_address)
    
    # Generate JWT token
    token = create_access_token({"user_id": str(user.id), "wallet": user.wallet_address})
    
    return {"access_token": token, "token_type": "bearer", "user": user}

@router.get("/me")
async def get_current_user(token: str = Depends(security)):
    """Get current authenticated user"""
    payload = verify_token(token.credentials)
    user = await get_user_by_id(payload["user_id"])
    return user
```

### 3.2 Frontend Authentication Integration

```javascript
// /app/frontend/src/services/auth.js
import { PublicKey } from '@solana/web3.js';

class AuthService {
    constructor() {
        this.baseURL = process.env.REACT_APP_BACKEND_URL;
    }
    
    async connectWallet(wallet) {
        try {
            // Create authentication message
            const timestamp = Math.floor(Date.now() / 1000);
            const message = `Sign this message to authenticate with PredictVault: ${timestamp}`;
            
            // Sign message with wallet
            const encodedMessage = new TextEncoder().encode(message);
            const signature = await wallet.signMessage(encodedMessage);
            
            // Send to backend for verification
            const response = await fetch(`${this.baseURL}/auth/connect`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    wallet_address: wallet.publicKey.toString(),
                    public_key: wallet.publicKey.toString(),
                    signature: signature,
                    timestamp: timestamp
                })
            });
            
            const data = await response.json();
            
            if (data.access_token) {
                localStorage.setItem('auth_token', data.access_token);
                return data.user;
            }
            
            throw new Error('Authentication failed');
        } catch (error) {
            throw error;
        }
    }
    
    async getAuthHeaders() {
        const token = localStorage.getItem('auth_token');
        return token ? { 'Authorization': `Bearer ${token}` } : {};
    }
    
    logout() {
        localStorage.removeItem('auth_token');
    }
}

export default new AuthService();
```

---

## Phase 4: Real Trading System 💰

### 4.1 Trading Service

```python
# /app/backend/services/trading_service.py
from decimal import Decimal
from typing import Optional
import asyncio

class TradingService:
    def __init__(self, db, solana_service):
        self.db = db
        self.solana = solana_service
    
    async def place_bet(
        self,
        user_id: str,
        market_id: str,
        outcome: str,
        amount: Decimal,
        wallet_signature: str
    ):
        """Process a real bet transaction"""
        
        # Verify transaction on Solana
        tx_valid = await self.solana.verify_transaction(wallet_signature)
        if not tx_valid:
            raise ValueError("Invalid transaction signature")
        
        # Calculate shares based on current price
        market = await self.db.get_market(market_id)
        current_price = await self.get_current_price(market_id, outcome)
        
        platform_fee = amount * Decimal('0.04')
        net_amount = amount - platform_fee
        shares = int(net_amount / current_price * 1000000)  # Convert to integer shares
        
        # Create transaction record
        transaction = Transaction(
            user_id=user_id,
            market_id=market_id,
            transaction_type="BUY",
            outcome_type=outcome,
            shares=shares,
            price=current_price,
            amount=amount,
            platform_fee=platform_fee,
            solana_signature=wallet_signature,
            status="CONFIRMED"
        )
        
        # Update user position
        position = await self.get_or_create_position(user_id, market_id, outcome)
        await self.update_position(position, shares, current_price, net_amount)
        
        # Update market statistics
        await self.update_market_stats(market_id, amount)
        
        await self.db.commit()
        
        return {
            "transaction": transaction,
            "shares": shares,
            "new_position": position
        }
    
    async def get_current_price(self, market_id: str, outcome: str) -> Decimal:
        """Calculate current market price using automated market maker"""
        
        # Simple implementation - in production use more sophisticated AMM
        yes_shares = await self.db.get_total_shares(market_id, "YES")
        no_shares = await self.db.get_total_shares(market_id, "NO")
        
        total_shares = yes_shares + no_shares
        if total_shares == 0:
            return Decimal('0.5')  # 50% starting price
        
        if outcome == "YES":
            return Decimal(yes_shares) / Decimal(total_shares)
        else:
            return Decimal(no_shares) / Decimal(total_shares)
```

### 4.2 Market Resolution System

```python
# /app/backend/services/resolution_service.py
import aiohttp
from datetime import datetime
from typing import Optional

class MarketResolutionService:
    def __init__(self, db, solana_service):
        self.db = db
        self.solana = solana_service
        
    async def auto_resolve_markets(self):
        """Automatically resolve markets that have reached their end time"""
        
        expired_markets = await self.db.get_expired_unresolved_markets()
        
        for market in expired_markets:
            try:
                outcome = await self.fetch_resolution_data(market)
                if outcome is not None:
                    await self.resolve_market(market.id, outcome)
            except Exception as e:
                print(f"Failed to resolve market {market.id}: {e}")
    
    async def fetch_resolution_data(self, market) -> Optional[str]:
        """Fetch resolution data from external sources"""
        
        if "bitcoin" in market.title.lower():
            return await self.resolve_bitcoin_market(market)
        elif "nfl" in market.title.lower():
            return await self.resolve_sports_market(market)
        
        return None
    
    async def resolve_bitcoin_market(self, market) -> Optional[str]:
        """Resolve Bitcoin price markets"""
        
        async with aiohttp.ClientSession() as session:
            # Get current Bitcoin price
            async with session.get(
                "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd"
            ) as response:
                data = await response.json()
                current_price = data["bitcoin"]["usd"]
            
            # Get historical price (24h ago)
            end_time = int(market.end_time.timestamp())
            start_time = end_time - 86400  # 24 hours ago
            
            async with session.get(
                f"https://api.coingecko.com/api/v3/coins/bitcoin/market_chart/range"
                f"?vs_currency=usd&from={start_time}&to={end_time}"
            ) as response:
                data = await response.json()
                historical_price = data["prices"][0][1]  # First price in range
            
            # Determine outcome
            return "YES" if current_price > historical_price else "NO"
    
    async def resolve_market(self, market_id: str, outcome: str):
        """Resolve market and distribute payouts"""
        
        # Update market as resolved
        await self.db.update_market_resolution(market_id, outcome)
        
        # Get all positions for this market
        positions = await self.db.get_market_positions(market_id)
        
        # Calculate and distribute payouts
        for position in positions:
            if position.outcome_type == outcome:
                # Winner gets 1 USDC per share
                payout = position.shares * Decimal('1.0')
                
                # Transfer USDC to user (via Solana program)
                await self.solana.distribute_payout(
                    position.user.wallet_address,
                    payout
                )
                
                # Update user stats
                await self.db.update_user_stats(
                    position.user_id,
                    payout - position.amount_invested
                )
        
        await self.db.commit()
```

---

## Phase 5: Production Deployment 🚀

### 5.1 Docker Configuration

```dockerfile
# /app/Dockerfile.backend
FROM python:3.11-slim

WORKDIR /app

COPY backend/requirements.txt .
RUN pip install -r requirements.txt

COPY backend/ .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```dockerfile
# /app/Dockerfile.frontend
FROM node:18-alpine as build

WORKDIR /app
COPY frontend/package.json frontend/yarn.lock ./
RUN yarn install --frozen-lockfile

COPY frontend/ .
RUN yarn build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
```

### 5.2 Docker Compose for Production

```yaml
# /app/docker-compose.prod.yml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: predictvault
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
  
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
  
  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    environment:
      - DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/predictvault
      - REDIS_URL=redis://redis:6379
      - SOLANA_RPC_URL=${SOLANA_RPC_URL}
      - SECRET_KEY=${SECRET_KEY}
    depends_on:
      - postgres
      - redis
    ports:
      - "8000:8000"
  
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    environment:
      - REACT_APP_BACKEND_URL=${BACKEND_URL}
    ports:
      - "80:80"
    depends_on:
      - backend
  
  worker:
    build:
      context: .
      dockerfile: Dockerfile.backend
    command: celery -A main.celery worker --loglevel=info
    environment:
      - DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/predictvault
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis
  
  scheduler:
    build:
      context: .
      dockerfile: Dockerfile.backend
    command: celery -A main.celery beat --loglevel=info
    environment:
      - DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/predictvault
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis

volumes:
  postgres_data:
```

### 5.3 Environment Configuration

```bash
# /app/.env.production
# Database
DB_USER=predictvault_user
DB_PASSWORD=your_secure_password
DB_HOST=postgres
DB_PORT=5432
DB_NAME=predictvault

# Backend
SECRET_KEY=your_jwt_secret_key
BACKEND_URL=https://api.predictvault.com

# Solana
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
DEV_WALLET_PRIVATE_KEY=your_dev_wallet_private_key

# External APIs
COINGECKO_API_KEY=your_coingecko_api_key
SPORTS_API_KEY=your_sports_api_key

# Security
CORS_ORIGINS=https://predictvault.com,https://www.predictvault.com
```

---

## Phase 6: Security & Monitoring 🔒

### 6.1 Security Measures

```python
# /app/backend/middleware/security.py
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import time
from collections import defaultdict

# Rate limiting
request_counts = defaultdict(list)

async def rate_limit_middleware(request: Request, call_next):
    client_ip = request.client.host
    now = time.time()
    
    # Clean old requests
    request_counts[client_ip] = [
        req_time for req_time in request_counts[client_ip] 
        if now - req_time < 60  # 1 minute window
    ]
    
    # Check rate limit (100 requests per minute)
    if len(request_counts[client_ip]) > 100:
        raise HTTPException(status_code=429, detail="Rate limit exceeded")
    
    request_counts[client_ip].append(now)
    response = await call_next(request)
    return response

def setup_security(app: FastAPI):
    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["https://predictvault.com"],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["*"],
    )
    
    # Trusted hosts
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["predictvault.com", "api.predictvault.com"]
    )
    
    # Custom rate limiting
    app.middleware("http")(rate_limit_middleware)
```

### 6.2 Monitoring & Logging

```python
# /app/backend/monitoring.py
import logging
from prometheus_client import Counter, Histogram, generate_latest
import time

# Metrics
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP requests', ['method', 'endpoint'])
REQUEST_DURATION = Histogram('http_request_duration_seconds', 'HTTP request duration')

# Logging setup
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)

async def log_requests(request: Request, call_next):
    start_time = time.time()
    
    response = await call_next(request)
    
    duration = time.time() - start_time
    
    # Log request
    logger.info(
        f"{request.method} {request.url.path} - "
        f"Status: {response.status_code} - "
        f"Duration: {duration:.3f}s"
    )
    
    # Update metrics
    REQUEST_COUNT.labels(
        method=request.method,
        endpoint=request.url.path
    ).inc()
    
    REQUEST_DURATION.observe(duration)
    
    return response
```

---

## Implementation Timeline 📅

### Week 1-2: Backend Infrastructure
- [ ] Set up PostgreSQL database with schema
- [ ] Implement FastAPI backend with basic CRUD
- [ ] Set up authentication system
- [ ] Create database models and migrations

### Week 3-4: Solana Integration
- [ ] Develop Solana program for prediction markets
- [ ] Implement real USDC transaction processing
- [ ] Test transaction verification
- [ ] Deploy program to devnet/mainnet

### Week 5-6: Trading System
- [ ] Implement real trading logic
- [ ] Build market maker pricing
- [ ] Create position management
- [ ] Add transaction history

### Week 7-8: Market Resolution
- [ ] Build automated resolution system
- [ ] Integrate external data sources
- [ ] Implement payout distribution
- [ ] Test resolution accuracy

### Week 9-10: Security & Testing
- [ ] Implement security measures
- [ ] Add comprehensive testing
- [ ] Performance optimization
- [ ] Security audit

### Week 11-12: Deployment
- [ ] Set up production infrastructure
- [ ] Configure monitoring and logging
- [ ] Deploy to production
- [ ] Monitor and optimize

---

## Cost Estimates 💰

### Development Costs
- **Senior Full-Stack Developer**: $120k-180k/year
- **Blockchain Developer**: $140k-200k/year
- **DevOps Engineer**: $100k-150k/year
- **Security Audit**: $25k-50k one-time

### Infrastructure Costs (Monthly)
- **Database (PostgreSQL)**: $200-500
- **Backend Hosting**: $300-800
- **Frontend CDN**: $50-200
- **Solana RPC**: $100-300
- **Monitoring**: $50-150
- **Total**: ~$700-2000/month

### Regulatory & Legal
- **Legal Compliance**: $50k-100k
- **KYC/AML Integration**: $10k-25k
- **Licensing**: Varies by jurisdiction

---

## Next Steps 🎯

1. **Choose your implementation approach:**
   - Full in-house development (12+ weeks)
   - Hybrid with some outsourced components (8-10 weeks)
   - Use existing frameworks/libraries (6-8 weeks)

2. **Set up development environment:**
   - Local PostgreSQL instance
   - Solana devnet access
   - Development wallets with test USDC

3. **Start with Phase 1 (Backend Infrastructure):**
   - This provides the foundation for all other features
   - Can be developed while keeping current demo running

Would you like me to start implementing any specific phase, or do you have questions about the production roadmap?