import React, { useState, useEffect } from 'react';
import { StockAPI } from '../services/api';
import { PersonalStore, usePersonalStore } from '../services/storage';
import BuyStockModal from '../components/BuyStockModal';
import TradingViewChart from '../components/charts/TradingViewChart';
import { 
  ArrowLeft, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  Calendar, 
  Activity, 
  Layers, 
  Table as TableIcon,
  RefreshCw,
  Star,
  ShoppingBag
} from 'lucide-react';

export default function StockDetailPage({ symbol, onBack }) {
  const personal = usePersonalStore();
  const [quote, setQuote] = useState(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [dailyHistory, setDailyHistory] = useState(null);
  const [chartHistory, setChartHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartInterval, setChartInterval] = useState('1d');
  const [chartRange, setChartRange] = useState('1y');
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(10);

  async function loadStockData() {
    try {
      setLoading(true);
      const [quoteRes, dailyRes] = await Promise.all([
        StockAPI.getQuote(symbol),
        StockAPI.getHistory(symbol, '1y', '1d')
      ]);
      setQuote(quoteRes);
      setDailyHistory(dailyRes);
      if (chartInterval === '1d' && chartRange === '1y') {
        setChartHistory(dailyRes);
      } else {
        const intervalRes = await StockAPI.getHistory(symbol, chartRange, chartInterval);
        setChartHistory(intervalRes);
      }
    } catch (err) {
      console.error('Error loading stock detail:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setTablePage(1);
    loadStockData();
  }, [symbol]);

  useEffect(() => {
    async function loadChartInterval() {
      if (chartInterval === '1d' && chartRange === '1y' && dailyHistory) {
        setChartHistory(dailyHistory);
        return;
      }
      try {
        const res = await StockAPI.getHistory(symbol, chartRange, chartInterval);
        setChartHistory(res);
      } catch (err) {
        console.error('Error loading chart interval:', err);
      }
    }
    loadChartInterval();
  }, [chartInterval, chartRange, symbol]);

  const handleIntervalChange = (nextInterval, nextRange) => {
    setChartInterval(nextInterval);
    setChartRange(nextRange);
  };

  if (loading && !quote) {
    return (
      <div className="loader-container" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
        <p style={{ color: '#94a3b8' }}>Loading real-time market data for {symbol}...</p>
      </div>
    );
  }

  const isUp = quote?.change >= 0;
  const stockSymbol = quote?.symbol || symbol;
  const isFav = personal.favStocks.some(s => s.symbol === stockSymbol);

  // Extract last day and last-to-last day from historical table
  const tableRows = dailyHistory?.tableData || [];
  const todayRow = tableRows[0];
  const lastDayRow = tableRows[1];
  const lastToLastDayRow = tableRows[2];

  // Table pagination
  const totalPages = Math.ceil(tableRows.length / tablePageSize);
  const paginatedRows = tableRows.slice((tablePage - 1) * tablePageSize, tablePage * tablePageSize);

  return (
    <div>
      {/* Back Button & Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <button onClick={onBack} className="btn-secondary">
          <ArrowLeft size={16} /> Back to Directory
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => PersonalStore.toggleFavStock({ symbol: stockSymbol, name: quote?.name || stockSymbol })}
            className="btn-secondary"
            style={{
              borderColor: isFav ? 'rgba(245, 158, 11, 0.45)' : undefined,
              color: isFav ? '#f59e0b' : undefined,
              background: isFav ? 'rgba(245, 158, 11, 0.12)' : undefined
            }}
          >
            <Star size={14} fill={isFav ? '#f59e0b' : 'none'} /> {isFav ? 'Favourited' : 'Add Favourite'}
          </button>

          <button
            onClick={() => setBuyOpen(true)}
            className="btn-secondary"
            style={{
              background: 'rgba(16, 185, 129, 0.14)',
              borderColor: 'rgba(16, 185, 129, 0.4)',
              color: '#10b981',
              fontWeight: '700'
            }}
          >
            <ShoppingBag size={14} /> Buy Stock
          </button>

          <button onClick={loadStockData} className="btn-secondary" title="Refresh live data">
            <RefreshCw size={14} /> Refresh Quotes
          </button>
        </div>
      </div>

      {/* Stock Summary Hero Card */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '240px',
          height: '100%',
          background: isUp 
            ? 'radial-gradient(circle at right, rgba(16, 185, 129, 0.15) 0%, transparent 70%)' 
            : 'radial-gradient(circle at right, rgba(244, 63, 94, 0.15) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
              <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', fontWeight: '800', letterSpacing: '-0.02em', color: '#fff' }}>
                {quote?.symbol?.replace('.NS', '')}
              </h1>
              <span style={{ fontSize: '0.75rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', padding: '0.2rem 0.6rem', borderRadius: '4px', border: '1px solid rgba(56, 189, 248, 0.25)', fontWeight: '600' }}>
                {quote?.exchange || 'NSE'} • {quote?.currency || 'INR'}
              </span>
            </div>
            <div style={{ color: '#94a3b8', fontSize: '1rem', fontWeight: '500' }}>
              {quote?.name}
            </div>
          </div>

          {/* Current Price Block */}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
              Current Price (LTP)
            </div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: '2.4rem', fontWeight: '800', color: '#fff', lineHeight: 1 }}>
              ₹{quote?.currentPrice?.toLocaleString('en-IN') || '0.00'}
            </div>
            <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', alignItems: 'center' }}>
              <span className={`pill-badge ${isUp ? 'up' : 'down'}`} style={{ fontSize: '0.85rem', padding: '0.25rem 0.65rem' }}>
                {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {isUp ? `+₹${quote?.change}` : `₹${quote?.change}`} ({isUp ? `+${quote?.changePercent}%` : `${quote?.changePercent}%`})
              </span>
            </div>
          </div>
        </div>

        {/* Detailed Stats Grid as explicitly required by user */}
        <div className="stats-grid" style={{ marginTop: '1.5rem', borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '1.25rem' }}>
          <div className="stat-box">
            <div className="stat-box-label">Current Session Open</div>
            <div className="stat-box-value">₹{quote?.dayOpen?.toLocaleString('en-IN') || '-'}</div>
          </div>

          <div className="stat-box">
            <div className="stat-box-label" style={{ color: '#10b981' }}>Current Session High</div>
            <div className="stat-box-value" style={{ color: '#10b981' }}>₹{quote?.dayHigh?.toLocaleString('en-IN') || '-'}</div>
          </div>

          <div className="stat-box">
            <div className="stat-box-label" style={{ color: '#f43f5e' }}>Current Session Low</div>
            <div className="stat-box-value" style={{ color: '#f43f5e' }}>₹{quote?.dayLow?.toLocaleString('en-IN') || '-'}</div>
          </div>

          <div className="stat-box">
            <div className="stat-box-label">Last Day Close (Prev Close)</div>
            <div className="stat-box-value">₹{quote?.previousClose?.toLocaleString('en-IN') || '-'}</div>
          </div>

          <div className="stat-box">
            <div className="stat-box-label">Last-to-Last Day Close</div>
            <div className="stat-box-value">
              {lastToLastDayRow ? `₹${lastToLastDayRow.close?.toLocaleString('en-IN')}` : '₹-'}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.2rem' }}>
              {lastToLastDayRow?.date || ''}
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-box-label">52-Week Range</div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: '0.95rem', fontWeight: '600', color: '#fff', marginTop: '0.2rem' }}>
              ₹{quote?.fiftyTwoWeekLow?.toLocaleString('en-IN') || '-'} — ₹{quote?.fiftyTwoWeekHigh?.toLocaleString('en-IN') || '-'}
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-box-label">Trading Volume</div>
            <div className="stat-box-value" style={{ fontSize: '1.1rem' }}>
              {quote?.volume ? Number(quote.volume).toLocaleString('en-IN') : '-'}
            </div>
          </div>
        </div>
      </div>

      {/* TradingView Interactive Candlestick Chart */}
      <div className="glass-card" style={{ padding: '0.5rem', marginBottom: '2rem' }}>
        {chartHistory?.candlesticks?.length > 0 ? (
          <TradingViewChart
            candlestickData={chartHistory.candlesticks}
            lineData={chartHistory.lineData}
            volumeData={chartHistory.volumeData}
            symbol={quote?.symbol || symbol}
            interval={chartInterval}
            onIntervalChange={handleIntervalChange}
            height={440}
          />
        ) : (
          <div className="loader-container">
            <div className="spinner"></div>
            <p style={{ color: '#94a3b8' }}>Loading chart candles...</p>
          </div>
        )}
      </div>

      {/* Historical Price Table (Date, Open, High, Low, Close, Gain/Loss, Volume) */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TableIcon size={18} color="#38bdf8" /> Historical Daily OHLC Record (1 Year)
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#94a3b8' }}>
              Rows:
              <select
                value={tablePageSize}
                onChange={(e) => {
                  setTablePageSize(Number(e.target.value));
                  setTablePage(1);
                }}
                style={{
                  background: '#0f172a',
                  color: '#fff',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  padding: '0.3rem 0.6rem',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value={10}>10 rows</option>
                <option value={25}>25 rows</option>
                <option value={50}>50 rows</option>
                <option value={100}>100 rows</option>
              </select>
            </label>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Showing {tableRows.length ? Math.min(tableRows.length, (tablePage - 1) * tablePageSize + 1) : 0} - {Math.min(tableRows.length, tablePage * tablePageSize)} of {tableRows.length} trading sessions
            </span>
          </div>
        </div>

        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Open (₹)</th>
                <th style={{ textAlign: 'right' }}>High (₹)</th>
                <th style={{ textAlign: 'right' }}>Low (₹)</th>
                <th style={{ textAlign: 'right' }}>Close (₹)</th>
                <th style={{ textAlign: 'right' }}>Daily Gain/Loss</th>
                <th style={{ textAlign: 'right' }}>Volume</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRows.map((row, idx) => {
                const dayUp = row.change >= 0;
                return (
                  <tr key={row.date || idx}>
                    <td style={{ fontFamily: 'JetBrains Mono', color: '#cbd5e1' }}>
                      {row.date}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono' }}>
                      {row.open?.toLocaleString('en-IN')}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#10b981' }}>
                      {row.high?.toLocaleString('en-IN')}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#f43f5e' }}>
                      {row.low?.toLocaleString('en-IN')}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700', color: '#fff' }}>
                      {row.close?.toLocaleString('en-IN')}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span className={`pill-badge ${dayUp ? 'up' : 'down'}`}>
                        {dayUp ? `+₹${row.change}` : `₹${row.change}`} ({dayUp ? `+${row.changePercent}%` : `${row.changePercent}%`})
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#94a3b8' }}>
                      {Number(row.volume || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem', marginTop: '1.25rem' }}>
            <button
              onClick={() => setTablePage(p => Math.max(1, p - 1))}
              disabled={tablePage === 1}
              className="btn-secondary"
              style={{ opacity: tablePage === 1 ? 0.4 : 1 }}
            >
              Previous
            </button>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8', padding: '0 0.5rem' }}>
              Page {tablePage} of {totalPages}
            </span>
            <button
              onClick={() => setTablePage(p => Math.min(totalPages, p + 1))}
              disabled={tablePage === totalPages}
              className="btn-secondary"
              style={{ opacity: tablePage === totalPages ? 0.4 : 1 }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <BuyStockModal
        isOpen={buyOpen}
        onClose={() => setBuyOpen(false)}
        stock={{
          symbol: stockSymbol,
          cleanSymbol: stockSymbol.replace(/\.(NS|BO)$/i, ''),
          name: quote?.name || stockSymbol,
          currentPrice: quote?.currentPrice || 0
        }}
        mode="BUY"
      />
    </div>
  );
}
