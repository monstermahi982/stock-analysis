import React, { useState, useEffect } from 'react';
import { MutualFundAPI } from '../services/api';
import NavChart from '../components/charts/NavChart';
import { 
  ArrowLeft, 
  TrendingUp, 
  TrendingDown, 
  PieChart, 
  Layers, 
  ExternalLink, 
  ChevronRight, 
  ShieldCheck, 
  Coins,
  Building2,
  RefreshCw
} from 'lucide-react';

export default function MFDetailPage({ schemeCode, onBack, onSelectStock }) {
  const [detail, setDetail] = useState(null);
  const [holdings, setHoldings] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    try {
      setLoading(true);
      const [detailRes, holdingsRes] = await Promise.all([
        MutualFundAPI.getDetail(schemeCode),
        MutualFundAPI.getHoldings(schemeCode)
      ]);
      setDetail(detailRes);
      setHoldings(holdingsRes);
    } catch (err) {
      console.error('Error loading MF detail:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [schemeCode]);

  if (loading && !detail) {
    return (
      <div className="loader-container" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
        <p style={{ color: '#94a3b8' }}>Loading mutual fund analytics & portfolio holdings for scheme {schemeCode}...</p>
      </div>
    );
  }

  const isNavUp = detail?.navChange >= 0;

  return (
    <div>
      {/* Back Button & Actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <button onClick={onBack} className="btn-secondary">
          <ArrowLeft size={16} /> Back to Mutual Funds
        </button>

        <button onClick={loadData} className="btn-secondary" title="Refresh data">
          <RefreshCw size={14} /> Refresh Holdings Quotes
        </button>
      </div>

      {/* Fund Metadata Hero Card */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '240px',
          height: '100%',
          background: 'radial-gradient(circle at right, rgba(168, 85, 247, 0.15) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ maxWidth: '750px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', color: '#c084fc', background: 'rgba(168, 85, 247, 0.15)', padding: '0.2rem 0.6rem', borderRadius: '4px', border: '1px solid rgba(168, 85, 247, 0.3)', fontWeight: '600' }}>
                {detail?.category}
              </span>
              <span style={{ fontSize: '0.75rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', padding: '0.2rem 0.6rem', borderRadius: '4px' }}>
                Code: {detail?.schemeCode}
              </span>
              {detail?.isin && (
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  ISIN: {detail.isin}
                </span>
              )}
            </div>

            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: '700', color: '#fff', lineHeight: 1.25, marginBottom: '0.4rem' }}>
              {detail?.schemeName}
            </h1>
            <div style={{ color: '#94a3b8', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Building2 size={15} /> {detail?.fundHouse}
            </div>
          </div>

          {/* Current NAV Box */}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
              Latest Net Asset Value (NAV)
            </div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: '2.4rem', fontWeight: '800', color: '#fff', lineHeight: 1 }}>
              ₹{detail?.currentNav?.toFixed(4)}
            </div>
            <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', alignItems: 'center' }}>
              <span className={`pill-badge ${isNavUp ? 'up' : 'down'}`} style={{ fontSize: '0.85rem', padding: '0.25rem 0.65rem' }}>
                {isNavUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {isNavUp ? `+₹${detail?.navChange}` : `₹${detail?.navChange}`} ({isNavUp ? `+${detail?.navChangePercent}%` : `${detail?.navChangePercent}%`})
              </span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem' }}>
              As of {detail?.latestDate}
            </div>
          </div>
        </div>

        {/* Fund Allocation bar */}
        <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.5rem' }}>
            <span>Portfolio Asset Allocation:</span>
            <span>
              <strong style={{ color: '#38bdf8' }}>Equity {holdings?.equityAllocationPct}%</strong> • <strong style={{ color: '#10b981' }}>Cash & Equivalents {holdings?.cashAllocationPct}%</strong>
            </span>
          </div>
          <div style={{ height: '8px', width: '100%', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
            <div style={{ width: `${holdings?.equityAllocationPct || 95}%`, background: 'linear-gradient(90deg, #0284c7, #38bdf8)' }} />
            <div style={{ width: `${holdings?.cashAllocationPct || 5}%`, background: '#10b981' }} />
          </div>
        </div>
      </div>

      {/* Historical NAV Line Chart */}
      <div className="glass-card" style={{ padding: '0.5rem', marginBottom: '2rem' }}>
        {detail?.lineData?.length > 0 ? (
          <NavChart
            navData={detail.lineData}
            schemeName={detail.schemeName}
            height={360}
          />
        ) : (
          <div className="loader-container">
            <div className="spinner"></div>
            <p style={{ color: '#94a3b8' }}>Loading historical NAV records...</p>
          </div>
        )}
      </div>

      {/* Stock Holdings Section (CRITICAL USER SPEC) */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PieChart size={20} color="#a855f7" /> Underlying Stock Portfolio Holdings
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              Real-time prices and session high/low for each stock contained in this fund. Click any stock to view its full 1-year candlestick history.
            </p>
          </div>
          <span style={{ fontSize: '0.8rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', padding: '0.3rem 0.75rem', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
            {holdings?.holdings?.length || 0} Key Equity Positions
          </span>
        </div>

        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Stock / Company</th>
                <th>Sector</th>
                <th style={{ width: '150px' }}>Portfolio Weight</th>
                <th style={{ textAlign: 'right' }}>Current Price (LTP)</th>
                <th style={{ textAlign: 'right' }}>Today's Gain / Loss</th>
                <th style={{ textAlign: 'right' }}>Today's High</th>
                <th style={{ textAlign: 'right' }}>Today's Low</th>
                <th style={{ textAlign: 'right' }}>Prev Close</th>
                <th style={{ textAlign: 'center' }}>Explore Stock</th>
              </tr>
            </thead>
            <tbody>
              {holdings?.holdings?.map((stock) => {
                const stockUp = stock.change >= 0;
                return (
                  <tr
                    key={stock.ticker}
                    onClick={() => onSelectStock(stock.ticker)}
                    title={`Click to analyze ${stock.name} 1-year candlestick chart`}
                  >
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '700', color: '#fff', fontSize: '0.95rem' }}>
                          {stock.cleanSymbol}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                          {stock.name}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        {stock.sector}
                      </span>
                    </td>

                    {/* Weight % with mini bar */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ flex: 1, height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, stock.weightPct * 3.5)}%`, height: '100%', background: '#a855f7' }} />
                        </div>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: '0.85rem', fontWeight: '600', color: '#c084fc', width: '45px', textAlign: 'right' }}>
                          {stock.weightPct}%
                        </span>
                      </div>
                    </td>

                    {/* Live Current Price */}
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700', color: '#fff', fontSize: '0.95rem' }}>
                      ₹{stock.currentPrice?.toLocaleString('en-IN') || '0.00'}
                    </td>

                    {/* Live Gain/Loss */}
                    <td style={{ textAlign: 'right' }}>
                      <span className={`pill-badge ${stockUp ? 'up' : 'down'}`}>
                        {stockUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        {stockUp ? `+${stock.changePercent}%` : `${stock.changePercent}%`}
                      </span>
                    </td>

                    {/* Today High */}
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#10b981', fontSize: '0.85rem' }}>
                      ₹{stock.dayHigh?.toLocaleString('en-IN') || '-'}
                    </td>

                    {/* Today Low */}
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#f43f5e', fontSize: '0.85rem' }}>
                      ₹{stock.dayLow?.toLocaleString('en-IN') || '-'}
                    </td>

                    {/* Previous Close */}
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', color: '#94a3b8', fontSize: '0.85rem' }}>
                      ₹{stock.previousClose?.toLocaleString('en-IN') || '-'}
                    </td>

                    {/* Drill-down button */}
                    <td style={{ textAlign: 'center' }}>
                      <button
                        className="btn-secondary"
                        style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', gap: '0.25rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectStock(stock.ticker);
                        }}
                      >
                        Chart <ChevronRight size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
