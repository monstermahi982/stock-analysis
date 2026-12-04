# 📈 Stock Analyzer Platform — Implementation Plan

> **Target Market:** Indian Stock Market (NSE/BSE)  
> **Tech Stack:** Node.js (Backend) + React (Frontend)  
> **Data Freshness:** End-of-day (upgradeable to near real-time later)  
> **Deployment:** Local development (for now)

---

## 1. Platform Overview

A web-based Indian Stock & Mutual Fund analyzer with two core modules:

| Module | What it does |
|--------|-------------|
| **Stock Explorer** | Browse NSE/BSE stocks → view current price, session high/low, previous day OHLC, and 1-year interactive price history |
| **Mutual Fund Explorer** | Browse Indian mutual funds by category → drill into fund holdings → see each stock's live performance → drill further into stock history |

---

## 2. Data Sources — Where to Fetch Data

### 2.1 Stock Market Data (NSE/BSE)

| Data Need | Recommended Source | Type | Auth | Cost | Notes |
|-----------|-------------------|------|------|------|-------|
| **Current price, day high/low, prev close** | `yahoo-finance2` npm package | Near real-time (~15 min delay) | No API key needed | **Free** | Use `.NS` suffix for NSE (e.g., `RELIANCE.NS`), `.BO` for BSE |
| **Historical OHLCV (1 year)** | `yahoo-finance2` npm package | EOD candles | No API key needed | **Free** | Supports `1d`, `1wk`, `1mo` intervals |
| **Stock list (all NSE symbols)** | NSE official CSV / `yahoo-finance2` search | Static + search | None | **Free** | NSE publishes equity list CSV at their website; cache locally |
| **Fallback / Upgrade path** | Alpha Vantage API | Intraday + EOD | Free API key | **Free (25 req/day)** | Good fallback; limited free tier |

#### Why `yahoo-finance2`?
- **No API key** required — zero setup friction
- **Reliable** — actively maintained npm package, handles rate-limiting
- **Covers NSE/BSE** — just append `.NS` or `.BO` to ticker
- **Rich data** — returns `regularMarketPrice`, `regularMarketDayHigh`, `regularMarketDayLow`, `regularMarketPreviousClose`, `regularMarketOpen`, `fiftyTwoWeekHigh`, `fiftyTwoWeekLow`, and more in a single call
- **Historical data** — built-in `.historical()` method returns OHLCV data for any date range

#### Example data points from a single `quote()` call:
```
regularMarketPrice      → Current price (₹)
regularMarketDayHigh    → Session high
regularMarketDayLow     → Session low
regularMarketOpen       → Today's opening price
regularMarketPreviousClose → Yesterday's close
regularMarketVolume     → Today's volume
fiftyTwoWeekHigh/Low    → 52-week range
```

---

### 2.2 Mutual Fund Data (Hybrid Approach — 2 APIs)

We use **two complementary APIs** — your RapidAPI key for fund listing/latest NAV, and mfapi.in for historical NAV:

| Data Need | Recommended Source | Auth | Cost | Notes |
|-----------|-------------------|------|------|-------|
| **Fund list + latest NAV + categories** | ✅ RapidAPI: `latest-mutual-fund-nav` | Your RapidAPI key | **Free** | **TESTED & WORKING** — 8,713 schemes, 92 categories, 54 fund families |
| **Filter by fund family** | ✅ RapidAPI: `latest-mutual-fund-nav` | Your RapidAPI key | **Free** | `?Mutual_Fund_Family=Axis+Mutual+Fund` works (387 Axis schemes returned) |
| **NAV history (since 2006)** | `api.mfapi.in` | None | **Free** | Returns full historical NAV — 3,430+ data points per scheme (tested with scheme 120503) |
| **Fund holdings (which stocks a fund holds)** | MF Forecast API (via RapidAPI) | Free RapidAPI key | **Free (500K req/mo)** | Returns stock name, ticker, weight %, quantity, ISIN |

