import { useState, useEffect } from 'react';

const STORAGE_KEY = 'stockpulse_personal_v1';
const UPDATE_EVENT = 'stockpulse_storage_updated';

const DEFAULT_STATE = {
  favStocks: [],
  favMFs: [],
  holdings: [],
  trades: []
};

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return {
      favStocks: Array.isArray(parsed.favStocks) ? parsed.favStocks : [],
      favMFs: Array.isArray(parsed.favMFs) ? parsed.favMFs : [],
      holdings: Array.isArray(parsed.holdings) ? parsed.holdings : [],
      trades: Array.isArray(parsed.trades) ? parsed.trades : []
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeStore(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

export const PersonalStore = {
  getAll: () => readStore(),

  isFavStock: (symbol) => {
    const state = readStore();
    return state.favStocks.some(s => s.symbol === symbol);
  },

  toggleFavStock: ({ symbol, name = '', sector = 'NSE Equities' }) => {
    const state = readStore();
    const exists = state.favStocks.some(s => s.symbol === symbol);
    const favStocks = exists
      ? state.favStocks.filter(s => s.symbol !== symbol)
      : [
          {
            symbol,
            cleanSymbol: symbol.replace(/\.(NS|BO)$/i, ''),
            name: name || symbol.replace(/\.(NS|BO)$/i, ''),
            sector,
            addedAt: new Date().toISOString()
          },
          ...state.favStocks
        ];
    writeStore({ ...state, favStocks });
    return !exists;
  },

  isFavMF: (schemeCode) => {
    const code = Number(schemeCode);
    const state = readStore();
    return state.favMFs.some(m => Number(m.schemeCode) === code);
  },

  toggleFavMF: ({ schemeCode, schemeName = '', category = '', family = '' }) => {
    const code = Number(schemeCode);
    const state = readStore();
    const exists = state.favMFs.some(m => Number(m.schemeCode) === code);
    const favMFs = exists
      ? state.favMFs.filter(m => Number(m.schemeCode) !== code)
      : [
          {
            schemeCode: code,
            schemeName: schemeName || `Scheme ${code}`,
            category,
            family,
            addedAt: new Date().toISOString()
          },
          ...state.favMFs
        ];
    writeStore({ ...state, favMFs });
    return !exists;
  },

  buyStock: ({ symbol, name = '', qty, price }) => {
    const quantity = Number(qty);
    const buyPrice = Number(price);
    if (!symbol || quantity <= 0 || buyPrice <= 0) return null;

    const state = readStore();
    const cleanSymbol = symbol.replace(/\.(NS|BO)$/i, '');
    const existingIdx = state.holdings.findIndex(h => h.symbol === symbol);
    const holdings = [...state.holdings];

    if (existingIdx >= 0) {
      const prev = holdings[existingIdx];
      const newQty = +(prev.qty + quantity).toFixed(4);
      const newInvested = +(prev.totalInvested + quantity * buyPrice).toFixed(2);
      holdings[existingIdx] = {
        ...prev,
        name: name || prev.name,
        qty: newQty,
        totalInvested: newInvested,
        avgBuyPrice: +(newInvested / newQty).toFixed(2),
        lastUpdated: new Date().toISOString()
      };
    } else {
      const totalInvested = +(quantity * buyPrice).toFixed(2);
      holdings.unshift({
        symbol,
        cleanSymbol,
        name: name || cleanSymbol,
        qty: quantity,
        avgBuyPrice: +buyPrice.toFixed(2),
        totalInvested,
        lastUpdated: new Date().toISOString()
      });
    }

    const trade = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'BUY',
      symbol,
      cleanSymbol,
      name: name || cleanSymbol,
      qty: quantity,
      price: +buyPrice.toFixed(2),
      totalValue: +(quantity * buyPrice).toFixed(2),
      realizedPnl: null,
      timestamp: new Date().toISOString()
    };

    const next = {
      ...state,
      holdings,
      trades: [trade, ...state.trades].slice(0, 100)
    };
    writeStore(next);
    return next;
  },

  sellStock: ({ symbol, qty, price }) => {
    const quantity = Number(qty);
    const sellPrice = Number(price);
    if (!symbol || quantity <= 0 || sellPrice <= 0) return null;

    const state = readStore();
    const idx = state.holdings.findIndex(h => h.symbol === symbol);
    if (idx < 0) return null;

    const prev = state.holdings[idx];
    const sellQty = Math.min(prev.qty, quantity);
    const realizedPnl = +((sellPrice - prev.avgBuyPrice) * sellQty).toFixed(2);
    const holdings = [...state.holdings];

    if (sellQty >= prev.qty) {
      holdings.splice(idx, 1);
    } else {
      const remainingQty = +(prev.qty - sellQty).toFixed(4);
      holdings[idx] = {
        ...prev,
        qty: remainingQty,
        totalInvested: +(remainingQty * prev.avgBuyPrice).toFixed(2),
        lastUpdated: new Date().toISOString()
      };
    }

    const trade = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'SELL',
      symbol,
      cleanSymbol: prev.cleanSymbol,
      name: prev.name,
      qty: sellQty,
      price: +sellPrice.toFixed(2),
      totalValue: +(sellQty * sellPrice).toFixed(2),
      realizedPnl,
      timestamp: new Date().toISOString()
    };

    const next = {
      ...state,
      holdings,
      trades: [trade, ...state.trades].slice(0, 100)
    };
    writeStore(next);
    return next;
  },

  removeHolding: (symbol) => {
    const state = readStore();
    const holdings = state.holdings.filter(h => h.symbol !== symbol);
    writeStore({ ...state, holdings });
  }
};

export function usePersonalStore() {
  const [data, setData] = useState(() => readStore());

  useEffect(() => {
    const sync = () => setData(readStore());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return data;
}

