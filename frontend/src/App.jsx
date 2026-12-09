import { useEffect, useState } from 'react'
import { getFlights, getRates } from './api.js'
import ResultsList from './components/ResultsList.jsx'
import SearchForm from './components/SearchForm.jsx'

function App() {
  // Exchange rates for the currency converter. They stay null if they can't be loaded,
  // and then prices simply stay in euros.
  const [rates, setRates] = useState(null)

  useEffect(() => {
    async function loadRates() {
      try {
        setRates(await getRates())
      } catch {
        setRates(null)
      }
    }

    loadRates()
  }, [])

  // The state of the flight search: 'idle' (not searched yet), 'loading', 'error' or 'success'.
  const [searchStatus, setSearchStatus] = useState('idle')
  const [flights, setFlights] = useState([])
  const [searchError, setSearchError] = useState('')

  // Called by SearchForm with the six input values.
  async function handleSearch(params) {
    setSearchStatus('loading')
    setSearchError('')
    try {
      setFlights(await getFlights(params))
      setSearchStatus('success')
    } catch (error) {
      // The message is the server's own text, e.g. "travellers must be a whole number from 1 to 9".
      setSearchError(error.message)
      setSearchStatus('error')
    }
  }

  return (
    <>
      <header className="hero">
        <h1>Flying Through Claudes</h1>
      </header>

      <main>
        <SearchForm onSearch={handleSearch} searching={searchStatus === 'loading'} />

        <ResultsList status={searchStatus} flights={flights} error={searchError} rates={rates} />
      </main>
    </>
  )
}

export default App
