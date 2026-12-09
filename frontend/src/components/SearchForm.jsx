import { useState } from 'react'
import { CABIN_OPTIONS } from '../cabinClasses.js'

// Props are the values a parent component passes in, like arguments to a function.
// `onSearch` is a function from App; `searching` is true while a search is running.
function SearchForm({ onSearch, searching }) {
  // One state object holds all six inputs. A controlled input always shows what is in state.
  const [values, setValues] = useState({
    from: '',
    to: '',
    departDate: '',
    returnDate: '',
    travellers: '1',
    cabinClass: '',
  })

  // One handler for every input: the input's `name` says which field to update.
  function handleChange(event) {
    const { name, value } = event.target
    // [name] uses the variable as the key; ...values copies the other fields unchanged.
    setValues({ ...values, [name]: value })
  }

  function handleSubmit(event) {
    // Stop the browser from reloading the page when the form is submitted.
    event.preventDefault()
    onSearch(values)
  }

  return (
    <form className="search" onSubmit={handleSubmit}>
      {/* Each label and its input sit in a "field" box, so CSS can lay them out in a grid. */}
      <div className="field">
        <label htmlFor="from">From</label>
        <input id="from" name="from" type="text" value={values.from} onChange={handleChange} />
      </div>

      <div className="field">
        <label htmlFor="to">To</label>
        <input id="to" name="to" type="text" value={values.to} onChange={handleChange} />
      </div>

      <div className="field">
        <label htmlFor="departDate">Departing date</label>
        <input id="departDate" name="departDate" type="date" value={values.departDate} onChange={handleChange} />
      </div>

      <div className="field">
        <label htmlFor="returnDate">Return date (optional)</label>
        <input id="returnDate" name="returnDate" type="date" value={values.returnDate} onChange={handleChange} />
      </div>

      <div className="field">
        <label htmlFor="travellers">Travellers</label>
        <input id="travellers" name="travellers" type="number" value={values.travellers} onChange={handleChange} />
      </div>

      <div className="field">
        <label htmlFor="cabinClass">Cabin class</label>
        <select id="cabinClass" name="cabinClass" value={values.cabinClass} onChange={handleChange}>
          {CABIN_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" disabled={searching}>
        {searching ? 'Searching…' : 'Search flights'}
      </button>
    </form>
  )
}

export default SearchForm
