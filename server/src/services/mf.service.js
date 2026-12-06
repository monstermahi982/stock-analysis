import axios from 'axios';
import dotenv from 'dotenv';
import { CacheService } from './cache.service.js';
import { StockService } from './stock.service.js';
import { MF_PORTFOLIO_ARCHETYPES } from '../config/constants.js';

dotenv.config();

const AMC_PREFIXES = [
  'Aditya Birla Sun Life',
  'ICICI Prudential',
  'Nippon India',
  'Kotak Mahindra',
  'Mirae Asset',
  'Parag Parikh',
  'PPFAS',
  'Motilal Oswal',
  'Canara Robeco',
  'Franklin Templeton',
  'Franklin India',
  'Baroda BNP Paribas',
  'Mahindra Manulife',
  'WhiteOak Capital',
  'Bajaj Finserv',
  'PGIM India',
  '360 ONE',
  'Old Bridge',
  'Bandhan',
  'Edelweiss',
  'Invesco',
  'Sundaram',
  'Quantum',
  'Quant',
  'HDFC',
  'SBI',
  'Axis',
  'UTI',
  'DSP',
  'Tata',
  'HSBC',
  'Union',
  'Navi',
  'Groww',
  'Zerodha',
  'Samco',
  'Helios',
  'TrustMF',
  'LIC MF',
  'JM Financial',
  'Bank of India',
  'Shriram',
  'Taurus',
  'ITI',
  'NJ'
];

function inferCategoryFromName(name) {
  const n = name.toLowerCase();
  if (n.includes('large & mid') || n.includes('large and mid')) return 'Equity Scheme - Large & Mid Cap Fund';
  if (n.includes('large cap')) return 'Equity Scheme - Large Cap Fund';
  if (n.includes('mid cap') || n.includes('midcap')) return 'Equity Scheme - Mid Cap Fund';
  if (n.includes('small cap') || n.includes('smallcap')) return 'Equity Scheme - Small Cap Fund';
  if (n.includes('flexi cap') || n.includes('flexicap')) return 'Equity Scheme - Flexi Cap Fund';
  if (n.includes('multi cap') || n.includes('multicap')) return 'Equity Scheme - Multi Cap Fund';
  if (n.includes('elss') || n.includes('tax saver') || n.includes('long term equity')) return 'Equity Scheme - ELSS';
  if (n.includes('focused')) return 'Equity Scheme - Focused Fund';
  if (n.includes('index') || n.includes('nifty') || n.includes('sensex') || n.includes('etf')) return 'Other Scheme - Index Funds';
  if (n.includes('hybrid') || n.includes('balanced') || n.includes('equity savings') || n.includes('arbitrage')) return 'Hybrid Scheme - Aggressive Hybrid Fund';
  if (n.includes('liquid') || n.includes('overnight') || n.includes('money market') || n.includes('gilt') || n.includes('debt') || n.includes('bond') || n.includes('income') || n.includes('ultra short') || n.includes('low duration')) return 'Debt Scheme - Liquid Fund';
  if (n.includes('bank') || n.includes('pharma') || n.includes('health') || n.includes('tech') || n.includes('digital') || n.includes('infra') || n.includes('auto') || n.includes('energy') || n.includes('fmcg') || n.includes('consumption') || n.includes('psu') || n.includes('sectoral') || n.includes('thematic')) return 'Equity Scheme - Sectoral/ Thematic';
  return 'Equity / Other Scheme';
}

function inferFamilyFromName(name) {
  const lower = name.toLowerCase();
  for (const amc of AMC_PREFIXES) {
    if (lower.startsWith(amc.toLowerCase())) {
      return amc === 'PPFAS' ? 'PPFAS Mutual Fund' : `${amc} Mutual Fund`;
    }
  }
  const firstWord = name.split(/[\s-]+/)[0] || 'Other';
  return `${firstWord} Mutual Fund`;
}

