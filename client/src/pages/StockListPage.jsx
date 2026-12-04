import React, { useState, useEffect } from 'react';
import { StockAPI } from '../services/api';
import { Search, TrendingUp, TrendingDown, ArrowUpDown, Filter, ChevronRight } from 'lucide-react';

export default function StockListPage({ onSelectStock }) {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sortField, setSortField] = useState('changePercent');
  const [sortAsc, setSortAsc] = useState(false);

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
                      <td style={{ textAlign: 'center', width: '40px' }}>
                        <ChevronRight size={16} color="#64748b" />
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
    </div>
  );
}
