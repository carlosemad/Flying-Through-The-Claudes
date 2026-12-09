import { useState } from 'react'
import { CABIN_OPTIONS } from '../cabinClasses.js'

// 135 minutes becomes "2h 15m".
function formatDuration(minutes) {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

// Currency names such as "US Dollar" come built into the browser.
const currencyNames = new Intl.DisplayNames('en', { type: 'currency' })

function cabinLabel(value) {
  return CABIN_OPTIONS.find((option) => option.value === value)?.label ?? value
}

// Shows one price. The backend's prices are in euros; the rate converts them to the chosen currency.
// formatToParts splits "€89.00" into a currency part ("€") and number parts, so the symbol
// can be styled smaller and lighter than the amount.
function Price({ euros, currency, rate }) {
  const parts = new Intl.NumberFormat('en-US', { style: 'currency', currency }).formatToParts(euros * rate)
  const symbol = parts.find((part) => part.type === 'currency')?.value
  const amount = parts
    .filter((part) => part.type !== 'currency')
    .map((part) => part.value)
    .join('')
    .trim()

  return (
    <p className="price">
      <span className="currency">{symbol}</span>
      {amount}
    </p>
  )
}

// Shows the search results. `status` is 'idle', 'loading', 'error' or 'success'.
// `rates` is the converter data from the backend, or null if it could not be loaded.
function ResultsList({ status, flights, error, rates }) {
  // The cabin filter works in the browser, on the flights that are already loaded.
  const [cabinFilter, setCabinFilter] = useState('')
  // The currency the prices are shown in. It is remembered while the page stays open.
  const [chosenCurrency, setChosenCurrency] = useState('EUR')

  if (status === 'idle') {
    return null
  }
  if (status === 'loading') {
    return <p>Loading flights…</p>
  }
  if (status === 'error') {
    return <p role="alert">{error}</p>
  }

  // Empty state: the search worked but nothing matched.
  if (flights.length === 0) {
    return <p>No flights match your search.</p>
  }

  // Keep every flight when no cabin is chosen, otherwise only the chosen cabin.
  const shown = cabinFilter === '' ? flights : flights.filter((flight) => flight.cabinClass === cabinFilter)

  // Without rates (or with an unknown currency) everything stays in euros.
  const currency = rates?.rates[chosenCurrency] ? chosenCurrency : 'EUR'
  const rate = rates?.rates[currency] ?? 1

  return (
    <section className="results">
      {/* aria-live makes screen readers announce the count when it changes. */}
      <h2 aria-live="polite">{flights.length} {flights.length === 1 ? 'flight' : 'flights'} found</h2>

      <div className="toolbar">
        <div className="field">
          <label htmlFor="cabinFilter">Filter by cabin class</label>
          <select id="cabinFilter" value={cabinFilter} onChange={(event) => setCabinFilter(event.target.value)}>
            {CABIN_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* The converter only appears when the rates were loaded. */}
        {rates && (
          <div className="field">
            <label htmlFor="currency">Show prices in</label>
            <select id="currency" value={currency} onChange={(event) => setChosenCurrency(event.target.value)}>
              {Object.keys(rates.rates).map((code) => (
                <option key={code} value={code}>
                  {code} – {currencyNames.of(code)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {currency !== 'EUR' && <p className="note">Converted from euros at fixed example rates, not live rates.</p>}

      {shown.length === 0 ? (
        <p>No flights in this cabin class.</p>
      ) : (
        <ul className="flights">
          {/* The key must be stable and unique, so we use the flight's id, not its position. */}
          {shown.map((flight) => (
            <li key={flight.id}>
              <div className="flight-main">
                <p className="route">{flight.from} → {flight.to}</p>
                <p className="times">{flight.departTime} – {flight.arriveTime}</p>
                <p className="meta">
                  {flight.airline} · {flight.departDate} · {formatDuration(flight.durationMinutes)}
                  {flight.returnDate && <> · returns {flight.returnDate}</>}
                </p>
              </div>
              <div className="flight-side">
                <p className="cabin">{cabinLabel(flight.cabinClass)}</p>
                <Price euros={flight.price} currency={currency} rate={rate} />
                <p className="seats">{flight.seatsAvailable} seats left</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default ResultsList
