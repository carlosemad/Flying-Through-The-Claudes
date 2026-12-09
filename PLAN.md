# PLAN: Flying Through Claudes (backend first)

Each step is small, tested, and committed on its own. Tick a box only after its test passes.

## Backend

- [x] Step 1: Fix the Project sections of `backend/CLAUDE.md` and `frontend/CLAUDE.md`
  - Produces: both files describe the app: flight fields, search inputs, the single endpoint, cabin values, and the mock external service. "Books a flight" is removed.
  - Test: read both Project sections; run the `contract-checker` agent and confirm the endpoint lists agree.

- [x] Step 2: Mock external flight service `backend/src/externalFlights.js`
  - Produces: `searchFlights(query)` is async and returns 5 seeded flights. It can be forced to fail so the 502 path can be tested.
  - Test: unit tests in `backend/test/externalFlights.test.js` for the list result and for a forced failure. Run `npm test`.

- [x] Step 3: `GET /api/flights` returns all flights
  - Produces: `backend/src/routes/flights.js`, mounted in `app.js` above the 404 handler (use `/add-endpoint`).
  - Test: supertest returns 200 and an array of 5 flights in `backend/test/flights.test.js`. Run `npm test`.

- [x] Step 4: Search filters
  - Produces: `from`, `to`, `departDate`, `returnDate`, `travellers` (flights with `seatsAvailable >= travellers`), and `cabinClass` narrow the results.
  - Test: one test per filter, plus an empty result returning `[]`. Run `npm test`.

- [x] Step 5: Input validation
  - Produces: required fields, 50-character text limit, `YYYY-MM-DD` dates, `travellers` 1-9, cabin whitelist (`economy`, `premium_economy`, `business`, `first`), and return date not before departure. Every failure returns 400 `{ "error": "..." }`.
  - Test: one test per rule, each expecting 400 and an `error` string. Run `npm test`.

- [x] Step 6: External-service failure returns 502
  - Produces: when the mock service fails, the route returns 502 `{ "error": "..." }`.
  - Test: forced failure returns 502 with an `error` string. Run `npm test`.

## Frontend

- [x] Step 7: `getFlights(params)` in `frontend/src/api.js`
  - Produces: one function that calls `/api/flights` with a query string, using the existing `request` helper.
  - Test: `npm run lint` and `npm run build` in `frontend/`.

- [x] Step 8: Search form (swapped with the old Step 9, so the list is checked with real input)
  - Produces: `frontend/src/components/SearchForm.jsx` with 6 controlled inputs, wired into `App.jsx`. The submit button is disabled while searching, and the server's error message is shown. A plain "N flights found" line stands in for the list until Step 9.
  - Test: search with valid input shows the count; search with an invalid input shows the server's message. Run `npm run lint` and `npm run build`. Check the browser console.

- [x] Step 9: Results list
  - Produces: `frontend/src/components/ResultsList.jsx`, with loading, error, and empty states, and a cabin-class filter that works in the browser on the loaded flights. Uses `id` as the list key. Replaces the placeholder line in `App.jsx`.
  - Test: start both servers, open http://localhost:5173, and check each state (stop the backend to see the error state). Check the browser console.

- [x] Step 10: Final pass
  - Produces: all tests pass, lint and build are clean, endpoint lists match the code.
  - Test: `npm test` in `backend/`, `npm run lint` and `npm run build` in `frontend/`, and the `contract-checker` agent.
