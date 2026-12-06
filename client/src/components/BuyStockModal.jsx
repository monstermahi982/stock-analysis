import React, { useState, useEffect } from 'react';
import { PersonalStore } from '../services/storage';
import { X, ShoppingBag, TrendingUp, TrendingDown } from 'lucide-react';

export default function BuyStockModal({
  isOpen,
  onClose,
  stock,
  mode = 'BUY', // 'BUY' | 'SELL'
  maxSellQty = 0,
  avgBuyPrice = 0,
  onSuccess
}) {
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('');

  useEffect(() => {
    if (isOpen && stock) {
      setQty(mode === 'SELL' && maxSellQty > 0 ? String(maxSellQty) : '1');
      setPrice(stock.currentPrice ? String(stock.currentPrice) : '');
    }
  }, [isOpen, stock, mode, maxSellQty]);

  if (!isOpen || !stock) return null;

  const numQty = Number(qty) || 0;
  const numPrice = Number(price) || 0;
  const orderValue = +(numQty * numPrice).toFixed(2);
  const estPnl = mode === 'SELL' && avgBuyPrice > 0
    ? +((numPrice - avgBuyPrice) * numQty).toFixed(2)
    : null;

  const isValid = numQty > 0 && numPrice > 0 && (mode === 'BUY' || numQty <= maxSellQty);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValid) return;

    if (mode === 'BUY') {
      PersonalStore.buyStock({
        symbol: stock.symbol,
        name: stock.name,
        qty: numQty,
        price: numPrice
      });
    } else {
      PersonalStore.sellStock({
        symbol: stock.symbol,
        qty: numQty,
        price: numPrice
      });
    }
    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(2, 6, 23, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-card"
        style={{
          width: '100%',
          maxWidth: '430px',
          background: '#0f172a',
          border: `1px solid ${mode === 'BUY' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)'}`,
          padding: '1.5rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {mode === 'BUY' ? <ShoppingBag size={18} color="#10b981" /> : <TrendingDown size={18} color="#f43f5e" />}
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#fff' }}>
              {mode === 'BUY' ? 'Buy Stock' : 'Sell Stock'} — {stock.cleanSymbol || stock.symbol.replace(/\.(NS|BO)$/i, '')}
            </h3>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '1rem' }}>
          {stock.name} • Live LTP: <strong style={{ color: '#fff', fontFamily: 'JetBrains Mono' }}>₹{Number(stock.currentPrice || 0).toLocaleString('en-IN')}</strong>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '0.35rem' }}>
              Quantity {mode === 'SELL' ? `(Max: ${maxSellQty})` : ''}
            </label>
            <input
              type="number"
              min="1"
              max={mode === 'SELL' ? maxSellQty : undefined}
              step="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              required
              style={{
                width: '100%',
                background: '#070b14',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#fff',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                fontFamily: 'JetBrains Mono',
                fontSize: '0.95rem'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '0.35rem' }}>
              {mode === 'BUY' ? 'Buy Price per Share (₹)' : 'Sell Price per Share (₹)'}
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              style={{
                width: '100%',
                background: '#070b14',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#fff',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                fontFamily: 'JetBrains Mono',
                fontSize: '0.95rem'
              }}
            />
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '8px',
            padding: '0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
            fontSize: '0.82rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94a3b8' }}>Total Order Value:</span>
              <strong style={{ color: '#fff', fontFamily: 'JetBrains Mono' }}>₹{orderValue.toLocaleString('en-IN')}</strong>
            </div>
            {estPnl !== null && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Estimated Realized P&amp;L:</span>
                <strong style={{ color: estPnl >= 0 ? '#10b981' : '#f43f5e', fontFamily: 'JetBrains Mono' }}>
                  {estPnl >= 0 ? `+₹${estPnl.toLocaleString('en-IN')}` : `-₹${Math.abs(estPnl).toLocaleString('en-IN')}`}
                </strong>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid}
              style={{
                padding: '0.55rem 1.15rem',
                borderRadius: '8px',
                border: 'none',
                fontWeight: '700',
                fontSize: '0.85rem',
                cursor: isValid ? 'pointer' : 'not-allowed',
                opacity: isValid ? 1 : 0.5,
                background: mode === 'BUY' ? '#10b981' : '#f43f5e',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              {mode === 'BUY' ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
              {mode === 'BUY' ? 'Confirm Buy' : 'Confirm Sell'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

