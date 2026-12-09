// ALL calls to the backend live in this file.

// Shared helper: send a request and return the parsed JSON.
async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })

  // fetch does NOT throw for statuses like 400 or 404, so we check ourselves.
  if (!response.ok) {
    // The error body may be empty or not JSON, e.g. when the backend is down.
    const body = await response.json().catch(() => null)
    throw new Error(body?.error ?? `Request failed with status ${response.status}`)
  }

  // 204 means "success, with nothing to send back" (used for deletes).
  if (response.status === 204) {
    return null
  }

  return response.json()
}

// Exchange rates for the currency converter: { base: 'EUR', rates: { EUR: 1, USD: 1.09, ... } }.
export function getRates() {
  return request('/api/rates')
}

// Search for flights. `params` is an object such as
// { from: 'London', to: 'Paris', departDate: '2027-01-15', travellers: 2 }.
export function getFlights(params = {}) {
  const query = new URLSearchParams()

  for (const [name, value] of Object.entries(params)) {
    // Blank inputs are left out of the URL, so the backend treats them as "not given".
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.append(name, String(value))
    }
  }

  // URLSearchParams turns into text like "from=London&to=Paris" and escapes special characters.
  return request(`/api/flights?${query}`)
}
