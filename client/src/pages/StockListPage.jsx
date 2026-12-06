import React, { useState, useEffect } from 'react';
import { StockAPI } from '../services/api';
import { PersonalStore, usePersonalStore } from '../services/storage';
import BuyStockModal from '../components/BuyStockModal';
import { Search, TrendingUp, TrendingDown, ArrowUpDown, Filter, ChevronRight, Star } from 'lucide-react';

export default function StockListPage({ onSelectStock }) {
  const personal = usePersonalStore();
  const [buyTarget, setBuyTarget] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sortField, setSortField] = useState('changePercent');
  const [sortAsc, setSortAsc] = useState(false);

  // Market movers tracker state
  const [moverDays, setMoverDays] = useState(5); // 1 | 5 | 10
  const [moverLimit, setMoverLimit] = useState(5); // 5 | 10 | 20
  const [movers, setMovers] = useState(null);
  const [moversLoading, setMoversLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    async function fetchDirectory() {
      try {
        setLoading(true);
        const res = await StockAPI.getDirectory({
          page,
          limit: 25,
          search: debouncedSearch
        });
        setStocks(res?.items || []);
        setTotal(res?.total || 0);
        setTotalPages(res?.totalPages || 1);
      } catch (err) {
        console.error('Failed to load stocks:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchDirectory();
  }, [page, debouncedSearch]);

  useEffect(() => {
    async function fetchMovers() {
      try {
        setMoversLoading(true);
        const res = await StockAPI.getMovers({ days: moverDays, limit: moverLimit });
        setMovers(res);
      } catch (err) {
        console.error('Failed to load market movers:', err);
      } finally {
        setMoversLoading(false);
      }
    }
    fetchMovers();
  }, [moverDays, moverLimit]);

  // Sorting current page
  const sorted = [...stocks].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];
    if (typeof aVal === 'string') {
      return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    aVal = aVal || 0;
    bVal = bVal || 0;
    return sortAsc ? aVal - bVal : bVal - aVal;
  });

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  return (
    <div>
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: '700', marginBottom: '0.25rem' }}>
            NSE & BSE Equities Directory
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
            Dynamic Indian equities ({total.toLocaleString('en-IN')} NSE stocks) with real-time quotes and 1-year historical analytics.
          </p>
        </div>

        {/* Search */}
        <div style={{ width: '320px', position: 'relative' }}>
          <Search size={16} className="search-icon-pos" />
          <input
            type="text"
            className="search-input"
            style={{ padding: '0.6rem 0.75rem 0.6rem 2.4rem', fontSize: '0.85rem' }}
            placeholder="Search any NSE stock by name or ticker..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* NSE Market Movers Tracker (Today / 5D / 10D, Top 5 / 10 / 20) */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff' }}>
              <TrendingUp size={18} color="#10b981" /> NSE Stock Movers Tracker ({moverDays === 1 ? 'Today' : `Last ${moverDays} Days`})
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.15rem' }}>
              Top {moverLimit} gainers and losers across leading NSE equities with value (₹) and % change
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {[
              { label: 'Today (1D)', value: 1 },
              { label: 'Last 5 Days', value: 5 },
              { label: 'Last 10 Days', value: 10 }
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => setMoverDays(opt.value)}
                className={`btn-secondary ${moverDays === opt.value ? 'active' : ''}`}
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
              >
                {opt.label}
              </button>
            ))}

            <select
              value={moverLimit}
              onChange={(e) => setMoverLimit(Number(e.target.value))}
              style={{
                background: '#0f172a',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                padding: '0.35rem 0.6rem',
                borderRadius: '6px',
                fontSize: '0.78rem',
                outline: 'none'
              }}
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
            </select>
          </div>
        </div>

        {moversLoading ? (
          <div style={{ textAlign: 'center', padding: '1.5rem', color: '#94a3b8', fontSize: '0.85rem' }}>
            Calculating NSE stock gainers &amp; losers...
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.04)', border: '1px solid rgba(16, 185, 129, 0.15)', borderRadius: '10px', padding: '0.9rem' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#10b981', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <TrendingUp size={15} /> Top {moverLimit} Gainers
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {(movers?.gainers || []).map((s, idx) => (
                  <div
                    key={s.symbol}
                    onClick={() => onSelectStock(s.symbol)}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.7rem', background: 'rgba(15, 23, 42, 0.65)', borderRadius: '7px', cursor: 'pointer' }}
                  >
                    <div>
                      <div style={{ fontWeight: '700', color: '#fff', fontSize: '0.85rem' }}>#{idx + 1} {s.cleanSymbol}</div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>₹{s.startPrice} → ₹{s.currentPrice}</div>
                    </div>
                    <div style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#10b981' }}>
                        {s.changePercent >= 0 ? `+${s.changePercent}%` : `${s.changePercent}%`}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                        {s.change >= 0 ? `+₹${s.change}` : `₹${s.change}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: 'rgba(244, 63, 94, 0.04)', border: '1px solid rgba(244, 63, 94, 0.15)', borderRadius: '10px', padding: '0.9rem' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#f43f5e', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <TrendingDown size={15} /> Top {moverLimit} Losers
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {(movers?.losers || []).map((s, idx) => (
                  <div
                    key={s.symbol}
                    onClick={() => onSelectStock(s.symbol)}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.7rem', background: 'rgba(15, 23, 42, 0.65)', borderRadius: '7px', cursor: 'pointer' }}
                  >
                    <div>
                      <div style={{ fontWeight: '700', color: '#fff', fontSize: '0.85rem' }}>#{idx + 1} {s.cleanSymbol}</div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>₹{s.startPrice} → ₹{s.currentPrice}</div>
                    </div>
                    <div style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#f43f5e' }}>
                        {s.changePercent >= 0 ? `+${s.changePercent}%` : `${s.changePercent}%`}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                        {s.change >= 0 ? `+₹${s.change}` : `₹${s.change}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stocks Table */}
      <div className="glass-card" style={{ padding: '0.5rem', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('symbol')} style={{ cursor: 'pointer' }}>
                  Stock Symbol <ArrowUpDown size={12} style={{ verticalAlign: 'middle', opacity: 0.7 }} />
                </th>
                <th>Sector</th>
                <th onClick={() => handleSort('currentPrice')} style={{ cursor: 'pointer', textAlign: 'right' }}>
                  Current Price (LTP) <ArrowUpDown size={12} style={{ verticalAlign: 'middle', opacity: 0.7 }} />
                </th>
                <th onClick={() => handleSort('changePercent')} style={{ cursor: 'pointer', textAlign: 'right' }}>
                  Session Gain/Loss <ArrowUpDown size={12} style={{ verticalAlign: 'middle', opacity: 0.7 }} />
                </th>
                <th style={{ textAlign: 'right' }}>Session High</th>
                <th style={{ textAlign: 'right' }}>Session Low</th>
                <th style={{ textAlign: 'right' }}>Prev Close</th>
                <th style={{ textAlign: 'right' }}>Volume</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9">
                    <div className="loader-container">
                      <div className="spinner"></div>
                      <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Fetching live stock quotes...</p>
                    </div>
                  </td>
                </tr>
              ) : sorted.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    No stocks matching your search criteria.
                  </td>
                </tr>
              ) : (
                sorted.map(stock => {
                  const isUp = stock.change >= 0;
                  const isFav = personal.favStocks.some(s => s.symbol === stock.symbol);
                  return (
                    <tr key={stock.symbol} onClick={() => onSelectStock(stock.symbol)}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: '700', color: '#fff', fontSize: '0.95rem' }}>
                            {stock.symbol.replace('.NS', '')}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                            {stock.name}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.75rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.08)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid rgba(56, 189, 248, 0.15)' }}>
                          {stock.sector || 'Equities'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '600', color: '#fff', fontSize: '0.95rem' }}>
                        ₹{stock.currentPrice?.toLocaleString('en-IN') || '0.00'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span className={`pill-badge ${isUp ? 'up' : 'down'}`}>
                          {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {isUp ? `+${stock.changePercent}%` : `${stock.changePercent}%`}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#10b981', fontSize: '0.85rem' }}>
                        ₹{stock.dayHigh?.toLocaleString('en-IN') || '-'}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#f43f5e', fontSize: '0.85rem' }}>
                        ₹{stock.dayLow?.toLocaleString('en-IN') || '-'}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#94a3b8', fontSize: '0.85rem' }}>
                        ₹{stock.previousClose?.toLocaleString('en-IN') || '-'}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#cbd5e1', fontSize: '0.8rem' }}>
                        {stock.volume ? Number(stock.volume).toLocaleString('en-IN') : '-'}
                      </td>
                      <td style={{ textAlign: 'right', width: '96px' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                          <button
                            onClick={() => PersonalStore.toggleFavStock(stock)}
                            title={isFav ? 'Remove Favourite' : 'Add Favourite'}
                            style={{
                              background: isFav ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                              border: `1px solid ${isFav ? 'rgba(245, 158, 11, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
                              color: isFav ? '#f59e0b' : '#94a3b8',
                              padding: '0.28rem',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'inline-flex'
                            }}
                          >
                            <Star size={13} fill={isFav ? '#f59e0b' : 'none'} />
                          </button>
                          <button
                            onClick={() => setBuyTarget(stock)}
                            style={{
                              background: 'rgba(16, 185, 129, 0.12)',
                              border: '1px solid rgba(16, 185, 129, 0.35)',
                              color: '#10b981',
                              padding: '0.26rem 0.45rem',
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
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
              Page {page} of {totalPages} ({total.toLocaleString('en-IN')} Indian stocks)
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary"
                style={{ opacity: page === 1 ? 0.4 : 1 }}
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-secondary"
                style={{ opacity: page === totalPages ? 0.4 : 1 }}
              >
                Next
              </button>
            </div>
          </div>
        )}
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
