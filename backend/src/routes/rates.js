import express from 'express';
import { getRates } from '../exchangeRates.js';

const router = express.Router();

// GET /api/rates returns { base: 'EUR', rates: { EUR: 1, USD: 1.09, ... } }.
router.get('/', async (req, res) => {
  res.json(await getRates());
});

export default router;
