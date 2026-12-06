import React, { useState, useEffect } from 'react';
import { MutualFundAPI } from '../services/api';
import { PersonalStore, usePersonalStore } from '../services/storage';
import { Search, Filter, PieChart, ChevronRight, Layers, Building, TrendingUp, TrendingDown, Award, Star } from 'lucide-react';

const CATEGORY_TABS = [
  { label: 'All Funds', value: 'All' },
  { label: 'Large Cap', value: 'Large Cap' },
  { label: 'Mid Cap', value: 'Mid Cap' },
  { label: 'Small Cap', value: 'Small Cap' },
  { label: 'Flexi Cap', value: 'Flexi Cap' },
  { label: 'ELSS Tax Saver', value: 'ELSS' },
  { label: 'Sectoral / Thematic', value: 'Sectoral' },
  { label: 'Index Funds', value: 'Index' },
  { label: 'Hybrid Funds', value: 'Hybrid' },
  { label: 'Debt & Liquid', value: 'Debt' }
];

export default function MFListPage({ onSelectMF }) {
  const personal = usePersonalStore();
  const [schemes, setSchemes] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [category, setCategory] = useState('Large Cap');
  const [family, setFamily] = useState('All');
  const [search, setSearch] = useState('');
  const [familiesList, setFamiliesList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Top performers leaderboard state
  const [perfPeriod, setPerfPeriod] = useState('today'); // 'today' | 'yesterday' | '5d' | '10d'
  const [perfLimit, setPerfLimit] = useState(5); // 5 | 10 | 20
  const [topPerformers, setTopPerformers] = useState([]);
  const [perfLoading, setPerfLoading] = useState(true);

  // Load categories & families metadata
  useEffect(() => {
    async function loadMeta() {
      try {
        const meta = await MutualFundAPI.getCategories();
        setFamiliesList(meta?.families || []);
      } catch (err) {
        console.error('Error loading MF metadata:', err);
      }
    }
    loadMeta();
  }, []);

  // Fetch schemes on page/filter change
  useEffect(() => {
    async function fetchSchemes() {
      try {
        setLoading(true);
        const res = await MutualFundAPI.getSchemes({
          page,
          limit,
          category: category === 'All' ? '' : category,
          family: family === 'All' ? '' : family,
          search
        });
        setSchemes(res?.items || []);
        setTotal(res?.total || 0);
        setTotalPages(res?.totalPages || 1);
      } catch (err) {
        console.error('Error fetching mutual funds:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchSchemes();
  }, [page, category, family, search]);

  // Fetch top performers for active category & period
  useEffect(() => {
    async function fetchTopPerformers() {
      try {
        setPerfLoading(true);
        const res = await MutualFundAPI.getTopPerformers({
          category: category === 'All' ? 'All' : category,
          period: perfPeriod,
          limit: perfLimit
        });
        setTopPerformers(res?.items || []);
      } catch (err) {
        console.error('Error fetching top performers:', err);
      } finally {
        setPerfLoading(false);
      }
    }
    fetchTopPerformers();
  }, [category, perfPeriod, perfLimit]);

  const formatPerfBadge = (metric) => {
    if (!metric) return <span style={{ color: '#64748b' }}>-</span>;
    const isUp = metric.changePercent >= 0;
    return (
      <span className={`pill-badge ${isUp ? 'up' : 'down'}`} style={{ fontSize: '0.75rem' }}>
        {isUp ? `+${metric.changePercent}%` : `${metric.changePercent}%`}
        <span style={{ opacity: 0.75, marginLeft: '0.25rem' }}>
          ({isUp ? `+₹${metric.change?.toFixed(2)}` : `₹${metric.change?.toFixed(2)}`})
        </span>
      </span>
    );
  };

  return (
    <div>
      {/* Title & Search row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: '700', marginBottom: '0.25rem' }}>
            Indian Mutual Funds Directory
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
            Explore 8,000+ AMFI-registered mutual fund schemes with real-time NAV and portfolio stock attribution.
          </p>
        </div>

        {/* Search */}
        <div style={{ width: '340px', position: 'relative' }}>
          <Search size={16} className="search-icon-pos" />
          <input
            type="text"
            className="search-input"
            style={{ padding: '0.6rem 0.75rem 0.6rem 2.4rem', fontSize: '0.85rem' }}
            placeholder="Search scheme name or code..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1); // reset to page 1 on search
            }}
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="tabs-row">
        {CATEGORY_TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => {
              setCategory(tab.value);
              setPage(1);
            }}
            className={`tab-btn ${category === tab.value ? 'active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Top Performing Mutual Funds Leaderboard */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff' }}>
              <Award size={18} color="#f59e0b" /> Top Performing {category === 'All' ? 'All' : category} Funds
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.15rem' }}>
              Ranked by NAV return for Today, Yesterday, Last 5 Days, and Last 10 Days
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              { label: 'Today', value: 'today' },
              { label: 'Yesterday', value: 'yesterday' },
              { label: 'Last 5 Days', value: '5d' },
              { label: 'Last 10 Days', value: '10d' }
            ].map(p => (
              <button
                key={p.value}
                onClick={() => setPerfPeriod(p.value)}
                className={`btn-secondary ${perfPeriod === p.value ? 'active' : ''}`}
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
              >
                {p.label}
              </button>
            ))}

            <select
              value={perfLimit}
              onChange={(e) => setPerfLimit(Number(e.target.value))}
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

        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Scheme Name</th>
                <th style={{ textAlign: 'right' }}>Latest NAV</th>
                <th style={{ textAlign: 'right', color: perfPeriod === 'today' ? '#38bdf8' : undefined }}>Today</th>
                <th style={{ textAlign: 'right', color: perfPeriod === 'yesterday' ? '#38bdf8' : undefined }}>Yesterday</th>
                <th style={{ textAlign: 'right', color: perfPeriod === '5d' ? '#38bdf8' : undefined }}>Last 5 Days</th>
                <th style={{ textAlign: 'right', color: perfPeriod === '10d' ? '#38bdf8' : undefined }}>Last 10 Days</th>
              </tr>
            </thead>
            <tbody>
              {perfLoading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '1.5rem', color: '#94a3b8', fontSize: '0.85rem' }}>
                    Calculating {category} mutual fund returns...
                  </td>
                </tr>
              ) : topPerformers.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '1.5rem', color: '#94a3b8', fontSize: '0.85rem' }}>
                    No performance data available for this category.
                  </td>
                </tr>
              ) : (
                topPerformers.map((item, idx) => (
                  <tr key={item.schemeCode} onClick={() => onSelectMF(item.schemeCode)}>
                    <td style={{ fontFamily: 'JetBrains Mono', color: '#f59e0b', fontWeight: '700' }}>
                      {idx + 1}
                    </td>
                    <td>
                      <div style={{ fontWeight: '600', color: '#fff', fontSize: '0.85rem' }}>{item.schemeName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{item.family} • {item.latestDate}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700', color: '#fff' }}>
                      ₹{item.latestNav?.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right' }}>{formatPerfBadge(item.today)}</td>
                    <td style={{ textAlign: 'right' }}>{formatPerfBadge(item.yesterday)}</td>
                    <td style={{ textAlign: 'right' }}>{formatPerfBadge(item.fiveDays)}</td>
                    <td style={{ textAlign: 'right' }}>{formatPerfBadge(item.tenDays)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filter by AMC Family dropdown */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <span style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <Building size={14} /> Fund House (AMC):
        </span>
        <select
          value={family}
          onChange={(e) => {
            setFamily(e.target.value);
            setPage(1);
          }}
          style={{
            background: '#0f172a',
            color: '#fff',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '0.4rem 0.8rem',
            borderRadius: '8px',
            fontSize: '0.85rem',
            outline: 'none',
            maxWidth: '300px'
          }}
        >
          <option value="All">All Fund Houses ({familiesList.length} AMCs)</option>
          {familiesList.map(f => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <span style={{ fontSize: '0.8rem', color: '#64748b', marginLeft: 'auto' }}>
          Found {total.toLocaleString('en-IN')} schemes
        </span>
      </div>

      {/* Schemes Table */}
      <div className="glass-card" style={{ padding: '0.5rem', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Scheme Name & Code</th>
                <th>Category</th>
                <th>Fund House</th>
                <th>Plan & Option</th>
                <th style={{ textAlign: 'right' }}>Latest NAV (₹)</th>
                <th style={{ textAlign: 'right' }}>Valuation Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">
                    <div className="loader-container">
                      <div className="spinner"></div>
                      <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Loading mutual fund schemes from Live AMFI Feed...</p>
                    </div>
                  </td>
                </tr>
              ) : schemes.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    No schemes found matching the selected filters.
                  </td>
                </tr>
              ) : (
                schemes.map(scheme => {
                  const isFav = personal.favMFs.some(m => Number(m.schemeCode) === Number(scheme.schemeCode));
                  return (
                  <tr key={scheme.schemeCode} onClick={() => onSelectMF(scheme.schemeCode)}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '600', color: '#fff', fontSize: '0.9rem', lineHeight: 1.3 }}>
                          {scheme.schemeName}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                          Code: {scheme.schemeCode} {scheme.isin ? `• ${scheme.isin}` : ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span style={{
                        fontSize: '0.75rem',
                        color: '#c084fc',
                        background: 'rgba(168, 85, 247, 0.1)',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        border: '1px solid rgba(168, 85, 247, 0.2)'
                      }}>
                        {scheme.category}
                      </span>
                    </td>
                    <td style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>
                      {scheme.family}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      {scheme.plan} • {scheme.option}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'JetBrains Mono', fontWeight: '700', color: '#fff', fontSize: '1rem' }}>
                      ₹{scheme.nav?.toFixed(4)}
                    </td>
                    <td style={{ textAlign: 'right', fontSize: '0.8rem', color: '#94a3b8' }}>
                      {scheme.date}
                    </td>
                    <td style={{ textAlign: 'center', width: '48px' }} onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => PersonalStore.toggleFavMF(scheme)}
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
              Page {page} of {totalPages} ({total} total schemes)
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
