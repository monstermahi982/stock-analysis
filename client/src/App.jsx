import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';
import StockListPage from './pages/StockListPage';
import StockDetailPage from './pages/StockDetailPage';
import MFListPage from './pages/MFListPage';
import MFDetailPage from './pages/MFDetailPage';
import PersonalPage from './pages/PersonalPage';
import { usePersonalStore } from './services/storage';
import { 
  TrendingUp, 
  BarChart2, 
  PieChart, 
  LayoutDashboard, 
  Radio, 
  Briefcase
} from 'lucide-react';

export default function App() {
  const personal = usePersonalStore();
  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard' | 'stocks' | 'stockDetail' | 'mf' | 'mfDetail' | 'personal'
  const [selectedStock, setSelectedStock] = useState('RELIANCE.NS');
  const [selectedMF, setSelectedMF] = useState(120503); // default Axis ELSS Tax Saver

  const handleSelectStock = (symbol) => {
    setSelectedStock(symbol);
    setCurrentView('stockDetail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMF = (schemeCode) => {
    setSelectedMF(schemeCode);
    setCurrentView('mfDetail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-layout">
      {/* Top Navigation Bar */}
      <header className="navbar">
        <div className="brand" onClick={() => setCurrentView('dashboard')}>
          <div className="brand-icon">
            <TrendingUp size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span className="brand-title">StockPulse</span>
              <span className="brand-badge">India PRO</span>
            </div>
          </div>
        </div>

        <nav className="nav-links">
          <button
            onClick={() => setCurrentView('dashboard')}
            className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`}
          >
            <LayoutDashboard size={16} /> Dashboard
          </button>

          <button
            onClick={() => setCurrentView('stocks')}
            className={`nav-btn ${currentView === 'stocks' || currentView === 'stockDetail' ? 'active' : ''}`}
          >
            <BarChart2 size={16} /> Equities & Stocks
          </button>

          <button
            onClick={() => setCurrentView('mf')}
            className={`nav-btn ${currentView === 'mf' || currentView === 'mfDetail' ? 'active' : ''}`}
          >
            <PieChart size={16} /> Mutual Funds
          </button>

          <button
            onClick={() => setCurrentView('personal')}
            className={`nav-btn ${currentView === 'personal' ? 'active' : ''}`}
          >
            <Briefcase size={16} /> Personal
            {(personal.holdings.length + personal.favStocks.length + personal.favMFs.length) > 0 && (
              <span style={{
                marginLeft: '0.3rem',
                background: 'rgba(56, 189, 248, 0.2)',
                color: '#38bdf8',
                padding: '0.05rem 0.4rem',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontFamily: 'JetBrains Mono'
              }}>
                {personal.holdings.length + personal.favStocks.length + personal.favMFs.length}
              </span>
            )}
          </button>
        </nav>

        {/* Live Market Pulse indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.1)', padding: '0.35rem 0.75rem', borderRadius: '999px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
          <Radio size={12} className="spin-slow" />
          <span style={{ fontWeight: '600' }}>NSE & BSE LIVE</span>
        </div>
      </header>

      {/* Main Dynamic View Content */}
      <main className="main-content">
        {currentView === 'dashboard' && (
          <Dashboard
            onSelectStock={handleSelectStock}
            onSelectMF={handleSelectMF}
            onNavigate={(view) => setCurrentView(view)}
          />
        )}

        {currentView === 'stocks' && (
          <StockListPage
            onSelectStock={handleSelectStock}
          />
        )}

        {currentView === 'stockDetail' && (
          <StockDetailPage
            symbol={selectedStock}
            onBack={() => setCurrentView('stocks')}
          />
        )}

        {currentView === 'mf' && (
          <MFListPage
            onSelectMF={handleSelectMF}
          />
        )}

        {currentView === 'mfDetail' && (
          <MFDetailPage
            schemeCode={selectedMF}
            onBack={() => setCurrentView('mf')}
            onSelectStock={handleSelectStock}
          />
        )}

        {currentView === 'personal' && (
          <PersonalPage
            onSelectStock={handleSelectStock}
            onSelectMF={handleSelectMF}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        padding: '1.5rem 2rem',
        background: '#07090e',
        color: '#64748b',
        fontSize: '0.8rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: '#94a3b8', fontWeight: '600' }}>StockPulse India</span> • Real-Time Stock & Mutual Fund Analyzer
        </div>
        <div>
          Data Feeds: <span style={{ color: '#38bdf8' }}>NSE/BSE Markets</span> & <span style={{ color: '#a855f7' }}>AMFI Mutual Fund Portfolios</span>
        </div>
      </footer>
    </div>
  );
}
