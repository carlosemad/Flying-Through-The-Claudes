import express from 'express';
import flightsRouter from './routes/flights.js';
import ratesRouter from './routes/rates.js';

const app = express();


// Turns a JSON request body into a JavaScript object on `req.body`.
app.use(express.json());

// Add your resource routes here, ABOVE the 404 handler.
// Every route under /api/flights is handled by flightsRouter.
app.use('/api/flights', flightsRouter);
app.use('/api/rates', ratesRouter);

// Runs only if no route above matched an /api request.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler: Express recognizes it by its FOUR parameters, so keep `next`.
app.use((err, req, res, next) => {
  // Errors caused by the client (such as broken JSON) carry a 4xx status.
  const status = err.status || 500;

  if (status >= 500) {
    console.error(err);
  }

  // Don't show internal details to the client when the server is at fault.
  const message = status >= 500 ? 'Something went wrong on the server' : err.message;
  res.status(status).json({ error: message });
});

export default app;
