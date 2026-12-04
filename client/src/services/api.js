import axios from 'axios';

const API_BASE = '/api';

export const StockAPI = {
  getPopularStocks: async () => {
    const res = await axios.get(`${API_BASE}/stocks`);
    return res.data.data || [];
  },

  getDirectory: async ({ page = 1, limit = 25, search = '', sector = 'All' } = {}) => {
    const res = await axios.get(`${API_BASE}/stocks/directory`, {
      params: { page, limit, search, sector }
    });
    return res.data;
  },

  searchStocks: async (q) => {
    const res = await axios.get(`${API_BASE}/stocks/search`, { params: { q } });
    return res.data.data || [];
  },

  getQuote: async (symbol) => {
    const res = await axios.get(`${API_BASE}/stocks/${encodeURIComponent(symbol)}/quote`);
    return res.data.data;
  },

  getHistory: async (symbol, range = '1y', interval = '1d') => {
    const res = await axios.get(`${API_BASE}/stocks/${encodeURIComponent(symbol)}/history`, {
      params: { range, interval }
    });
    return res.data.data;
  }
};

export const MutualFundAPI = {
  getSchemes: async ({ page = 1, limit = 20, category = '', family = '', search = '' } = {}) => {
    const res = await axios.get(`${API_BASE}/mf`, {
      params: { page, limit, category, family, search }
    });
    return res.data;
  },

  getCategories: async () => {
    const res = await axios.get(`${API_BASE}/mf/categories`);
    return res.data.data;
  },

  getDetail: async (schemeCode) => {
    const res = await axios.get(`${API_BASE}/mf/${schemeCode}`);
    return res.data.data;
  },

  getHoldings: async (schemeCode) => {
    const res = await axios.get(`${API_BASE}/mf/${schemeCode}/holdings`);
    return res.data.data;
  }
};