---

#### ✅ API 1: RapidAPI `latest-mutual-fund-nav` (TESTED — Your Key Works)

**Endpoint:**
```
GET https://latest-mutual-fund-nav.p.rapidapi.com/latest?Scheme_Type=Open
```

**Headers:**
```
x-rapidapi-host: latest-mutual-fund-nav.p.rapidapi.com
x-rapidapi-key: <your-key>
```

**Supported Query Parameters:**
| Parameter | Example | Notes |
|-----------|---------|-------|
| `Scheme_Type` | `Open` | Filter: Open Ended / Close Ended |
| `Mutual_Fund_Family` | `Axis+Mutual+Fund` | Filter by AMC (54 families available) |
| `Scheme_Code` | `120503` | Specific scheme code |

**Response per scheme (actual tested data):**
```json
{
  "Scheme_Code": 119769,
  "Date": "27-Nov-2026",
  "ISIN_Div_Payout_ISIN_Growth": "INF174K01KZ9",
  "ISIN_Div_Reinvestment": "-",
  "Mutual_Fund_Family": "Kotak Mahindra Mutual Fund",
  "Net_Asset_Value": 187.406,
  "Option": "Growth",
  "Plan": "Direct Plan",
  "Scheme_Category": "Equity Scheme - Contra Fund",
  "Scheme_Name": "Kotak Contra Fund",
  "Scheme_Type": "Open Ended Schemes"
}
```

**Test Results Summary:**
| Metric | Value |
|--------|-------|
| Total schemes returned | **8,713** |
| Schemes with valid NAV | **8,579** (98.5%) |
| Schemes with null/zero NAV | 134 (1.5% — segregated/closed schemes) |
| Unique categories | **92** |
| Unique fund families (AMCs) | **54** |
| Equity schemes | **2,912** |
| Fields per entry | `Scheme_Code`, `Date`, `ISIN`, `Mutual_Fund_Family`, `Net_Asset_Value`, `Option`, `Plan`, `Scheme_Category`, `Scheme_Name`, `Scheme_Type` |

**Available Equity Categories (from actual data):**
- Equity Scheme - Large Cap Fund
- Equity Scheme - Mid Cap Fund
- Equity Scheme - Small Cap Fund
- Equity Scheme - Multi Cap Fund
- Equity Scheme - Flexi Cap Fund
- Equity Scheme - ELSS
- Equity Scheme - Contra Fund
- Equity Scheme - Value Fund
- Equity Scheme - Sectoral/Thematic
- Equity Scheme - Focused Fund
- Equity Scheme - Dividend Yield Fund

---

#### API 2: mfapi.in (for Historical NAV — No Key Needed)

**Endpoints:**
```
GET https://api.mfapi.in/mf/{scheme_code}            → Full NAV history
GET https://api.mfapi.in/mf/{scheme_code}/latest     → Latest NAV only
```

**Tested Response (scheme 120503 — Axis ELSS Direct Growth):**
```json
{
  "meta": {
    "fund_house": "Axis Mutual Fund",
    "scheme_type": "Open Ended Schemes",
    "scheme_category": "Equity Schemes - ELSS- Tax Saver Fund",
    "scheme_code": 120503,
    "scheme_name": "Axis ELSS- Tax Saver Fund - Direct Plan - Growth Option"
  },
  "data": [
    { "date": "27-11-2026", "nav": "117.14170" },
    { "date": "26-11-2026", "nav": "117.85560" },
    "... 3,430 entries going back to 2013 ..."
  ]
}
```

---

