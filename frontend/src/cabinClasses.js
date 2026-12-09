// The cabin classes, shared by the search form and the results list.
// `value` is what the backend uses; `label` is what people see.
// The first option, with an empty value, means "no cabin chosen".
export const CABIN_OPTIONS = [
  { value: '', label: 'Any cabin' },
  { value: 'economy', label: 'Economy' },
  { value: 'premium_economy', label: 'Premium economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First' },
]
