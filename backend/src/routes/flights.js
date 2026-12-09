import express from 'express';
import { searchFlights } from '../externalFlights.js';

// A router is a small group of routes. app.js mounts it at /api/flights,
// so the path '/' here means the full URL /api/flights.
const router = express.Router();

const CABIN_CLASSES = ['economy', 'premium_economy', 'business', 'first'];
const REQUIRED = ['from', 'to', 'departDate', 'travellers'];
const ALL_INPUTS = [...REQUIRED, 'returnDate', 'cabinClass'];
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

// A value is blank when it is missing or only spaces.
function isBlank(value) {
  return value === undefined || (typeof value === 'string' && value.trim() === '');
}

// True for real calendar dates written as YYYY-MM-DD ('2027-02-30' is not real).
function isRealDate(text) {
  if (!DATE_FORMAT.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// Checks the search inputs by hand. Returns an error message, or null when everything is fine.
function validateSearch(query) {
  for (const name of REQUIRED) {
    if (isBlank(query[name])) return `${name} is required`;
  }

  // A repeated parameter (?from=a&from=b) arrives as an array, not text.
  for (const name of ALL_INPUTS) {
    if (!isBlank(query[name]) && typeof query[name] !== 'string') {
      return `${name} must be a single value`;
    }
  }

  const { from, to, departDate, returnDate, travellers, cabinClass } = query;

  if (from.length > 50) return 'from must be at most 50 characters';
  if (to.length > 50) return 'to must be at most 50 characters';

  if (!isRealDate(departDate)) return 'departDate must be a real date in YYYY-MM-DD format';

  if (!/^\d+$/.test(travellers) || Number(travellers) < 1 || Number(travellers) > 9) {
    return 'travellers must be a whole number from 1 to 9';
  }

  if (!isBlank(returnDate)) {
    if (!isRealDate(returnDate)) return 'returnDate must be a real date in YYYY-MM-DD format';
    // YYYY-MM-DD text sorts in date order, so a plain comparison works.
    if (returnDate < departDate) return 'returnDate must not be before departDate';
  }

  if (!isBlank(cabinClass) && !CABIN_CLASSES.includes(cabinClass)) {
    return `cabinClass must be one of: ${CABIN_CLASSES.join(', ')}`;
  }

  return null;
}

// `async` lets us use `await`, which waits for the flights to come back.
// Express 5 passes any error thrown here to the error handler in app.js.
router.get('/', async (req, res) => {
  // req.query holds the URL's search parameters, e.g. ?from=London.
  const error = validateSearch(req.query);
  if (error) {
    return res.status(400).json({ error });
  }

  // try/catch: if the code inside `try` throws, the `catch` block runs instead of crashing.
  try {
    const flights = await searchFlights(req.query);
    res.json(flights);
  } catch (serviceError) {
    // 502 means "bad gateway": our server is fine, but the service it depends on failed.
    // The client gets a generic message; the details stay in the server log.
    console.error('External flight service failed:', serviceError.message);
    res.status(502).json({ error: 'The flight service is unavailable. Please try again later.' });
  }
});

export default router;
