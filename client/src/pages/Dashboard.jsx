import React, { useEffect, useState } from 'react';
import { StockAPI, MutualFundAPI } from '../services/api';
import { 
  TrendingUp, 
  TrendingDown, 
  Search, 
  Layers, 
  ArrowUpRight, 
  ShieldCheck, 
  Sparkles,
  PieChart,
  BarChart2
} from 'lucide-react';

export default function Dashboard({ onSelectStock, onSelectMF, onNavigate }) {
  const [popularStocks, setPopularStocks] = useState([]);
  const [topFunds, setTopFunds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        const [stocksData, mfData] = await Promise.all([
          StockAPI.getPopularStocks(),
          MutualFundAPI.getSchemes({ limit: 6, category: 'Large Cap' })
        ]);
        setPopularStocks(stocksData || []);
        setTopFunds(mfData?.items || []);
      } catch (err) {
        console.error('Error loading dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  // Handle Search input
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await StockAPI.searchStocks(searchQuery);
        setSearchResults(results.slice(0, 6));
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Derived metrics
  const gainers = [...popularStocks].sort((a, b) => b.changePercent - a.changePercent).slice(0, 4);
  const losers = [...popularStocks].sort((a, b) => a.changePercent - b.changePercent).slice(0, 4);

  return (
    <div>
      {/* Hero Banner with Integrated Search */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.8) 100%)',
        borderRadius: '20px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '2.5rem 2rem',
        marginBottom: '2rem',
        boxShadow: '0 12px 36px rgba(0, 0, 0, 0.35)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Glow decoration */}
        <div style={{
          position: 'absolute',
          top: '-50px',
          right: '-50px',
          width: '200px',
          height: '200px',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ maxWidth: '750px', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', padding: '0.3rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: '600', marginBottom: '1rem', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
            <Sparkles size={14} /> NSE & BSE Real-Time Financial Intelligence
          </div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.4rem', fontWeight: '700', lineHeight: 1.15, marginBottom: '0.75rem' }}>
            Analyze Indian Equities & Mutual Funds with Precision
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '1.05rem', lineHeight: 1.5, marginBottom: '1.75rem' }}>
            Real-time quotes, 1-year TradingView candlestick charts, AMFI mutual fund analytics, and underlying stock portfolio attribution.
          </p>

          {/* Quick Search */}
          <div className="search-container" style={{ position: 'relative' }}>
            <Search size={18} className="search-icon-pos" />
            <input
              type="text"
              className="search-input"
              placeholder="Search NSE/BSE stocks (e.g. RELIANCE, TCS, HDFCBANK, INFY)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            {/* Autocomplete Dropdown */}
            {searchResults.length > 0 && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: 0,
                right: 0,
                background: '#0f172a',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                borderRadius: '12px',
                zIndex: 50,
                overflow: 'hidden',
                boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
              }}>
                {searchResults.map(item => (
                  <div
                    key={item.symbol}
                    onClick={() => {
                      onSelectStock(item.symbol);
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                    style={{
                      padding: '0.75rem 1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.1)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div>
                      <div style={{ fontWeight: '600', color: '#fff', fontSize: '0.9rem' }}>{item.symbol}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.name}</div>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                      {item.sector || 'Equities'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Popular Stocks Ticker Strip */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BarChart2 size={18} color="#38bdf8" /> Market Leaders (Nifty 50)
        </h2>
        <button onClick={() => onNavigate('stocks')} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
          View All Stocks <ArrowUpRight size={14} />
        </button>
      </div>

      <div className="market-strip">
        {loading ? (
          <div className="loader-container" style={{ gridColumn: '1 / -1' }}>
            <div className="spinner"></div>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Loading live market data...</p>
          </div>
        ) : (
          popularStocks.slice(0, 8).map(stock => {
            const isUp = stock.change >= 0;
            return (
              <div key={stock.symbol} className="ticker-card" onClick={() => onSelectStock(stock.symbol)}>
                <div className="ticker-header">
                  <span className="ticker-sym">{stock.symbol.replace('.NS', '')}</span>
                  <span className={`pill-badge ${isUp ? 'up' : 'down'}`}>
                    {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {isUp ? `+${stock.changePercent}%` : `${stock.changePercent}%`}
                  </span>
                </div>
                <div className="ticker-name">{stock.name}</div>
                <div className="ticker-price-row">
                  <span className="ticker-price">₹{stock.currentPrice?.toLocaleString('en-IN') || '0.00'}</span>
                  <span style={{ fontSize: '0.75rem', color: isUp ? '#10b981' : '#f43f5e', fontFamily: 'JetBrains Mono' }}>
                    {isUp ? `+₹${stock.change}` : `₹${stock.change}`}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Gainers & Losers Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        {/* Top Gainers */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <TrendingUp size={18} /> Top Daily Gainers
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Session</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {gainers.map(stock => (
              <div
                key={stock.symbol}
                onClick={() => onSelectStock(stock.symbol)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  background: 'rgba(16, 185, 129, 0.05)',
                  border: '1px solid rgba(16, 185, 129, 0.15)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div>
                  <div style={{ fontWeight: '600', color: '#fff', fontSize: '0.9rem' }}>{stock.symbol.replace('.NS', '')}</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{stock.name}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'JetBrains Mono', fontWeight: '600', color: '#fff', fontSize: '0.95rem' }}>
                    ₹{stock.currentPrice?.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontFamily: 'JetBrains Mono', fontSize: '0.75rem', color: '#10b981' }}>
                    +{stock.changePercent}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Losers / Pullbacks */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#f43f5e', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <TrendingDown size={18} /> Session Pullbacks
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Session</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {losers.map(stock => (
              <div
                key={stock.symbol}
                onClick={() => onSelectStock(stock.symbol)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  background: 'rgba(244, 63, 94, 0.05)',
                  border: '1px solid rgba(244, 63, 94, 0.15)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div>
                  <div style={{ fontWeight: '600', color: '#fff', fontSize: '0.9rem' }}>{stock.symbol.replace('.NS', '')}</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{stock.name}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'JetBrains Mono', fontWeight: '600', color: '#fff', fontSize: '0.95rem' }}>
                    ₹{stock.currentPrice?.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontFamily: 'JetBrains Mono', fontSize: '0.75rem', color: '#f43f5e' }}>
                    {stock.changePercent}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Featured Mutual Funds */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <PieChart size={18} color="#a855f7" /> Popular Mutual Funds (Live AMFI Feed)
        </h2>
        <button onClick={() => onNavigate('mf')} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
          Explore 8,000+ Funds <ArrowUpRight size={14} />
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        {topFunds.map(fund => (
          <div
            key={fund.schemeCode}
            className="glass-card"
            style={{ cursor: 'pointer', padding: '1.25rem' }}
            onClick={() => onSelectMF(fund.schemeCode)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.7rem', color: '#c084fc', background: 'rgba(168, 85, 247, 0.15)', padding: '0.15rem 0.5rem', borderRadius: '4px', border: '1px solid rgba(168, 85, 247, 0.25)' }}>
                {fund.category}
              </span>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{fund.date}</span>
            </div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: '#fff', marginBottom: '0.5rem', minHeight: '40px', lineHeight: 1.3 }}>
              {fund.schemeName}
            </h4>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.75rem' }}>
              {fund.family}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Latest NAV:</span>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: '1.15rem', fontWeight: '700', color: '#fff' }}>
                ₹{fund.nav?.toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
