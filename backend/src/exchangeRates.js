// Fixed example exchange rates, standing in for a real rates service.
// Each number says how many units of that currency one euro buys.
// These are NOT live rates: they never change while the server runs.

const BASE = 'EUR';

const RATES = {
  EUR: 1,
  USD: 1.09,
  GBP: 0.85,
  JPY: 163,
  AED: 4,
  CHF: 0.95,
  CAD: 1.48,
  AUD: 1.65,
  EGP: 52.5,
};

// `async` like a real network call. structuredClone returns a copy, so callers can't change the rates.
export async function getRates() {
  return structuredClone({ base: BASE, rates: RATES });
}
