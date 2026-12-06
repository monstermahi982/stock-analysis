import express from 'express';
import { MFService } from '../services/mf.service.js';

const router = express.Router();

/**
 * GET /api/mf
 * Query params: page, limit, category, family, search
 */
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, category = '', family = '', search = '' } = req.query;
    const data = await MFService.getSchemes({
      page: Number(page),
      limit: Number(limit),
      category,
      family,
      search
    });
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/mf/categories
 * Returns category list and fund families
 */
router.get('/categories', async (req, res) => {
  try {
    const data = await MFService.getCategories();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/mf/top-performers?category=Large+Cap&period=today&limit=10
 * Returns top performing mutual funds for today, yesterday, 5d, or 10d
 */
router.get('/top-performers', async (req, res) => {
  try {
    const { category = 'Large Cap', period = 'today', limit = 10 } = req.query;
    const data = await MFService.getTopPerformers({
      category,
      period,
      limit: Number(limit)
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/mf/category-movers?category=Large+Cap&days=1&limit=5
 * Returns top 5/10 gainer & loser mutual funds for 1, 2, 5, or 10 days
 */
router.get('/category-movers', async (req, res) => {
  try {
    const { category = 'Large Cap', days = 1, limit = 5 } = req.query;
    const data = await MFService.getCategoryMovers({
      category,
      days: Number(days),
      limit: Number(limit)
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/mf/:schemeCode/movers?days=5&limit=10
 * Returns top 5/10/20 gainers & losers among the fund's holdings over 5 or 10 days
 */
router.get('/:schemeCode/movers', async (req, res) => {
  try {
    const { schemeCode } = req.params;
    const { days = 5, limit = 10 } = req.query;
    const data = await MFService.getHoldingsMovers(schemeCode, {
      days: Number(days),
      limit: Number(limit)
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/mf/:schemeCode
 * Returns scheme detail + historical NAV chart data
 */
router.get('/:schemeCode', async (req, res) => {
  try {
    const { schemeCode } = req.params;
    const data = await MFService.getSchemeDetail(schemeCode);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/mf/:schemeCode/holdings
 * Returns fund stock holdings with real-time quotes for each stock
 */
router.get('/:schemeCode/holdings', async (req, res) => {
  try {
    const { schemeCode } = req.params;
    const data = await MFService.getHoldings(schemeCode);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
