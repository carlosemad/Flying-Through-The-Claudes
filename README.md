# Flying Through Claudes

Flying Through Claudes is a full-stack flight-search workshop app built with React and Node.js. The app presents a sample flight catalogue, accepts search criteria, filters available flights, and converts EUR prices using fixed example exchange rates.

No real bookings are made, no live flight provider is called, and no database is used.

## Features

- Search flights by origin, destination, departure date, return date, traveller count, and cabin class
- Filter displayed results by cabin class
- Convert sample EUR prices to EUR, USD, GBP, JPY, AED, CHF, CAD, AUD, or EGP
- Handle loading, validation errors, unavailable-service errors, empty results, and sold-out flights
- 50 seeded sample flights across 18 routes

## Tech stack

### Frontend

- React 19
- Vite 8
- Plain JavaScript and JSX
- Plain CSS
- Browser `fetch` API
- Oxlint

### Backend

- Node.js 22 or newer
- Express 5
- ES modules
- In-memory flight and store data
- Node.js built-in test runner and Supertest

## Project structure

```text
.
├── backend/
│   ├── src/
│   │   ├── app.js                  # Express app and route mounting
│   │   ├── server.js               # Development and production server entry
│   │   ├── store.js                # Generic in-memory store example
│   │   ├── exchangeRates.js        # Fixed example exchange rates
│   │   ├── externalFlights.js      # Mock flight-provider data and search logic
│   │   └── routes/
│   │       ├── flights.js          # Flight-search validation and route
│   │       └── rates.js            # Exchange-rates route
│   └── test/                       # Backend API and unit tests
├── frontend/
│   ├── src/
│   │   ├── App.jsx                 # Top-level application state
│   │   ├── api.js                  # Central backend API functions
│   │   ├── cabinClasses.js         # Cabin display labels and values
│   │   ├── components/
│   │   │   ├── SearchForm.jsx
│   │   │   └── ResultsList.jsx
│   │   └── index.css
│   └── vite.config.js              # /api development proxy
├── PLAN.md                         # Workshop implementation plan
└── seed-data.txt                   # Additional project seed information
```

## Requirements

- Node.js 22 or newer
- npm
- Two terminal windows

Check the Node.js version:

```bash
node -v
```

## Installation and running

Clone the repository and open the project root.

### 1. Start the backend

In terminal 1:

```bash
cd backend
npm install
npm run dev
```

The backend starts with Node's watch mode and serves:

```text
http://localhost:3001
```

It can also be started without watch mode:

```bash
npm start
```

### 2. Start the frontend

In terminal 2:

```bash
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

During development, Vite forwards `/api` requests to `http://localhost:3001`, so the browser-facing frontend does not need to hard-code the backend port.

Stop either server with `Ctrl+C`.

## Using the app

1. Enter a departure city and destination.
2. Choose a departure date.
3. Enter a traveller count from 1 to 9.
4. Optionally enter a return date and cabin class.
5. Submit the search.

Example values:

- From: `London`
- To: `Paris`
- Departing date: `2027-01-15`
- Return date: `2027-01-20`
- Travellers: `1`
- Cabin: `Economy`

The origin and destination comparisons ignore letter case. Search filters include cabin class, dates, route, and available seats. Results can then be filtered by cabin class and displayed in a different currency.

## API

All API routes are mounted below `/api`.

### Search flights

```http
GET /api/flights?from=London&to=Paris&departDate=2027-01-15&travellers=1&returnDate=2027-01-20&cabinClass=economy
```

Required query parameters:

| Parameter | Rules |
|---|---|
| `from` | Required; string of at most 50 characters |
| `to` | Required; string of at most 50 characters |
| `departDate` | Required; real date in `YYYY-MM-DD` format |
| `travellers` | Required; whole number from 1 to 9 |

Optional parameters:

| Parameter | Rules |
|---|---|
| `returnDate` | Real `YYYY-MM-DD` date not earlier than `departDate` |
| `cabinClass` | `economy`, `premium_economy`, `business`, or `first` |