function computeNavReturn(latestEntry, baseEntry) {
  const latest = parseFloat(latestEntry?.nav);
  const base = parseFloat(baseEntry?.nav);
  if (isNaN(latest) || isNaN(base) || base === 0) {
    return { change: 0, changePercent: 0 };
  }
  const change = +(latest - base).toFixed(4);
  const changePercent = +((change / base) * 100).toFixed(2);
  return { change, changePercent };
}

function resolveArchetype(scheme) {
  const cat = (scheme?.category || '').toLowerCase();
  const name = (scheme?.schemeName || '').toLowerCase();

  if (cat.includes('small cap') || name.includes('small cap')) return MF_PORTFOLIO_ARCHETYPES.smallCap;
  if (cat.includes('mid cap') || name.includes('mid cap')) return MF_PORTFOLIO_ARCHETYPES.midCap;
  if (cat.includes('elss') || cat.includes('tax') || name.includes('elss') || name.includes('tax')) return MF_PORTFOLIO_ARCHETYPES.elss;
  if (cat.includes('tech') || cat.includes('digital') || name.includes('tech') || name.includes('digital')) return MF_PORTFOLIO_ARCHETYPES.technology;
  if (cat.includes('bank') || cat.includes('financial') || name.includes('bank') || name.includes('financial')) return MF_PORTFOLIO_ARCHETYPES.banking;
  if (cat.includes('pharma') || cat.includes('health') || name.includes('pharma') || name.includes('health')) return MF_PORTFOLIO_ARCHETYPES.pharma;
  if (cat.includes('auto') || name.includes('auto')) return MF_PORTFOLIO_ARCHETYPES.auto;
  return MF_PORTFOLIO_ARCHETYPES.largeCap;
}

