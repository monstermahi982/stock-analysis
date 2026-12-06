import axios from 'axios';
import { CacheService } from './cache.service.js';
import { POPULAR_NSE_STOCKS, INDEX_CONSTITUENTS } from '../config/constants.js';

const YAHOO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  'Accept': '*/*'
};

const NSE_EQUITY_CSV_URL = 'https://archives.nseindia.com/content/equities/EQUITY_L.csv';
const INTRADAY_INTERVALS = new Set(['1m', '2m', '5m', '15m', '30m', '60m', '1h', '90m']);
const IST_OFFSET_SECONDS = 5.5 * 3600; // +05:30 so lightweight-charts renders IST time

const POPULAR_META_MAP = new Map(
  POPULAR_NSE_STOCKS.map(s => [s.symbol, s])
);

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeSymbol(symbol) {
  if (!symbol) return 'RELIANCE.NS';
  const clean = symbol.trim().toUpperCase();
  if (clean.endsWith('.NS') || clean.endsWith('.BO')) {
    return clean;
  }
  return `${clean}.NS`;
}

function formatDateToYMD(timestamp) {
  const date = new Date((timestamp + IST_OFFSET_SECONDS) * 1000);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateTimeIST(timestamp) {
  const date = new Date((timestamp + IST_OFFSET_SECONDS) * 1000);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export const StockService = {
  /**
   * Dynamically fetch all NSE-listed Indian equities from official NSE EQUITY_L.csv
   */
  async fetchAllIndianStocks() {
    const cacheKey = 'nse_all_indian_stocks';
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    try {
      console.log('Fetching all NSE listed Indian stocks from NSE archive...');
      const res = await axios.get(NSE_EQUITY_CSV_URL, {
        headers: YAHOO_HEADERS,
        timeout: 12000,
        responseType: 'text'
      });

      const lines = String(res.data || '').split(/\r?\n/);
      const stocks = [];
      const seen = new Set();

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = parseCsvLine(line);
        const rawSym = cols[0]?.toUpperCase();
        const name = cols[1];
        const series = cols[2]?.toUpperCase() || 'EQ';
        const isin = cols[6] || '';

        if (!rawSym || !name) continue;
        // Include EQ and BE series Indian equities
        if (series !== 'EQ' && series !== 'BE') continue;

        const symbol = `${rawSym}.NS`;
        if (seen.has(symbol)) continue;
        seen.add(symbol);

        const meta = POPULAR_META_MAP.get(symbol);
        stocks.push({
          symbol,
          cleanSymbol: rawSym,
          name: meta?.name || name,
          sector: meta?.sector || 'NSE Equities',
          cap: meta?.cap || 'Equities',
          series,
          isin
        });
      }

      if (stocks.length > 0) {
        // Put popular leaders first when browsing unfiltered, then alphabetical
        stocks.sort((a, b) => {
          const aPop = POPULAR_META_MAP.has(a.symbol) ? 0 : 1;
          const bPop = POPULAR_META_MAP.has(b.symbol) ? 0 : 1;
          if (aPop !== bPop) return aPop - bPop;
          return a.cleanSymbol.localeCompare(b.cleanSymbol);
        });
        CacheService.set(cacheKey, stocks, CacheService.TTL.MF_LIST);
        console.log(`Loaded and cached ${stocks.length} dynamic NSE Indian stocks`);
        return stocks;
      }
      throw new Error('NSE EQUITY_L.csv returned 0 stocks');
    } catch (err) {
      console.warn('Failed to fetch NSE EQUITY_L.csv, falling back to curated list:', err.message);
      return POPULAR_NSE_STOCKS.map(s => ({ ...s, cleanSymbol: s.symbol.replace('.NS', '') }));
    }
  },
  /**
   * Fetch current quote for a stock
   */
  async getQuote(rawSymbol) {
    const symbol = normalizeSymbol(rawSymbol);
    const cacheKey = `stock_quote_${symbol}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://query2.finance.yahoo.com/v8/finance/chart/${symbol}?range=1d&interval=1d`;
      const res = await axios.get(url, { headers: YAHOO_HEADERS, timeout: 7000 });
      const chart = res.data?.chart?.result?.[0];
      if (!chart) {
        throw new Error(`No chart data returned for ${symbol}`);
      }

      const meta = chart.meta;
      const quote = chart.indicators?.quote?.[0] || {};
      const timestamps = chart.timestamp || [];
      const lastIdx = timestamps.length ? timestamps.length - 1 : -1;

      const currentPrice = meta.regularMarketPrice ?? (lastIdx >= 0 ? quote.close?.[lastIdx] : 0);
      const prevClose = meta.chartPreviousClose || meta.previousClose || (lastIdx >= 0 ? quote.open?.[0] : currentPrice);
      const change = +(currentPrice - prevClose).toFixed(2);
      const changePercent = prevClose ? +((change / prevClose) * 100).toFixed(2) : 0;

      // Find company name from popular list or meta
      const matched = POPULAR_NSE_STOCKS.find(s => s.symbol === symbol);
      const name = matched?.name || meta.longName || meta.shortName || symbol.replace('.NS', '');

      const payload = {
        symbol: meta.symbol || symbol,
        name,
        currency: meta.currency || 'INR',
        exchange: meta.exchangeName || 'NSE',
        currentPrice: +Number(currentPrice).toFixed(2),
        previousClose: +Number(prevClose).toFixed(2),
        change,
        changePercent,
        dayOpen: meta.regularMarketOpen ?? (lastIdx >= 0 ? quote.open?.[lastIdx] : currentPrice),
        dayHigh: meta.regularMarketDayHigh ?? (lastIdx >= 0 ? quote.high?.[lastIdx] : currentPrice),
        dayLow: meta.regularMarketDayLow ?? (lastIdx >= 0 ? quote.low?.[lastIdx] : currentPrice),
        volume: meta.regularMarketVolume ?? (lastIdx >= 0 ? quote.volume?.[lastIdx] : 0),
        fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh || null,
        fiftyTwoWeekLow: meta.fiftyTwoWeekLow || null,
        updatedAt: meta.regularMarketTime ? new Date(meta.regularMarketTime * 1000).toISOString() : new Date().toISOString()
      };

      CacheService.set(cacheKey, payload, CacheService.TTL.STOCK_QUOTE);
      return payload;
    } catch (err) {
      console.error(`Error fetching quote for ${symbol}:`, err.message);
      // Fallback response if Yahoo is temporarily unreachable
      const matched = POPULAR_NSE_STOCKS.find(s => s.symbol === symbol);
      return {
        symbol,
        name: matched?.name || symbol.replace('.NS', ''),
        currency: 'INR',
        exchange: 'NSE',
        currentPrice: 0,
        previousClose: 0,
        change: 0,
        changePercent: 0,
        error: 'Unable to fetch latest live quote. Please retry in a moment.'
      };
    }
  },

  /**
   * Fetch historical OHLCV data formatted for TradingView Lightweight Charts
   * Supports intraday (5m, 15m, 1h) and daily/weekly (1d, 1wk)
   */
  async getHistory(rawSymbol, range = '1y', interval = '1d') {
    const symbol = normalizeSymbol(rawSymbol);
    const isIntraday = INTRADAY_INTERVALS.has(interval);
    const cacheKey = `stock_history_${symbol}_${range}_${interval}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://query2.finance.yahoo.com/v8/finance/chart/${symbol}?range=${range}&interval=${interval}`;
      const res = await axios.get(url, { headers: YAHOO_HEADERS, timeout: 9000 });
      const chart = res.data?.chart?.result?.[0];
      if (!chart || !chart.timestamp) {
        throw new Error(`No historical data for ${symbol}`);
      }

      const meta = chart.meta;
      const timestamps = chart.timestamp;
      const quotes = chart.indicators?.quote?.[0] || {};
      const { open, high, low, close, volume } = quotes;

      const candlesticks = [];
      const lineData = [];
      const volumeData = [];
      const tableData = [];
      const seenTimes = new Set();

      for (let i = 0; i < timestamps.length; i++) {
        const o = open?.[i];
        const h = high?.[i];
        const l = low?.[i];
        const c = close?.[i];
        const v = volume?.[i] || 0;

        // Skip null or incomplete candle points
        if (o == null || h == null || l == null || c == null) continue;

        // For intraday, use IST-shifted Unix seconds so Lightweight Charts displays IST time;
        // for daily/weekly, use 'YYYY-MM-DD' string so no 00:00 timer appears.
        const chartTime = isIntraday
          ? Math.floor(timestamps[i] + IST_OFFSET_SECONDS)
          : formatDateToYMD(timestamps[i]);

        if (seenTimes.has(chartTime)) continue;
        seenTimes.add(chartTime);

        const displayDate = isIntraday
          ? formatDateTimeIST(timestamps[i])
          : chartTime;

        const candle = {
          time: chartTime,
          open: +Number(o).toFixed(2),
          high: +Number(h).toFixed(2),
          low: +Number(l).toFixed(2),
          close: +Number(c).toFixed(2)
        };

        candlesticks.push(candle);
        lineData.push({ time: chartTime, value: +Number(c).toFixed(2) });

        const isUp = c >= o;
        volumeData.push({
          time: chartTime,
          value: v,
          color: isUp ? 'rgba(38, 166, 154, 0.5)' : 'rgba(239, 83, 80, 0.5)'
        });

        tableData.push({
          date: displayDate,
          open: candle.open,
          high: candle.high,
          low: candle.low,
          close: candle.close,
          volume: v,
          change: +(c - o).toFixed(2),
          changePercent: o ? +(((c - o) / o) * 100).toFixed(2) : 0
        });
      }

      // Reverse tableData for latest first in table view
      tableData.reverse();

      const payload = {
        symbol: meta.symbol || symbol,
        name: meta.longName || meta.shortName || symbol.replace('.NS', ''),
        currency: meta.currency || 'INR',
        exchange: meta.exchangeName || 'NSE',
        interval,
        range,
        isIntraday,
        candlesticks,
        lineData,
        volumeData,
        tableData,
        count: candlesticks.length
      };

      CacheService.set(cacheKey, payload, isIntraday ? 300 : CacheService.TTL.STOCK_HISTORY);
      return payload;
    } catch (err) {
      console.error(`Error fetching history for ${symbol}:`, err.message);
      throw err;
    }
  },

  /**
   * Search Indian stocks by query across all dynamic NSE equities + Yahoo Finance (.NS / .BO)
   */
  async searchStocks(query) {
    const allStocks = await this.fetchAllIndianStocks();
    if (!query || query.trim().length === 0) {
      return allStocks.slice(0, 25);
    }

    const q = query.trim().toLowerCase();
    const cacheKey = `stock_search_${q}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    // Match against all 2,600+ dynamic NSE stocks
    const nseMatches = allStocks
      .filter(s =>
        s.cleanSymbol.toLowerCase().includes(q) ||
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q)
      )
      .slice(0, 15);

    try {
      const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=10&newsCount=0`;
      const res = await axios.get(url, { headers: YAHOO_HEADERS, timeout: 5000 });
      const quotes = res.data?.quotes || [];

      const yahooMatches = quotes
        .filter(item => {
          const sym = (item.symbol || '').toUpperCase();
          return sym.endsWith('.NS') || sym.endsWith('.BO') || item.exchange === 'NSI' || item.exchange === 'BSE';
        })
        .map(item => ({
          symbol: item.symbol,
          cleanSymbol: item.symbol.replace(/\.(NS|BO)$/i, ''),
          name: item.longname || item.shortname || item.symbol,
          sector: item.sector || 'NSE Equities',
          cap: 'Equities'
        }));

      // Merge and deduplicate by symbol
      const seen = new Set();
      const combined = [];

      for (const item of [...nseMatches, ...yahooMatches]) {
        if (!seen.has(item.symbol)) {
          seen.add(item.symbol);
          combined.push(item);
        }
      }

      const result = combined.slice(0, 20);
      CacheService.set(cacheKey, result, CacheService.TTL.STOCK_SEARCH);
      return result;
    } catch (err) {
      console.warn('Yahoo search error, falling back to NSE dynamic list:', err.message);
      return nseMatches;
    }
  },

  /**
   * Paginated dynamic Indian stocks directory with live quotes for the current page
   */
  async getDirectory({ page = 1, limit = 25, search = '', sector = 'All' } = {}) {
    const allStocks = await this.fetchAllIndianStocks();

    let filtered = allStocks;
    if (sector && sector !== 'All') {
      const secLower = sector.toLowerCase();
      filtered = filtered.filter(s => s.sector && s.sector.toLowerCase().includes(secLower));
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(s =>
        s.cleanSymbol.toLowerCase().includes(q) ||
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q)
      );
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(Math.max(1, Number(page)), totalPages);
    const startIndex = (safePage - 1) * limit;
    const pageItems = filtered.slice(startIndex, startIndex + limit);

    const items = await Promise.all(
      pageItems.map(async (stock) => {
        try {
          const quote = await StockService.getQuote(stock.symbol);
          return {
            ...stock,
            currentPrice: quote.currentPrice,
            previousClose: quote.previousClose,
            change: quote.change,
            changePercent: quote.changePercent,
            dayHigh: quote.dayHigh,
            dayLow: quote.dayLow,
            volume: quote.volume
          };
        } catch {
          return {
            ...stock,
            currentPrice: 0,
            change: 0,
            changePercent: 0
          };
        }
      })
    );

    return {
      total,
      page: safePage,
      limit: Number(limit),
      totalPages,
      items
    };
  },

  /**
   * Fetch top market leaders with real-time price quotes
   */
  async getPopularStocksWithQuotes() {
    const cacheKey = 'popular_stocks_quotes';
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    const allStocks = await this.fetchAllIndianStocks();
    const topStocks = allStocks.slice(0, 24);

    const promises = topStocks.map(async (stock) => {
      try {
        const quote = await StockService.getQuote(stock.symbol);
        return {
          ...stock,
          currentPrice: quote.currentPrice,
          previousClose: quote.previousClose,
          change: quote.change,
          changePercent: quote.changePercent,
          dayHigh: quote.dayHigh,
          dayLow: quote.dayLow,
          volume: quote.volume
        };
      } catch {
        return {
          ...stock,
          currentPrice: 0,
          change: 0,
          changePercent: 0
        };
      }
    });

    const results = await Promise.all(promises);
    CacheService.set(cacheKey, results, CacheService.TTL.STOCK_QUOTE);
    return results;
  },

  /**
   * Shared helper: evaluate gainers & losers for a list of stock symbols over N days (1, 2, 5, 10)
   */
  async evaluateMoversForSymbols(symbolList, { days = 5, limit = 10, nameMap = new Map() } = {}) {
    const numDays = [1, 2, 5, 10].includes(Number(days)) ? Number(days) : 5;
    const numLimit = Math.min(20, Math.max(1, Number(limit) || 10));

    const evaluated = await Promise.all(
      symbolList.map(async (entry) => {
        const symbol = typeof entry === 'string' ? entry : entry.symbol;
        const cleanSymbol = symbol.replace(/\.(NS|BO)$/i, '');
        try {
          const hist = await this.getHistory(symbol, '1mo', '1d');
          const candles = hist?.candlesticks || [];
          if (candles.length < 2) return null;

          const latest = candles[candles.length - 1];
          const baseIdx = Math.max(0, candles.length - 1 - numDays);
          const base = candles[baseIdx];

          const change = +(latest.close - base.close).toFixed(2);
          const changePercent = base.close ? +((change / base.close) * 100).toFixed(2) : 0;

          return {
            symbol,
            cleanSymbol,
            name: (typeof entry === 'object' ? entry.name : null) || nameMap.get(symbol) || hist.name || cleanSymbol,
            sector: (typeof entry === 'object' ? entry.sector : null) || 'NSE Equities',
            startPrice: base.close,
            startDate: base.time,
            currentPrice: latest.close,
            latestDate: latest.time,
            change,
            changePercent
          };
        } catch {
          return null;
        }
      })
    );

    const valid = evaluated.filter(Boolean);
    const gainers = [...valid].sort((a, b) => b.changePercent - a.changePercent).slice(0, numLimit);
    const losers = [...valid].sort((a, b) => a.changePercent - b.changePercent).slice(0, numLimit);

    return {
      days: numDays,
      limit: numLimit,
      totalEvaluated: valid.length,
      gainers,
      losers
    };
  },

  /**
   * Get top 5/10/20 NSE stock gainers & losers over 1, 2, 5, or 10 days
   */
  async getMarketMovers({ days = 5, limit = 10 } = {}) {
    const numDays = [1, 2, 5, 10].includes(Number(days)) ? Number(days) : 5;
    const numLimit = Math.min(20, Math.max(1, Number(limit) || 10));
    const cacheKey = `stock_market_movers_${numDays}_${numLimit}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    const allStocks = await this.fetchAllIndianStocks();
    const candidates = allStocks.slice(0, 35);
    const payload = await this.evaluateMoversForSymbols(candidates, { days: numDays, limit: numLimit });

    CacheService.set(cacheKey, payload, 1800);
    return payload;
  },

  /**
   * Get top 5/10 gainers & losers for a specific Indian index (nifty50, bankNifty, midcap100, smallcap)
   */
  async getIndexMovers({ index = 'nifty50', days = 1, limit = 5 } = {}) {
    const validIndex = INDEX_CONSTITUENTS[index] ? index : 'nifty50';
    const numDays = [1, 2, 5, 10].includes(Number(days)) ? Number(days) : 1;
    const numLimit = Math.min(20, Math.max(1, Number(limit) || 5));
    const cacheKey = `stock_index_movers_${validIndex}_${numDays}_${numLimit}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    const allStocks = await this.fetchAllIndianStocks();
    const nameMap = new Map(allStocks.map(s => [s.symbol, s.name]));
    const symbols = INDEX_CONSTITUENTS[validIndex];

    const result = await this.evaluateMoversForSymbols(symbols, {
      days: numDays,
      limit: numLimit,
      nameMap
    });

    const payload = {
      index: validIndex,
      ...result
    };

    CacheService.set(cacheKey, payload, 1800);
    return payload;
  }
};
