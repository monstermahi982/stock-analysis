import express from 'express';
import { StockService } from '../services/stock.service.js';

const router = express.Router();

/**
 * GET /api/stocks
 * Returns popular NSE stocks with live prices
 */
router.get('/', async (req, res) => {
  try {
    const data = await StockService.getPopularStocksWithQuotes();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/stocks/directory?page=1&limit=25&search=...&sector=...
 * Returns paginated dynamic NSE Indian stocks with live quotes
 */
router.get('/directory', async (req, res) => {
  try {
    const { page = 1, limit = 25, search = '', sector = 'All' } = req.query;
    const data = await StockService.getDirectory({
      page: Number(page),
      limit: Number(limit),
      search,
      sector
    });
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/stocks/search?q=...
 */
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    const data = await StockService.searchStocks(q || '');
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/stocks/:symbol/quote
 */
router.get('/:symbol/quote', async (req, res) => {
  try {
    const { symbol } = req.params;
    const data = await StockService.getQuote(symbol);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/stocks/:symbol/history?range=1y&interval=1d
 */
router.get('/:symbol/history', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { range = '1y', interval = '1d' } = req.query;
    const data = await StockService.getHistory(symbol, range, interval);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