#### API 3: MF Forecast API (for Fund Holdings — via RapidAPI)
```
GET /funds/{amfi_code}/holdings
```
Returns stock-level breakdown:
```json
{
  "scheme_name": "Axis Bluechip Fund - Growth",
  "fund_house": "Axis Mutual Fund",
  "category": "Large Cap",
  "aum_cr": 34521.45,
  "expense_ratio": 1.64,
  "asset_allocation": {
    "equity_pct": 97.2,
    "debt_pct": 0.0,
    "cash_pct": 2.8
  },
  "holdings": [
    {
      "stock_name": "HDFC Bank Ltd.",
      "ticker": "HDFCBANK",
      "isin": "INE040A01034",
      "weight_pct": 9.82,
      "quantity": 4250000,
      "asset_type": "Equity"
    }
  ]
}
```

> **HOW THE 3 APIs WORK TOGETHER:**
> 1. **RapidAPI (`latest-mutual-fund-nav`)** → List all funds, latest NAV, filter by category/family — **your primary MF data source**
> 2. **mfapi.in** → Fetch full historical NAV chart data for any scheme (using `Scheme_Code` from API 1)
> 3. **MF Forecast** → Fetch stock-level holdings for a fund (which stocks it owns, weight %, etc.)

---

## 3. Tech Stack & Architecture

### 3.1 Frontend (React)

| Component | Library | Why |
|-----------|---------|-----|
| **Framework** | React (via Vite) | Fast dev, HMR, modern tooling |
| **Routing** | React Router v6 | Client-side navigation |
| **Charts** | TradingView Lightweight Charts | Best-in-class financial charts, ~40KB, Canvas-based, free (Apache 2.0) |
| **Data Tables** | TanStack Table (React Table v8) | Sorting, filtering, pagination |
| **HTTP Client** | Axios | Clean API calls |
| **State Management** | React Query (TanStack Query) | Server state caching, background refresh, loading/error states |
| **UI Components** | Shadcn/ui or custom components | Premium dark-mode design |
| **Icons** | Lucide React | Clean financial icons |

### 3.2 Backend (Node.js)

| Component | Library | Why |
|-----------|---------|-----|
| **Framework** | Express.js | Lightweight, well-known |
| **Stock Data** | `yahoo-finance2` | NSE/BSE quotes + history, no API key |
| **MF NAV Data** | HTTP calls to `api.mfapi.in` | Free, no key |
| **MF Holdings** | HTTP calls to MF Forecast (RapidAPI) | Free tier, needs RapidAPI key |
| **Caching** | `node-cache` (in-memory) | Avoid hitting external APIs on every request |
| **Rate Limiting** | `express-rate-limit` | Protect backend from abuse |
| **CORS** | `cors` middleware | Allow React dev server |

### 3.3 Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                     React Frontend                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐   │
│  │ Stock    │  │ Mutual   │  │ Stock Detail +       │   │
│  │ List     │  │ Fund List│  │ Interactive Charts   │   │
│  └────┬─────┘  └────┬─────┘  └──────────┬───────────┘   │
│       │              │                   │               │
│       └──────────────┼───────────────────┘               │
│                      │  Axios / React Query              │
└──────────────────────┼───────────────────────────────────┘
                       │  HTTP REST API
