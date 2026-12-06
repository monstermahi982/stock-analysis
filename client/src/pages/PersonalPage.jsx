import React, { useEffect, useState } from 'react';
import { StockAPI, MutualFundAPI } from '../services/api';
import { PersonalStore, usePersonalStore } from '../services/storage';
import BuyStockModal from '../components/BuyStockModal';
import {
  Briefcase,
  Star,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Search,
  Trash2,
  PieChart,
  History,
  ShoppingBag
} from 'lucide-react';

export default function PersonalPage({ onSelectStock, onSelectMF }) {
  const personal = usePersonalStore();
  const [liveQuotes, setLiveQuotes] = useState({});
  const [liveMFs, setLiveMFs] = useState({});
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  // Quick Buy search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Modal state
  const [tradeModal, setTradeModal] = useState(null); // { stock, mode, maxSellQty, avgBuyPrice }

  const refreshLivePrices = async () => {
    const symbols = Array.from(new Set([
      ...personal.holdings.map(h => h.symbol),
      ...personal.favStocks.map(s => s.symbol)
    ]));
    const schemeCodes = personal.favMFs.map(m => m.schemeCode);

    if (symbols.length === 0 && schemeCodes.length === 0) return;

    setLoadingQuotes(true);
    try {
      const quoteEntries = await Promise.all(
        symbols.map(async (sym) => {
          try {
            const q = await StockAPI.getQuote(sym);
            return [sym, q];
          } catch {
            return [sym, null];
          }
        })
      );
      const quoteMap = {};
      quoteEntries.forEach(([sym, q]) => {
        if (q) quoteMap[sym] = q;
      });
      setLiveQuotes(quoteMap);

      const mfEntries = await Promise.all(
        schemeCodes.map(async (code) => {
          try {
            const d = await MutualFundAPI.getDetail(code);
            return [code, d];
          } catch {
            return [code, null];
          }
        })
      );
      const mfMap = {};
      mfEntries.forEach(([code, d]) => {
        if (d) mfMap[code] = d;
      });
      setLiveMFs(mfMap);
    } finally {
      setLoadingQuotes(false);
    }
  };

  useEffect(() => {
    refreshLivePrices();
  }, [personal.holdings.length, personal.favStocks.length, personal.favMFs.length]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await StockAPI.searchStocks(searchQuery);
        setSearchResults(res.slice(0, 6));
      } catch (err) {
        console.error('Quick buy search error:', err);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleQuickBuySelect = async (item) => {
    setSearchQuery('');
    setSearchResults([]);
    try {
      const q = await StockAPI.getQuote(item.symbol);
      setTradeModal({
        stock: {
          symbol: item.symbol,
          cleanSymbol: item.cleanSymbol || item.symbol.replace(/\.(NS|BO)$/i, ''),
          name: q?.name || item.name,
          currentPrice: q?.currentPrice || 0
        },
        mode: 'BUY'
      });
    } catch {
      setTradeModal({
        stock: {
          symbol: item.symbol,
          cleanSymbol: item.cleanSymbol || item.symbol.replace(/\.(NS|BO)$/i, ''),
          name: item.name,
          currentPrice: 0
        },
        mode: 'BUY'
      });
    }
  };

  // Compute Portfolio KPIs
  let totalInvested = 0;
  let totalCurrentValue = 0;
  let totalDayPnl = 0;

  const enrichedHoldings = personal.holdings.map(h => {
    const q = liveQuotes[h.symbol];
    const ltp = q?.currentPrice || h.avgBuyPrice;
    const currentValue = +(h.qty * ltp).toFixed(2);
    const invested = +(h.qty * h.avgBuyPrice).toFixed(2);
    const pnl = +(currentValue - invested).toFixed(2);
    const pnlPct = invested ? +((pnl / invested) * 100).toFixed(2) : 0;
    const dayPnl = q?.change ? +(h.qty * q.change).toFixed(2) : 0;

    totalInvested += invested;
    totalCurrentValue += currentValue;
    totalDayPnl += dayPnl;

    return {
      ...h,
      ltp,
      dayChangePct: q?.changePercent || 0,
      currentValue,
      invested,
      pnl,
      pnlPct,
      dayPnl
    };
  });

  const totalUnrealizedPnl = +(totalCurrentValue - totalInvested).toFixed(2);
  const totalUnrealizedPct = totalInvested ? +((totalUnrealizedPnl / totalInvested) * 100).toFixed(2) : 0;
  const totalRealizedPnl = personal.trades
    .filter(t => t.type === 'SELL' && t.realizedPnl != null)
    .reduce((acc, t) => acc + t.realizedPnl, 0);

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.8rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Briefcase size={22} color="#38bdf8" /> Personal Portfolio &amp; Watchlist
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.88rem' }}>
            Stored locally in your browser. Live prices update your current value and profit/loss automatically.
          </p>
        </div>

        <button onClick={refreshLivePrices} className="btn-secondary" disabled={loadingQuotes}>
          <RefreshCw size={14} className={loadingQuotes ? 'spin-slow' : ''} />
          {loadingQuotes ? 'Refreshing Live Prices...' : 'Refresh Live P&L'}
        </button>
      </div>

      {/* Portfolio KPI Cards */}
      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-box glass-card">
          <div className="stat-box-label">Total Invested</div>
          <div className="stat-box-value">₹{totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
        </div>

        <div className="stat-box glass-card">
          <div className="stat-box-label">Current Value</div>
          <div className="stat-box-value" style={{ color: '#38bdf8' }}>
            ₹{totalCurrentValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>

        <div className="stat-box glass-card">
          <div className="stat-box-label">Unrealized P&amp;L</div>
          <div className="stat-box-value" style={{ color: totalUnrealizedPnl >= 0 ? '#10b981' : '#f43f5e' }}>
            {totalUnrealizedPnl >= 0 ? `+₹${totalUnrealizedPnl.toLocaleString('en-IN')}` : `-₹${Math.abs(totalUnrealizedPnl).toLocaleString('en-IN')}`}
          </div>
          <div style={{ fontSize: '0.75rem', fontFamily: 'JetBrains Mono', color: totalUnrealizedPnl >= 0 ? '#10b981' : '#f43f5e' }}>
            {totalUnrealizedPct >= 0 ? `+${totalUnrealizedPct}%` : `${totalUnrealizedPct}%`}
          </div>
        </div>

        <div className="stat-box glass-card">
          <div className="stat-box-label">Today&apos;s P&amp;L</div>
          <div className="stat-box-value" style={{ color: totalDayPnl >= 0 ? '#10b981' : '#f43f5e' }}>
            {totalDayPnl >= 0 ? `+₹${totalDayPnl.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : `-₹${Math.abs(totalDayPnl).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
          </div>
        </div>

        <div className="stat-box glass-card">
          <div className="stat-box-label">Realized P&amp;L</div>
          <div className="stat-box-value" style={{ color: totalRealizedPnl >= 0 ? '#10b981' : '#f43f5e' }}>
            {totalRealizedPnl >= 0 ? `+₹${totalRealizedPnl.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : `-₹${Math.abs(totalRealizedPnl).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
          </div>
        </div>
      </div>

      {/* Holdings & Quick Buy */}
      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={18} color="#10b981" /> My Holdings ({enrichedHoldings.length})
          </h2>

          {/* Quick Buy Any NSE Stock */}
          <div style={{ position: 'relative', width: '320px' }}>
            <Search size={15} className="search-icon-pos" />
            <input
              type="text"
              className="search-input"
              style={{ padding: '0.5rem 0.75rem 0.5rem 2.2rem', fontSize: '0.82rem' }}
              placeholder="Quick buy any NSE stock..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchResults.length > 0 && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                left: 0,
                right: 0,
                background: '#0f172a',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                borderRadius: '8px',
                zIndex: 50,
                overflow: 'hidden',
                boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
              }}>
                {searchResults.map(item => (
                  <div
                    key={item.symbol}
                    onClick={() => handleQuickBuySelect(item)}
                    style={{
                      padding: '0.55rem 0.85rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      cursor: 'pointer'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '700', color: '#fff', fontSize: '0.84rem' }}>{item.cleanSymbol || item.symbol}</div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{item.name}</div>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: '700' }}>+ Buy</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {enrichedHoldings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8', fontSize: '0.88rem' }}>
            No active stock holdings yet. Use &quot;Quick buy any NSE stock&quot; above or click <strong>Buy</strong> on any stock!
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th style={{ textAlign: 'right' }}>Qty</th>
                  <th style={{ textAlign: 'right' }}>Avg Buy</th>
                  <th style={{ textAlign: 'right' }}>Live LTP</th>
                  <th style={{ textAlign: 'right' }}>Invested</th>
                  <th style={{ textAlign: 'right' }}>Current Value</th>
                  <th style={{ textAlign: 'right' }}>P&amp;L</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {enrichedHoldings.map(h => {
                  const up = h.pnl >= 0;
                  return (
                    <tr key={h.symbol} onClick={() => onSelectStock(h.symbol)}>
                      <td>
                        <div style={{ fontWeight: '700', color: '#fff' }}>{h.cleanSymbol}</div>
                        <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{h.name}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700' }}>{h.qty}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>₹{h.avgBuyPrice.toLocaleString('en-IN')}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                        <div style={{ fontWeight: '700', color: '#fff' }}>₹{h.ltp.toLocaleString('en-IN')}</div>
                        <div style={{ fontSize: '0.7rem', color: h.dayChangePct >= 0 ? '#10b981' : '#f43f5e' }}>
                          {h.dayChangePct >= 0 ? `+${h.dayChangePct}%` : `${h.dayChangePct}%`} today
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#cbd5e1' }}>
                        ₹{h.invested.toLocaleString('en-IN')}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700', color: '#fff' }}>
                        ₹{h.currentValue.toLocaleString('en-IN')}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                        <span className={`pill-badge ${up ? 'up' : 'down'}`}>
                          {up ? `+₹${h.pnl.toLocaleString('en-IN')}` : `-₹${Math.abs(h.pnl).toLocaleString('en-IN')}`} ({up ? `+${h.pnlPct}%` : `${h.pnlPct}%`})
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                          <button
                            onClick={() => setTradeModal({
                              stock: { symbol: h.symbol, cleanSymbol: h.cleanSymbol, name: h.name, currentPrice: h.ltp },
                              mode: 'BUY'
                            })}
                            style={{ background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10b981', padding: '0.28rem 0.5rem', borderRadius: '6px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                          >
                            + Buy
                          </button>
                          <button
                            onClick={() => setTradeModal({
                              stock: { symbol: h.symbol, cleanSymbol: h.cleanSymbol, name: h.name, currentPrice: h.ltp },
                              mode: 'SELL',
                              maxSellQty: h.qty,
                              avgBuyPrice: h.avgBuyPrice
                            })}
                            style={{ background: 'rgba(244, 63, 94, 0.14)', border: '1px solid rgba(244, 63, 94, 0.35)', color: '#f43f5e', padding: '0.28rem 0.5rem', borderRadius: '6px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                          >
                            Sell
                          </button>
                          <button
                            onClick={() => PersonalStore.removeHolding(h.symbol)}
                            title="Remove Holding"
                            style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#94a3b8', padding: '0.28rem', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex' }}
                          >
                            <Trash2 size={13} />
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

      {/* Favourite Stocks & Favourite Mutual Funds */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        {/* Favourite Stocks */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Star size={17} color="#f59e0b" fill="#f59e0b" /> Favourite Stocks ({personal.favStocks.length})
          </h3>
          {personal.favStocks.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.84rem' }}>Click the ★ icon on any stock to save it to your personal watchlist.</p>
          ) : (
            <div className="table-responsive">
              <table className="custom-table" style={{ fontSize: '0.84rem' }}>
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th style={{ textAlign: 'right' }}>Live Price</th>
                    <th style={{ textAlign: 'right' }}>Today</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {personal.favStocks.map(s => {
                    const q = liveQuotes[s.symbol];
                    const up = (q?.changePercent || 0) >= 0;
                    return (
                      <tr key={s.symbol} onClick={() => onSelectStock(s.symbol)}>
                        <td>
                          <div style={{ fontWeight: '700', color: '#fff' }}>{s.cleanSymbol}</div>
                          <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{s.name}</div>
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700', color: '#fff' }}>
                          {q ? `₹${q.currentPrice?.toLocaleString('en-IN')}` : '-'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {q ? (
                            <span className={`pill-badge ${up ? 'up' : 'down'}`} style={{ fontSize: '0.72rem' }}>
                              {up ? `+${q.changePercent}%` : `${q.changePercent}%`}
                            </span>
                          ) : '-'}
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'inline-flex', gap: '0.3rem' }}>
                            <button
                              onClick={() => setTradeModal({
                                stock: { symbol: s.symbol, cleanSymbol: s.cleanSymbol, name: s.name, currentPrice: q?.currentPrice || 0 },
                                mode: 'BUY'
                              })}
                              style={{ background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10b981', padding: '0.25rem 0.45rem', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                            >
                              Buy
                            </button>
                            <button
                              onClick={() => PersonalStore.toggleFavStock(s)}
                              style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.4)', color: '#f59e0b', padding: '0.25rem', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex' }}
                              title="Remove Favourite"
                            >
                              <Star size={13} fill="#f59e0b" />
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

        {/* Favourite Mutual Funds */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <PieChart size={17} color="#a855f7" /> Favourite Mutual Funds ({personal.favMFs.length})
          </h3>
          {personal.favMFs.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.84rem' }}>Click the ★ icon on any mutual fund to save it here.</p>
          ) : (
            <div className="table-responsive">
              <table className="custom-table" style={{ fontSize: '0.84rem' }}>
                <thead>
                  <tr>
                    <th>Mutual Fund</th>
                    <th style={{ textAlign: 'right' }}>Latest NAV</th>
                    <th style={{ textAlign: 'right' }}>1D</th>
                    <th style={{ textAlign: 'right' }}>Fav</th>
                  </tr>
                </thead>
                <tbody>
                  {personal.favMFs.map(m => {
                    const d = liveMFs[m.schemeCode];
                    const up = (d?.navChangePercent || 0) >= 0;
                    return (
                      <tr key={m.schemeCode} onClick={() => onSelectMF(m.schemeCode)}>
                        <td>
                          <div style={{ fontWeight: '600', color: '#fff', fontSize: '0.82rem' }}>{m.schemeName}</div>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{m.family || m.category}</div>
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700', color: '#fff' }}>
                          {d ? `₹${d.currentNav?.toFixed(2)}` : '-'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {d ? (
                            <span className={`pill-badge ${up ? 'up' : 'down'}`} style={{ fontSize: '0.72rem' }}>
                              {up ? `+${d.navChangePercent}%` : `${d.navChangePercent}%`}
                            </span>
                          ) : '-'}
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => PersonalStore.toggleFavMF(m)}
                            style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.4)', color: '#f59e0b', padding: '0.25rem', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex' }}
                            title="Remove Favourite"
                          >
                            <Star size={13} fill="#f59e0b" />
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
      </div>

      {/* Trade History */}
      {personal.trades.length > 0 && (
        <div className="glass-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <History size={17} color="#38bdf8" /> Recent Orders &amp; Trade Log
          </h3>
          <div className="table-responsive">
            <table className="custom-table" style={{ fontSize: '0.82rem' }}>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Stock</th>
                  <th style={{ textAlign: 'right' }}>Qty</th>
                  <th style={{ textAlign: 'right' }}>Price</th>
                  <th style={{ textAlign: 'right' }}>Order Value</th>
                  <th style={{ textAlign: 'right' }}>Realized P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {personal.trades.slice(0, 20).map(t => (
                  <tr key={t.id} onClick={() => onSelectStock(t.symbol)}>
                    <td style={{ color: '#94a3b8', fontFamily: 'JetBrains Mono', fontSize: '0.75rem' }}>
                      {new Date(t.timestamp).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span className={`pill-badge ${t.type === 'BUY' ? 'up' : 'down'}`} style={{ fontSize: '0.72rem' }}>
                        {t.type}
                      </span>
                    </td>
                    <td style={{ fontWeight: '700', color: '#fff' }}>{t.cleanSymbol}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>{t.qty}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>₹{t.price.toLocaleString('en-IN')}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '600' }}>₹{t.totalValue.toLocaleString('en-IN')}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      {t.realizedPnl == null ? '-' : (
                        <span style={{ color: t.realizedPnl >= 0 ? '#10b981' : '#f43f5e', fontWeight: '700' }}>
                          {t.realizedPnl >= 0 ? `+₹${t.realizedPnl.toLocaleString('en-IN')}` : `-₹${Math.abs(t.realizedPnl).toLocaleString('en-IN')}`}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <BuyStockModal
        isOpen={Boolean(tradeModal)}
        onClose={() => setTradeModal(null)}
        stock={tradeModal?.stock}
        mode={tradeModal?.mode || 'BUY'}
        maxSellQty={tradeModal?.maxSellQty || 0}
        avgBuyPrice={tradeModal?.avgBuyPrice || 0}
      />
    </div>
  );
}

