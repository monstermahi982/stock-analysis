# 📈 StockPulse — Indian Stock & Mutual Fund Real-Time Analyzer

An institutional-grade web platform for analyzing Indian Equities (NSE/BSE) and AMFI-registered Mutual Funds.

Built with **Node.js Express** + **React (Vite)** + **TradingView Lightweight Charts**.

---

## 🌟 Key Features

### 1. Equities & Stocks Explorer
- **Real-time Quotes**: LTP, Today's Change, Percentage Gain/Loss, Session Open, High, Low, Previous Close, 52-Week High & Low, and Volume.
- **Interactive Candlestick Charts**: Canvas-accelerated 1-Year OHLCV candlestick chart powered by **TradingView Lightweight Charts** with crosshair inspection and volume histogram.
- **Area Chart Toggle**: Smooth transition between candlesticks and area lines.
- **Historical Daily OHLC Records**: Full 1-year tabular records with daily price action and pagination.
- **Sector Filtering & Instant Search**: Filter by Banking, IT, Pharma, Automobile, Energy, FMCG, and search by ticker or company name.

### 2. Mutual Funds Directory & Analytics
- **8,600+ AMFI Schemes**: Comprehensive mutual fund listing powered by RapidAPI and AMFI daily updates.
- **Category Filtering**: Filter across Large Cap, Mid Cap, Small Cap, Flexi Cap, ELSS (Tax Saver), Sectoral/Thematic, Index Funds, and Hybrid/Debt.
- **Fund House (AMC) Filtering**: 54 fund houses (Axis, HDFC, SBI, ICICI Prudential, Kotak, Nippon India, etc.).
- **Historical NAV Growth Chart**: Multi-year interactive NAV area chart (1M, 6M, 1Y, 3Y, 5Y, ALL).
- **Asset Allocation**: Breakdown between Equity % and Cash & Equivalents %.

### 3. Mutual Fund Holdings & Stock Attribution Drill-Down
- **Underlying Equity Positions**: View all stocks held by each mutual fund with portfolio weight percentages.
- **Live Stock Pricing for Holdings**: Real-time stock prices (LTP), today's session high, session low, and gain/loss for every stock held in the portfolio.
- **One-Click Drill-Down**: Clicking any stock inside the mutual fund holdings table instantly navigates to that stock's complete interactive candlestick chart page.

---

## 🛠️ Architecture & Tech Stack

```
stock-analyzer/
├── server/                     # Node.js + Express Backend (Port 5050)
│   ├── src/
│   │   ├── config/constants.js # Curated NSE stocks and MF archetypes
│   │   ├── services/
│   │   │   ├── cache.service.js# In-memory TTL caching (node-cache)
│   │   │   ├── stock.service.js# Yahoo Finance query2 quotes & 1Y OHLCV
│   │   │   └── mf.service.js   # RapidAPI + mfapi.in NAV & holdings
│   │   ├── routes/
│   │   │   ├── stocks.routes.js# /api/stocks REST endpoints
│   │   │   └── mf.routes.js    # /api/mf REST endpoints
│   │   └── app.js              # Express app entry point
│   ├── .env                    # RapidAPI Key and configuration
│   └── package.json
│
├── client/                     # React + Vite Frontend (Port 3000)
│   ├── src/
│   │   ├── components/charts/
│   │   │   ├── TradingViewChart.jsx # Candlestick + Volume + Area Chart
│   │   │   └── NavChart.jsx         # Mutual Fund NAV Area Chart
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx        # Market leaders, top gainers, search
│   │   │   ├── StockListPage.jsx    # Equities directory & sector filter
│   │   │   ├── StockDetailPage.jsx  # Interactive chart & OHLC stats
│   │   │   ├── MFListPage.jsx       # 8,000+ mutual fund directory
│   │   │   └── MFDetailPage.jsx     # NAV chart & underlying stock holdings
│   │   ├── services/api.js          # API client for backend
│   │   ├── App.jsx                  # Master navigation & view switcher
│   │   └── index.css                # Pro dark theme design system
│   ├── vite.config.js               # Proxy /api to backend port 5050
│   └── package.json
│
└── spec/
    ├── initial.md                   # Original requirements
    └── implementation-plan.md       # Implementation blueprint
```

---

## 🚀 How to Run Locally

### 1. Start the Backend Server (Port 5050)
```bash
cd server
npm install
npm start
```

### 2. Start the Frontend Client (Port 3000)
```bash
cd client
npm install
npm run dev
```

Open your browser at **`http://localhost:3000`**.
The Vite frontend proxies all `/api` requests seamlessly to the backend on `http://localhost:5050`.

---

## 📡 Backend REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health status |
| `GET` | `/api/stocks` | Live quotes for popular NSE/BSE stocks |
| `GET` | `/api/stocks/search?q=tata` | Autocomplete search for Indian stocks |
| `GET` | `/api/stocks/:symbol/quote` | Real-time quote (LTP, open, high, low, prev close, 52W range) |
| `GET` | `/api/stocks/:symbol/history?range=1y` | 1-Year daily OHLCV candles formatted for TradingView |
| `GET` | `/api/mf` | Paginated mutual funds (supports `category`, `family`, `search`, `page`, `limit`) |
| `GET` | `/api/mf/categories` | List all available categories and fund houses |
| `GET` | `/api/mf/:schemeCode` | Scheme detail and historical NAV records from mfapi.in |
| `GET` | `/api/mf/:schemeCode/holdings` | Fund stock holdings with dynamic live prices for each stock |