Successful searches return a JSON array of matching flights:

```json
{
  "id": "string",
  "airline": "Skyways",
  "from": "London",
  "to": "Paris",
  "departDate": "2027-01-15",
  "returnDate": "2027-01-20",
  "departTime": "08:30",
  "arriveTime": "10:45",
  "durationMinutes": 75,
  "cabinClass": "economy",
  "price": 89,
  "seatsAvailable": 7
}
```

A search with no matches returns `[]`.

Invalid input returns HTTP `400`:

```json
{
  "error": "travellers must be a whole number from 1 to 9"
}
```

If the mock external flight service fails, the endpoint returns HTTP `502`.

### Get exchange rates

```http
GET /api/rates
```

Returns:

```json
{
  "base": "EUR",
  "rates": {
    "EUR": 1,
    "USD": 1.09,
    "GBP": 0.85,
    "JPY": 163,
    "AED": 4,
    "CHF": 0.95,
    "CAD": 1.48,
    "AUD": 1.65,
    "EGP": 52.5
  }
}
```

These are fixed demonstration rates, not live exchange rates.

### Unknown API routes

Unknown `/api` paths return HTTP `404`:

```json
{
  "error": "Route not found"
}
```

## Temporary data

The application has no database. Flight results come from `backend/src/externalFlights.js`, and data changes are held in memory only.

Backend data resets whenever the server restarts. With `npm run dev`, saving certain backend files restarts the server and therefore resets the sample state.

The mock provider contains:

- 50 seeded flights
- 18 routes
- Economy, premium economy, business, and first cabin classes
- Flights dated from January through April 2027
- One flight with no available seats

## Tests and checks

### Backend tests

```bash
cd backend
npm test
```

The test suite uses Node's built-in test runner and Supertest. It covers API behavior, validation, mock flight search behavior, exchange rates, and the in-memory store.

### Frontend checks

The frontend does not have an automated test suite.

```bash
cd frontend
npm run lint
npm run build
```

`npm run lint` runs Oxlint. `npm run build` creates a production build and catches many compilation errors.

## Claude Code guardrails

This app was built with Claude Code. The repository includes the hooks and agents that kept the AI's work in check. The hooks are registered in `.claude/settings.json`.

### Hooks

| Script in `.claude/hooks/scripts/` | When it runs | What it does |
|---|---|---|
| `danger-guard.mjs` | Before a shell command | Blocks commands that destroy work, such as a forced recursive delete |
| `dependency-guard.mjs` | Before a shell command | Stops Claude from adding npm, pnpm or yarn packages by itself |
| `protect-test-writer.mjs` | Before an edit or shell command | Keeps the `test-writer` agent's instructions read-only |
| `test-on-edit.mjs` | After a backend `.js` file is edited | Runs the backend tests and reports failures to Claude |
| `stop-tests.mjs` | When Claude is about to finish | Runs the backend tests and sends Claude back to work if any fail |
| `notify.mjs` | When Claude needs input | Plays a sound or shows a notification |

### Agents

| Agent in `.claude/agents/` | What it does |
|---|---|
| `code-reviewer` | Reviews changes against the project's rules and only reports |
| `contract-checker` | Checks that the documented endpoints, backend routes and frontend API functions agree |
| `test-writer` | Writes extra backend tests for edge cases and invalid input, then runs them |

## Development notes

- `frontend/src/api.js` is the only frontend module that calls the backend.
- Components receive backend data through props rather than calling `fetch` directly.
- `backend/CLAUDE.md` is the source of truth for backend behavior and endpoint contracts.
- `frontend/CLAUDE.md` defines frontend implementation and workshop conventions.
- All API errors use the shape `{ "error": "Human-readable message" }`.
- The project is intended for learning and small workshops, not as production flight-booking software.

## License

[MIT](LICENSE). Copyright (c) 2026 Carlos Habib.