┌──────────────────────┼───────────────────────────────────┐
│                 Node.js Backend (Express)                 │
│                      │                                   │
│  ┌───────────────────┼──────────────────────────┐        │
│  │           API Router Layer                    │        │
│  │  /api/stocks    /api/mf    /api/stock/:symbol │        │
│  └───────┬─────────────┬──────────┬──────────────┘        │
│          │             │          │                       │
│  ┌───────▼──┐  ┌───────▼──┐  ┌───▼───────────┐          │
│  │ yahoo-   │  │ mfapi.in │  │ MF Forecast   │          │
│  │ finance2 │  │ (HTTP)   │  │ (RapidAPI)    │          │
│  └──────────┘  └──────────┘  └───────────────┘          │
│                                                          │
│  ┌──────────────────────────────────────────────┐        │
│  │          In-Memory Cache (node-cache)         │        │
│  │   Stock quotes: 5 min TTL                     │        │
│  │   MF NAV: 24 hour TTL                         │        │
│  │   MF Holdings: 7 day TTL                      │        │
│  │   Stock list: 24 hour TTL                     │        │
│  └──────────────────────────────────────────────┘        │
└──────────────────────────────────────────────────────────┘
```

---

## 4. API Design (Backend REST Endpoints)

### 4.1 Stock APIs

| Method | Endpoint | Description | Source |
|--------|----------|-------------|--------|
| `GET` | `/api/stocks` | List all NSE stocks (name, symbol, sector) | Cached NSE equity list |
| `GET` | `/api/stocks/search?q=reliance` | Search stocks by name/symbol | yahoo-finance2 search |
| `GET` | `/api/stocks/:symbol/quote` | Current price, day OHLC, prev close, volume, 52W range | yahoo-finance2 quote |
| `GET` | `/api/stocks/:symbol/history?period=1y` | Historical OHLCV candles | yahoo-finance2 historical |

### 4.2 Mutual Fund APIs

| Method | Endpoint | Description | Source |
|--------|----------|-------------|--------|
| `GET` | `/api/mf` | List all mutual fund schemes (paginated) | mfapi.in |
| `GET` | `/api/mf/search?q=axis bluechip` | Search funds by name | mfapi.in search |
| `GET` | `/api/mf/categories` | List fund categories (Large Cap, ELSS, etc.) | Local mapping |
| `GET` | `/api/mf/:schemeCode` | Fund NAV history | mfapi.in |
| `GET` | `/api/mf/:schemeCode/latest` | Latest NAV | mfapi.in |
| `GET` | `/api/mf/:schemeCode/holdings` | Fund stock holdings + weights | MF Forecast API |
| `GET` | `/api/mf/:schemeCode/holdings/:ticker/quote` | Real-time quote for a held stock | yahoo-finance2 |

---

## 5. Frontend Pages & User Flow

### 5.1 Page Structure

```
/                           → Dashboard (market overview + top movers)
/stocks                     → Stock List (searchable, filterable table)
/stocks/:symbol             → Stock Detail (price card + candlestick chart + history table)
/mutual-funds               → Mutual Fund List (by category tabs)
/mutual-funds/:schemeCode   → Fund Detail (NAV chart + holdings list)
```

### 5.2 User Flow — Stocks

```
Stock List Page                    Stock Detail Page
┌──────────────────────┐          ┌──────────────────────────────────┐
│ 🔍 Search...         │          │ RELIANCE.NS                      │
│                      │          │ Reliance Industries Ltd.         │
│ ┌────┬────────┬─────┐│          │                                  │
│ │Sym │ Name   │Price││          │ ₹2,456.80  ▲ +1.2% (+₹29.10)   │
│ ├────┼────────┼─────┤│  click   │                                  │
│ │REL │Relianc │2456 ││ ───────▶ │ Open: ₹2,430  High: ₹2,470      │
│ │TCS │TCS    │3890 ││          │ Low:  ₹2,425  Prev:  ₹2,427     │
│ │INF │Infosys│1567 ││          │ Volume: 12.5M  52W: ₹2,100-2,800│
│ └────┴────────┴─────┘│          │                                  │
│                      │          │ ┌────────────────────────────┐   │
│ Showing 1-50 of 2000 │          │ │  📊 Candlestick Chart      │   │
└──────────────────────┘          │ │  (1Y history, zoomable)    │   │
                                  │ └────────────────────────────┘   │
                                  │                                  │
                                  │ ┌────────────────────────────┐   │
                                  │ │  📋 Price History Table     │   │
                                  │ │  Date | O | H | L | C | Vol│   │
                                  │ └────────────────────────────┘   │
                                  └──────────────────────────────────┘
