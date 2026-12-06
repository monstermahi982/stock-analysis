import React, { useEffect, useState } from 'react';
import { StockAPI, MutualFundAPI } from '../services/api';
import { PersonalStore, usePersonalStore } from '../services/storage';
import BuyStockModal from '../components/BuyStockModal';
import {
  TrendingUp,
  TrendingDown,
  Search,
  ArrowUpRight,
  PieChart,
  BarChart2,
  Star,
  Briefcase,
  Calendar
} from 'lucide-react';

const INDEX_TABS = [
  { label: 'Nifty 50', value: 'nifty50' },
  { label: 'Bank Nifty', value: 'bankNifty' },
  { label: 'Nifty Midcap 100', value: 'midcap100' },
  { label: 'Nifty Smallcap', value: 'smallcap' }
];

const MF_TABS = [
  { label: 'Large Cap', value: 'Large Cap' },
  { label: 'Mid Cap', value: 'Mid Cap' },
  { label: 'Small Cap', value: 'Small Cap' }
];

const DAY_FILTERS = [
  { label: 'Last 1 Day', value: 1 },
  { label: 'Last 2 Days', value: 2 },
  { label: 'Last 5 Days', value: 5 },
  { label: 'Last 10 Days', value: 10 }
];

export default function Dashboard({ onSelectStock, onSelectMF, onNavigate }) {
  const personal = usePersonalStore();

  // Global trader filters
  const [days, setDays] = useState(1); // 1 | 2 | 5 | 10
  const [topLimit, setTopLimit] = useState(5); // 5 | 10

  // Index movers state
  const [activeIndex, setActiveIndex] = useState('nifty50');
  const [indexData, setIndexData] = useState(null);
  const [indexLoading, setIndexLoading] = useState(true);

  // Mutual Fund movers state
  const [activeMFCat, setActiveMFCat] = useState('Large Cap');
  const [mfData, setMfData] = useState(null);
  const [mfLoading, setMfLoading] = useState(true);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Buy modal state
  const [buyTarget, setBuyTarget] = useState(null);

  useEffect(() => {
    async function loadIndex() {
      try {
        setIndexLoading(true);
        const res = await StockAPI.getIndexMovers({ index: activeIndex, days, limit: topLimit });
        setIndexData(res);
      } catch (err) {
        console.error('Error loading index movers:', err);
      } finally {
        setIndexLoading(false);
      }
    }
    loadIndex();
  }, [activeIndex, days, topLimit]);

  useEffect(() => {
    async function loadMF() {
      try {
        setMfLoading(true);
        const res = await MutualFundAPI.getCategoryMovers({ category: activeMFCat, days, limit: topLimit });
        setMfData(res);
      } catch (err) {
        console.error('Error loading MF movers:', err);
      } finally {
        setMfLoading(false);
      }
    }
    loadMF();
  }, [activeMFCat, days, topLimit]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const results = await StockAPI.searchStocks(searchQuery);
        setSearchResults(results.slice(0, 6));
      } catch (err) {
        console.error('Search error:', err);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const favStockSet = new Set(personal.favStocks.map(s => s.symbol));
  const favMFSet = new Set(personal.favMFs.map(m => Number(m.schemeCode)));

  const renderStockTable = (rows, isGainer) => (
    <div className="glass-card" style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <h3 style={{
          fontSize: '0.95rem',
          fontWeight: '700',
          color: isGainer ? '#10b981' : '#f43f5e',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}>
          {isGainer ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          Top {topLimit} {isGainer ? 'Gainers' : 'Losers'}
        </h3>
        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
          {days === 1 ? '1D' : `${days}D`} Return
        </span>
      </div>

      {indexLoading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
          Loading live prices...
        </div>
      ) : (
        <div className="table-responsive">
          <table className="custom-table" style={{ fontSize: '0.84rem' }}>
            <thead>
              <tr>
                <th style={{ width: '28px' }}>#</th>
                <th>Stock</th>
                <th style={{ textAlign: 'right' }}>Price (₹)</th>
                <th style={{ textAlign: 'right' }}>Change</th>
                <th style={{ textAlign: 'right', width: '92px' }}>Trade</th>
              </tr>
            </thead>
            <tbody>
              {(rows || []).map((s, idx) => {
                const isFav = favStockSet.has(s.symbol);
                const up = s.changePercent >= 0;
                return (
                  <tr key={s.symbol} onClick={() => onSelectStock(s.symbol)}>
                    <td style={{ fontFamily: 'JetBrains Mono', color: '#64748b', fontWeight: '600' }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: '700', color: '#fff' }}>{s.cleanSymbol}</div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8', maxWidth: '155px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.name}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      <div style={{ fontWeight: '700', color: '#fff' }}>₹{s.currentPrice?.toLocaleString('en-IN')}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>from ₹{s.startPrice?.toLocaleString('en-IN')}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      <span className={`pill-badge ${up ? 'up' : 'down'}`} style={{ fontSize: '0.74rem' }}>
                        {up ? `+${s.changePercent}%` : `${s.changePercent}%`}
                      </span>
                      <div style={{ fontSize: '0.7rem', color: up ? '#10b981' : '#f43f5e', marginTop: '0.15rem' }}>
                        {up ? `+₹${s.change}` : `₹${s.change}`}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', gap: '0.3rem', alignItems: 'center' }}>
                        <button
                          onClick={() => PersonalStore.toggleFavStock(s)}
                          title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
                          style={{
                            background: isFav ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                            border: `1px solid ${isFav ? 'rgba(245, 158, 11, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
                            color: isFav ? '#f59e0b' : '#94a3b8',
                            padding: '0.3rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'inline-flex'
                          }}
                        >
                          <Star size={13} fill={isFav ? '#f59e0b' : 'none'} />
                        </button>
                        <button
                          onClick={() => setBuyTarget(s)}
                          title="Buy Stock"
                          style={{
                            background: 'rgba(16, 185, 129, 0.12)',
                            border: '1px solid rgba(16, 185, 129, 0.35)',
                            color: '#10b981',
                            padding: '0.28rem 0.45rem',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          Buy
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderMFTable = (rows, isGainer) => (
    <div className="glass-card" style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <h3 style={{
          fontSize: '0.95rem',
          fontWeight: '700',
          color: isGainer ? '#10b981' : '#f43f5e',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}>
          {isGainer ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          Top {topLimit} {isGainer ? 'Gainers' : 'Losers'} ({activeMFCat})
        </h3>
        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
          {days === 1 ? '1D' : `${days}D`} NAV
        </span>
      </div>

      {mfLoading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
          Loading mutual fund NAVs...
        </div>
      ) : (
        <div className="table-responsive">
          <table className="custom-table" style={{ fontSize: '0.84rem' }}>
            <thead>
              <tr>
                <th style={{ width: '28px' }}>#</th>
                <th>Mutual Fund</th>
                <th style={{ textAlign: 'right' }}>NAV (₹)</th>
                <th style={{ textAlign: 'right' }}>Change</th>
                <th style={{ textAlign: 'right', width: '44px' }}>Fav</th>
              </tr>
            </thead>
            <tbody>
              {(rows || []).map((f, idx) => {
                const isFav = favMFSet.has(Number(f.schemeCode));
                const up = f.changePercent >= 0;
                return (
                  <tr key={f.schemeCode} onClick={() => onSelectMF(f.schemeCode)}>
                    <td style={{ fontFamily: 'JetBrains Mono', color: '#64748b', fontWeight: '600' }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: '600', color: '#fff', fontSize: '0.82rem', lineHeight: 1.25 }}>
                        {f.schemeName}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        {f.family} • {f.latestDate}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      <div style={{ fontWeight: '700', color: '#fff' }}>₹{f.latestNav?.toFixed(2)}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>from ₹{f.startNav?.toFixed(2)}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      <span className={`pill-badge ${up ? 'up' : 'down'}`} style={{ fontSize: '0.74rem' }}>
                        {up ? `+${f.changePercent}%` : `${f.changePercent}%`}
                      </span>
                      <div style={{ fontSize: '0.7rem', color: up ? '#10b981' : '#f43f5e', marginTop: '0.15rem' }}>
                        {up ? `+₹${f.change?.toFixed(2)}` : `₹${f.change?.toFixed(2)}`}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => PersonalStore.toggleFavMF(f)}
                        title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
                        style={{
                          background: isFav ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          border: `1px solid ${isFav ? 'rgba(245, 158, 11, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
                          color: isFav ? '#f59e0b' : '#94a3b8',
                          padding: '0.3rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'inline-flex'
                        }}
                      >
                        <Star size={13} fill={isFav ? '#f59e0b' : 'none'} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div>
      {/* Trader Header & Quick Search */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: '700', color: '#fff', marginBottom: '0.25rem' }}>
              Indian Market Trader Desk
            </h1>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              Track Nifty 50, Bank Nifty, Midcap 100, Smallcap &amp; Mutual Fund gainers/losers with live prices and paper trading.
            </p>
          </div>

          {/* Personal Summary Pill */}
          <button
            onClick={() => onNavigate('personal')}
            className="btn-secondary"
            style={{ padding: '0.55rem 1rem', borderColor: 'rgba(56, 189, 248, 0.35)', background: 'rgba(56, 189, 248, 0.08)' }}
          >
            <Briefcase size={16} color="#38bdf8" />
            <span>
              Personal: <strong>{personal.holdings.length}</strong> Holdings • <strong>{personal.favStocks.length + personal.favMFs.length}</strong> Favourites
            </span>
            <ArrowUpRight size={15} />
          </button>
        </div>

        {/* Search + Global Timeframe & Top 5/10 Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ position: 'relative', flex: '1 1 320px', maxWidth: '480px' }}>
            <Search size={16} className="search-icon-pos" />
            <input
              type="text"
              className="search-input"
              style={{ padding: '0.65rem 0.85rem 0.65rem 2.4rem', fontSize: '0.88rem' }}
              placeholder="Search any NSE stock (e.g. RELIANCE, TCS, HAL, HDFCBANK)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchResults.length > 0 && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                background: '#0f172a',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: '10px',
                zIndex: 50,
                overflow: 'hidden',
                boxShadow: '0 10px 30px rgba(0,0,0,0.55)'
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
                      padding: '0.65rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      cursor: 'pointer'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '700', color: '#fff', fontSize: '0.88rem' }}>{item.cleanSymbol || item.symbol}</div>
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{item.name}</div>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#38bdf8' }}>Open Chart →</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 1, 2, 5, 10 Days Filter + Top 5 / Top 10 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Calendar size={14} /> Period:
            </span>
            {DAY_FILTERS.map(f => (
              <button
                key={f.value}
                onClick={() => setDays(f.value)}
                className={`btn-secondary ${days === f.value ? 'active' : ''}`}
                style={{ padding: '0.4rem 0.7rem', fontSize: '0.8rem' }}
              >
                {f.label}
              </button>
            ))}

            <div style={{ width: '1px', height: '22px', background: 'rgba(255, 255, 255, 0.1)', margin: '0 0.2rem' }} />

            {[5, 10].map(lim => (
              <button
                key={lim}
                onClick={() => setTopLimit(lim)}
                className={`btn-secondary ${topLimit === lim ? 'active' : ''}`}
                style={{ padding: '0.4rem 0.7rem', fontSize: '0.8rem', fontWeight: '700' }}
              >
                Top {lim}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 1: NSE Index Gainers & Losers */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart2 size={18} color="#38bdf8" /> Index Movers (Top {topLimit} • {days === 1 ? 'Last 1 Day' : `Last ${days} Days`})
          </h2>
          <button onClick={() => onNavigate('stocks')} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
            All 2,608 NSE Stocks <ArrowUpRight size={14} />
          </button>
        </div>

        <div className="tabs-row" style={{ marginBottom: '1rem' }}>
          {INDEX_TABS.map(tab => (
            <button
              key={tab.value}
              onClick={() => setActiveIndex(tab.value)}
              className={`tab-btn ${activeIndex === tab.value ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.25rem' }}>
          {renderStockTable(indexData?.gainers, true)}
          {renderStockTable(indexData?.losers, false)}
        </div>
      </div>

      {/* SECTION 2: Mutual Funds Gainers & Losers */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <PieChart size={18} color="#a855f7" /> Mutual Funds Movers (Top {topLimit} • {days === 1 ? 'Last 1 Day' : `Last ${days} Days`})
          </h2>
          <button onClick={() => onNavigate('mf')} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
            All Mutual Funds <ArrowUpRight size={14} />
          </button>
        </div>

        <div className="tabs-row" style={{ marginBottom: '1rem' }}>
          {MF_TABS.map(tab => (
            <button
              key={tab.value}
              onClick={() => setActiveMFCat(tab.value)}
              className={`tab-btn ${activeMFCat === tab.value ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.25rem' }}>
          {renderMFTable(mfData?.gainers, true)}
          {renderMFTable(mfData?.losers, false)}
        </div>
      </div>

      <BuyStockModal
        isOpen={Boolean(buyTarget)}
        onClose={() => setBuyTarget(null)}
        stock={buyTarget}
        mode="BUY"
      />
    </div>
  );
}