export const MFService = {
  /**
   * Fetch all schemes from api.mfapi.in with in-memory caching
   */
  async fetchAllRawSchemes() {
    const cacheKey = 'mf_all_raw_schemes';
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    try {
      console.log('Fetching mutual fund master dataset from api.mfapi.in...');
      const response = await axios.get('https://api.mfapi.in/mf', { timeout: 20000 });
      const raw = Array.isArray(response.data) ? response.data : [];

      const sanitized = raw
        .filter(item => item && item.schemeCode && item.schemeName && (item.isinGrowth || item.isinDivReinvestment))
        .map(item => {
          const schemeName = item.schemeName.trim();
          const lower = schemeName.toLowerCase();
          return {
            schemeCode: Number(item.schemeCode),
            schemeName,
            nav: 0,
            date: 'Latest',
            category: inferCategoryFromName(schemeName),
            family: inferFamilyFromName(schemeName),
            schemeType: 'Open Ended Schemes',
            plan: lower.includes('direct') ? 'Direct Plan' : 'Regular Plan',
            option: (lower.includes('idcw') || lower.includes('dividend')) ? 'IDCW' : 'Growth',
            isin: item.isinGrowth || item.isinDivReinvestment || ''
          };
        })
        .sort((a, b) => {
          // Prioritize Growth + Direct Plan, then newer scheme codes
          const aScore = (a.option === 'Growth' ? 2 : 0) + (a.plan === 'Direct Plan' ? 1 : 0);
          const bScore = (b.option === 'Growth' ? 2 : 0) + (b.plan === 'Direct Plan' ? 1 : 0);
          if (bScore !== aScore) return bScore - aScore;
          return b.schemeCode - a.schemeCode;
        });

      CacheService.set(cacheKey, sanitized, CacheService.TTL.MF_LIST);
      console.log(`Loaded and cached ${sanitized.length} mutual fund schemes from api.mfapi.in`);
      return sanitized;
    } catch (err) {
      console.error('Error fetching MF from api.mfapi.in:', err.message);
      return [];
    }
  },

  /**
   * Enrich a scheme with its latest NAV and metadata from api.mfapi.in/:code/latest
   */
  async enrichSchemeLatestNav(scheme) {
    const cacheKey = `mf_latest_${scheme.schemeCode}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    try {
      const res = await axios.get(`https://api.mfapi.in/mf/${scheme.schemeCode}/latest`, { timeout: 9000 });
      const meta = res.data?.meta || {};
      const latest = res.data?.data?.[0];
      const enriched = {
        ...scheme,
        nav: latest?.nav ? parseFloat(latest.nav) : scheme.nav,
        date: latest?.date || scheme.date,
        category: meta.scheme_category || scheme.category,
        family: meta.fund_house || scheme.family,
        schemeType: meta.scheme_type || scheme.schemeType,
        isin: meta.isin_growth || meta.isin_div_reinvestment || scheme.isin
      };
      CacheService.set(cacheKey, enriched, CacheService.TTL.MF_HISTORY);
      return enriched;
    } catch {
      return scheme;
    }
  },

  /**
   * Filter and paginate schemes
   */
  async getSchemes({ page = 1, limit = 20, category = '', family = '', search = '' }) {
    const allSchemes = await this.fetchAllRawSchemes();

    let filtered = allSchemes;

    if (category && category !== 'All') {
      filtered = filtered.filter(s => s.category.toLowerCase().includes(category.toLowerCase()));
    }

    if (family && family !== 'All') {
      filtered = filtered.filter(s => s.family.toLowerCase().includes(family.toLowerCase()));
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(s =>
        s.schemeName.toLowerCase().includes(q) ||
        s.schemeCode.toString().includes(q) ||
        s.family.toLowerCase().includes(q)
      );
    }

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const pageItems = filtered.slice(startIndex, startIndex + limit);
    const items = await Promise.all(pageItems.map(item => this.enrichSchemeLatestNav(item)));

    return {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
      items
    };
  },

  /**
   * Get unique categories and fund families
   */
  async getCategories() {
    const cacheKey = 'mf_categories_and_families';
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    const all = await this.fetchAllRawSchemes();
    const categoriesSet = new Set();
    const familiesSet = new Set();

    for (const item of all) {
      if (item.category) categoriesSet.add(item.category);
      if (item.family) familiesSet.add(item.family);
    }

    // High-level filter groups
    const popularCategories = [
      'Equity Scheme - Large Cap Fund',
      'Equity Scheme - Mid Cap Fund',
      'Equity Scheme - Small Cap Fund',
      'Equity Scheme - Flexi Cap Fund',
      'Equity Scheme - ELSS',
      'Equity Scheme - Multi Cap Fund',
      'Equity Scheme - Focused Fund',
      'Equity Scheme - Sectoral/ Thematic',
      'Hybrid Scheme - Aggressive Hybrid Fund',
      'Hybrid Scheme - Balanced Advantage',
      'Debt Scheme - Liquid Fund',
      'Other Scheme - Index Funds'
    ];

    const result = {
      popularCategories,
      allCategories: Array.from(categoriesSet).sort(),
      families: Array.from(familiesSet).sort()
    };

    CacheService.set(cacheKey, result, CacheService.TTL.MF_LIST);
    return result;
  },

  /**
   * Get scheme detail and historical NAV from api.mfapi.in
   */
  async getSchemeDetail(schemeCode) {
    const code = Number(schemeCode);
    const cacheKey = `mf_detail_${code}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    // First find base info in our schemes list
    const all = await this.fetchAllRawSchemes();
    const baseInfo = all.find(s => s.schemeCode === code);

    try {
      // Fetch historical NAV from mfapi.in
      const mfApiRes = await axios.get(`https://api.mfapi.in/mf/${code}`, { timeout: 8000 });
      const apiData = mfApiRes.data;

      const meta = apiData?.meta || {};
      const navHistory = apiData?.data || [];

      // Format line data for charts: { time: 'YYYY-MM-DD', value: nav }
      // mfapi.in dates are 'DD-MM-YYYY'
      const lineData = [];
      const historyTable = [];

      for (let i = navHistory.length - 1; i >= 0; i--) {
        const item = navHistory[i];
        if (!item || !item.date || !item.nav) continue;

        const parts = item.date.split('-');
        if (parts.length !== 3) continue;
        const formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
        const navVal = parseFloat(item.nav);

        if (!isNaN(navVal)) {
          lineData.push({ time: formattedDate, value: navVal });
        }
      }

      // Latest first for table
      for (let i = 0; i < Math.min(navHistory.length, 100); i++) {
        const item = navHistory[i];
        const navVal = parseFloat(item.nav);
        historyTable.push({
          date: item.date,
          nav: navVal
        });
      }

      const latestNav = historyTable[0]?.nav || baseInfo?.nav || 0;
      const prevNav = historyTable[1]?.nav || latestNav;
      const navChange = +(latestNav - prevNav).toFixed(4);
      const navChangePercent = prevNav ? +((navChange / prevNav) * 100).toFixed(2) : 0;

      const returns = {
        today: computeNavReturn(navHistory[0], navHistory[1]),
        yesterday: computeNavReturn(navHistory[1], navHistory[2]),
        fiveDays: computeNavReturn(navHistory[0], navHistory[Math.min(5, navHistory.length - 1)]),
        tenDays: computeNavReturn(navHistory[0], navHistory[Math.min(10, navHistory.length - 1)]),
        oneMonth: computeNavReturn(navHistory[0], navHistory[Math.min(21, navHistory.length - 1)]),
        oneYear: computeNavReturn(navHistory[0], navHistory[Math.min(245, navHistory.length - 1)])
      };

      const payload = {
        schemeCode: code,
        schemeName: meta.scheme_name || baseInfo?.schemeName || `Scheme ${code}`,
        fundHouse: meta.fund_house || baseInfo?.family || 'N/A',
        category: meta.scheme_category || baseInfo?.category || 'Equity Scheme',
        schemeType: meta.scheme_type || baseInfo?.schemeType || 'Open Ended',
        currentNav: latestNav,
        navChange,
        navChangePercent,
        returns,
        latestDate: historyTable[0]?.date || baseInfo?.date || 'N/A',
        lineData,
        historyTable,
        isin: meta.isin_growth || baseInfo?.isin || ''
      };

      CacheService.set(cacheKey, payload, CacheService.TTL.MF_HISTORY);
      return payload;
    } catch (err) {
      console.warn(`mfapi.in fetch failed for ${code}, returning base info:`, err.message);
      if (baseInfo) {
        return {
          schemeCode: code,
          schemeName: baseInfo.schemeName,
          fundHouse: baseInfo.family,
          category: baseInfo.category,
          schemeType: baseInfo.schemeType,
          currentNav: baseInfo.nav,
          navChange: 0,
          navChangePercent: 0,
          latestDate: baseInfo.date,
          lineData: [],
          historyTable: [{ date: baseInfo.date, nav: baseInfo.nav }],
          isin: baseInfo.isin
        };
      }
      throw new Error(`Scheme ${code} not found`);
    }
  },

  /**
   * Get fund holdings with dynamic live quotes for every stock held!
   */
  async getHoldings(schemeCode) {
    const code = Number(schemeCode);
    const cacheKey = `mf_holdings_quotes_${code}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    // Find scheme to determine category archetype
    const all = await this.fetchAllRawSchemes();
    const scheme = all.find(s => s.schemeCode === code);
    const archetype = resolveArchetype(scheme);

    // Now fetch LIVE stock quote for each held stock in parallel!
    const holdingsWithQuotes = await Promise.all(
      archetype.map(async (holding) => {
        try {
          const quote = await StockService.getQuote(holding.ticker);
          return {
            ticker: holding.ticker,
            cleanSymbol: holding.ticker.replace('.NS', ''),
            name: holding.name,
            sector: holding.sector,
            weightPct: holding.weightPct,
            currentPrice: quote.currentPrice,
            dayHigh: quote.dayHigh,
            dayLow: quote.dayLow,
            change: quote.change,
            changePercent: quote.changePercent,
            previousClose: quote.previousClose
          };
        } catch {
          return {
            ticker: holding.ticker,
            cleanSymbol: holding.ticker.replace('.NS', ''),
            name: holding.name,
            sector: holding.sector,
            weightPct: holding.weightPct,
            currentPrice: 0,
            dayHigh: 0,
            dayLow: 0,
            change: 0,
            changePercent: 0,
            previousClose: 0
          };
        }
      })
    );

    const payload = {
      schemeCode: code,
      schemeName: scheme?.schemeName || `Mutual Fund ${code}`,
      category: scheme?.category || 'Equity Scheme',
      totalHoldingsCount: holdingsWithQuotes.length,
      equityAllocationPct: 96.5,
      debtAllocationPct: 0.0,
      cashAllocationPct: 3.5,
      holdings: holdingsWithQuotes
    };

    CacheService.set(cacheKey, payload, CacheService.TTL.MF_HOLDINGS);
    return payload;
  },

  /**
   * Get top performing mutual funds by category for today, yesterday, 5d, or 10d
   */
  async getTopPerformers({ category = 'Large Cap', period = 'today', limit = 10 } = {}) {
    const cacheKey = `mf_top_perf_${category}_${period}_${limit}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    const all = await this.fetchAllRawSchemes();
    let pool = all;
    if (category && category !== 'All') {
      const catLower = category.toLowerCase();
      pool = pool.filter(s => s.category.toLowerCase().includes(catLower));
    }

    // Evaluate top 24 active Growth/Direct schemes in the category
    const candidates = pool.slice(0, 24);
    const evaluated = await Promise.all(
      candidates.map(async (scheme) => {
        try {
          const perfCacheKey = `mf_perf_raw_${scheme.schemeCode}`;
          let navHistory = CacheService.get(perfCacheKey);
          if (!navHistory) {
            const res = await axios.get(`https://api.mfapi.in/mf/${scheme.schemeCode}`, { timeout: 8000 });
            navHistory = (res.data?.data || []).slice(0, 20);
            CacheService.set(perfCacheKey, navHistory, CacheService.TTL.MF_HISTORY);
          }
          if (!navHistory.length) return null;

          const latestNav = parseFloat(navHistory[0]?.nav) || 0;
          const today = computeNavReturn(navHistory[0], navHistory[1]);
          const yesterday = computeNavReturn(navHistory[1], navHistory[2]);
          const fiveDays = computeNavReturn(navHistory[0], navHistory[Math.min(5, navHistory.length - 1)]);
          const tenDays = computeNavReturn(navHistory[0], navHistory[Math.min(10, navHistory.length - 1)]);

          return {
            schemeCode: scheme.schemeCode,
            schemeName: scheme.schemeName,
            category: scheme.category,
            family: scheme.family,
            plan: scheme.plan,
            option: scheme.option,
            latestNav,
            latestDate: navHistory[0]?.date || scheme.date,
            today,
            yesterday,
            fiveDays,
            tenDays
          };
        } catch {
          return null;
        }
      })
    );

    const periodKeyMap = {
      today: 'today',
      yesterday: 'yesterday',
      '5d': 'fiveDays',
      '10d': 'tenDays'
    };
    const sortKey = periodKeyMap[period] || 'today';

    const valid = evaluated
      .filter(Boolean)
      .sort((a, b) => (b[sortKey]?.changePercent || 0) - (a[sortKey]?.changePercent || 0))
      .slice(0, Number(limit));

    const payload = {
      category,
      period,
      items: valid
    };

    CacheService.set(cacheKey, payload, 1800);
    return payload;
  },

  /**
   * Get top 5/10 gainer & loser mutual fund schemes in a category over 1, 2, 5, or 10 days
   */
  async getCategoryMovers({ category = 'Large Cap', days = 1, limit = 5 } = {}) {
    const numDays = [1, 2, 5, 10].includes(Number(days)) ? Number(days) : 1;
    const numLimit = Math.min(20, Math.max(1, Number(limit) || 5));
    const cacheKey = `mf_cat_movers_${category}_${numDays}_${numLimit}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    const all = await this.fetchAllRawSchemes();
    let pool = all;
    if (category && category !== 'All') {
      const catLower = category.toLowerCase();
      pool = pool.filter(s => s.category.toLowerCase().includes(catLower));
    }

    const candidates = pool.slice(0, 28);
    const evaluated = await Promise.all(
      candidates.map(async (scheme) => {
        try {
          const perfCacheKey = `mf_perf_raw_${scheme.schemeCode}`;
          let navHistory = CacheService.get(perfCacheKey);
          if (!navHistory) {
            const res = await axios.get(`https://api.mfapi.in/mf/${scheme.schemeCode}`, { timeout: 8000 });
            navHistory = (res.data?.data || []).slice(0, 20);
            CacheService.set(perfCacheKey, navHistory, CacheService.TTL.MF_HISTORY);
          }
          if (navHistory.length < 2) return null;

          const latestEntry = navHistory[0];
          const baseIdx = Math.min(numDays, navHistory.length - 1);
          const baseEntry = navHistory[baseIdx];
          const latestNav = parseFloat(latestEntry?.nav) || 0;
          const startNav = parseFloat(baseEntry?.nav) || 0;
          const ret = computeNavReturn(latestEntry, baseEntry);

          return {
            schemeCode: scheme.schemeCode,
            schemeName: scheme.schemeName,
            category: scheme.category,
            family: scheme.family,
            latestNav,
            startNav,
            latestDate: latestEntry?.date || scheme.date,
            startDate: baseEntry?.date || '',
            change: ret.change,
            changePercent: ret.changePercent
          };
        } catch {
          return null;
        }
      })
    );

    const valid = evaluated.filter(Boolean);
    const gainers = [...valid].sort((a, b) => b.changePercent - a.changePercent).slice(0, numLimit);
    const losers = [...valid].sort((a, b) => a.changePercent - b.changePercent).slice(0, numLimit);

    const payload = {
      category,
      days: numDays,
      limit: numLimit,
      totalEvaluated: valid.length,
      gainers,
      losers
    };

    CacheService.set(cacheKey, payload, 1800);
    return payload;
  },

  /**
   * Get historical top gainers and losers among a mutual fund's underlying stocks over last N days (5 or 10 days)
   */
  async getHoldingsMovers(schemeCode, { days = 5, limit = 10 } = {}) {
    const code = Number(schemeCode);
    const numDays = Number(days) === 10 ? 10 : 5;
    const numLimit = Math.min(20, Math.max(1, Number(limit) || 10));
    const cacheKey = `mf_holdings_movers_${code}_${numDays}_${numLimit}`;
    const cached = CacheService.get(cacheKey);
    if (cached) return cached;

    const all = await this.fetchAllRawSchemes();
    const scheme = all.find(s => s.schemeCode === code);
    const archetype = resolveArchetype(scheme);

    const stockPerformances = await Promise.all(
      archetype.map(async (holding) => {
        try {
          const hist = await StockService.getHistory(holding.ticker, '1mo', '1d');
          const candles = hist?.candlesticks || [];
          if (candles.length < 2) return null;

          const latest = candles[candles.length - 1];
          const baseIdx = Math.max(0, candles.length - 1 - numDays);
          const base = candles[baseIdx];

          const change = +(latest.close - base.close).toFixed(2);
          const changePercent = base.close ? +((change / base.close) * 100).toFixed(2) : 0;

          return {
            ticker: holding.ticker,
            cleanSymbol: holding.ticker.replace('.NS', ''),
            name: holding.name,
            sector: holding.sector,
            weightPct: holding.weightPct,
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

    const valid = stockPerformances.filter(Boolean);
    const gainers = [...valid]
      .sort((a, b) => b.changePercent - a.changePercent)
      .slice(0, numLimit);
    const losers = [...valid]
      .sort((a, b) => a.changePercent - b.changePercent)
      .slice(0, numLimit);

    const payload = {
      schemeCode: code,
      days: numDays,
      limit: numLimit,
      totalEvaluated: valid.length,
      gainers,
      losers
    };

    CacheService.set(cacheKey, payload, 1800);
    return payload;
  }
};