```

### 5.3 User Flow — Mutual Funds

```
MF List Page                       MF Detail Page                        Stock Detail
┌──────────────────────┐          ┌──────────────────────────────┐      (same as above)
│ Categories:          │          │ Axis Bluechip Fund - Growth  │
│ [Large Cap] [Mid Cap]│          │ AUM: ₹34,521 Cr             │
│ [ELSS] [Index] ...   │          │ Latest NAV: ₹52.34          │
│                      │          │ Expense: 1.64%               │
│ ┌────────────┬──────┐│          │                              │
│ │ Fund Name  │ NAV  ││  click   │ Asset: 97% Equity | 3% Cash │
│ ├────────────┼──────┤│ ───────▶ │                              │
│ │Axis Blue   │52.34 ││          │ ┌──────────────────────────┐ │
│ │HDFC Top100 │89.12 ││          │ │  📊 NAV Chart (1Y)       │ │
│ │SBI Blue    │67.89 ││          │ └──────────────────────────┘ │
│ └────────────┴──────┘│          │                              │  click
│                      │          │ Holdings:                    │ ───────▶  Stock Detail
└──────────────────────┘          │ ┌──────┬────┬───┬──────────┐│          Page
                                  │ │Stock │Wt% │LTP│ Gain/Loss││
                                  │ ├──────┼────┼───┼──────────┤│
                                  │ │HDFC  │9.8%│₹16│ ▲ +0.8%  ││
                                  │ │INFY  │8.2%│₹15│ ▼ -0.3%  ││
                                  │ │TCS   │7.1%│₹38│ ▲ +1.2%  ││
                                  │ └──────┴────┴───┴──────────┘│
                                  └──────────────────────────────┘
```

---

## 6. Caching Strategy

Since we're using free APIs, aggressive caching is essential to avoid rate limits and keep the app fast.

| Data Type | Cache TTL | Reason |
|-----------|-----------|--------|
| Stock list (all symbols) | 24 hours | Rarely changes |
| Stock quote (current price) | 5 minutes | Balances freshness vs. API limits |
| Stock history (1Y OHLCV) | 1 hour | EOD data doesn't change intraday |
| MF scheme list | 24 hours | Rarely changes |
| MF NAV (latest) | 24 hours | NAV updates once daily (after market close) |
| MF NAV history | 24 hours | Historical data is static |
| MF Holdings | 7 days | Portfolio disclosed monthly |

---

## 7. Key Challenges & Solutions

| Challenge | Solution |
|-----------|----------|
| **Yahoo Finance rate limiting** | In-memory cache + stagger requests + batch where possible |
| **MF holdings not available via mfapi.in** | Use MF Forecast API (RapidAPI) which provides holdings with stock tickers |
| **Linking MF holdings to live stock prices** | MF Forecast returns `ticker`, append `.NS` and fetch via yahoo-finance2 |
| **Large stock list (~2000 NSE symbols)** | Server-side pagination + client-side search + virtual scrolling |
| **Chart performance with 1Y daily data (~250 data points)** | Lightweight Charts handles this easily (designed for 10K+ points) |
| **Free API downtime** | Implement fallback: yahoo-finance2 → Alpha Vantage → cached stale data |

---

## 8. Future Upgrade Path (Real-Time Data)

When ready to upgrade from EOD to real-time:

| Upgrade | How |
|---------|-----|
| **WebSocket live prices** | Use Angel One SmartAPI or Upstox API (free with demat account) |
| **Real-time streaming** | Backend WebSocket server → push price updates to React via Socket.io |
| **Intraday charts** | yahoo-finance2 supports `1m`, `5m`, `15m` intervals for intraday |
| **Push notifications** | Price alerts when stock crosses threshold |

---

## 9. Phased Delivery Plan

### Phase 1 — Foundation (Week 1-2)
- [ ] Set up Vite + React frontend project
- [ ] Set up Express.js backend project
- [ ] Integrate `yahoo-finance2` for stock quotes + history
- [ ] Build Stock List page (search + paginated table)
- [ ] Build Stock Detail page (price card + candlestick chart)
- [ ] Implement in-memory caching layer

### Phase 2 — Mutual Funds (Week 3-4)
- [ ] Integrate `mfapi.in` for fund list + NAV data
- [ ] Integrate MF Forecast API for fund holdings
- [ ] Build Mutual Fund List page (category tabs + search)
- [ ] Build Mutual Fund Detail page (NAV chart + holdings table)
- [ ] Link holdings → Stock Detail page (drill-down flow)

### Phase 3 — Polish & UX (Week 5)
- [ ] Dashboard/home page with market summary
- [ ] Dark mode theme (premium glassmorphism design)
- [ ] Loading skeletons, error states, empty states
- [ ] Responsive design (mobile-friendly)
- [ ] Performance optimization (virtual scrolling for large lists)

### Phase 4 — Enhancements (Future)
- [ ] Watchlist / favorites (localStorage)
- [ ] Price comparison (overlay multiple stocks on one chart)
- [ ] Technical indicators (SMA, EMA on chart)
- [ ] Real-time WebSocket upgrade
- [ ] Portfolio tracker (input your holdings, track P&L)
- [ ] Sector-wise analysis and heatmaps

---

## 10. External API Keys Required

| API | Key Needed? | How to Get |
|-----|------------|------------|
| `yahoo-finance2` | ❌ No | Just `npm install yahoo-finance2` |
| `api.mfapi.in` | ❌ No | Direct HTTP calls, no auth |
| MF Forecast (RapidAPI) | ✅ Yes (free) | Sign up at rapidapi.com → subscribe to MF Forecast API (free plan: 500K req/month) |
| Alpha Vantage (optional fallback) | ✅ Yes (free) | Sign up at alphavantage.co for free API key (25 req/day) |

---

## 11. Project Folder Structure (Planned)

```
stock-analyzer/
├── spec/
│   ├── initial.md                  # Original requirements
│   └── implementation-plan.md      # This document
├── client/                         # React Frontend (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── charts/             # Candlestick, Line chart wrappers
│   │   │   ├── stocks/             # StockList, StockCard, StockDetail
│   │   │   ├── mutual-funds/       # MFList, MFDetail, HoldingsTable
│   │   │   └── common/             # Header, Sidebar, SearchBar, Loader
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── StockListPage.jsx
│   │   │   ├── StockDetailPage.jsx
│   │   │   ├── MFListPage.jsx
│   │   │   └── MFDetailPage.jsx
│   │   ├── services/               # API call functions (axios)
│   │   ├── hooks/                  # Custom React Query hooks
│   │   ├── styles/                 # CSS files
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── server/                         # Node.js Backend (Express)
│   ├── src/
│   │   ├── routes/
│   │   │   ├── stocks.js           # /api/stocks routes
│   │   │   └── mutual-funds.js     # /api/mf routes
│   │   ├── services/
│   │   │   ├── yahoo-finance.js    # yahoo-finance2 wrapper
│   │   │   ├── mfapi.js            # mfapi.in wrapper
│   │   │   └── mf-forecast.js      # MF Forecast API wrapper
│   │   ├── middleware/
│   │   │   ├── cache.js            # Caching middleware
│   │   │   └── error-handler.js    # Error handling
│   │   └── app.js                  # Express app setup
│   ├── .env                        # API keys (RapidAPI key)
│   └── package.json
└── README.md
```

---

## 12. Summary

| Aspect | Decision |
|--------|----------|
| **Stock data** | `yahoo-finance2` (free, no key, NSE/BSE, quotes + history) |
| **MF NAV data** | `api.mfapi.in` (free, no key, all schemes + NAV history) |
| **MF Holdings** | MF Forecast via RapidAPI (free tier, 500K req/mo, stock-level holdings) |
| **Charts** | TradingView Lightweight Charts (free, ~40KB, candlestick + line) |
| **Caching** | In-memory with TTLs (5min quotes → 7day holdings) |
| **Data freshness** | ~15 min delayed quotes, EOD history (upgradeable to real-time later) |
| **Total cost** | **₹0** — all data sources are free tier |
