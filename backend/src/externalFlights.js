import crypto from 'node:crypto';

// A pretend external flight API. In a real app this would call another company's
// service over the internet. Here it returns fixed sample data, so no key is needed.

const SEED_FLIGHTS = [
  { airline: 'Skyways', from: 'London', to: 'Paris', departDate: '2027-01-15', returnDate: '2027-01-20', departTime: '08:30', arriveTime: '10:45', durationMinutes: 75, cabinClass: 'economy', price: 89, seatsAvailable: 12 },
  { airline: 'Skyways', from: 'London', to: 'Paris', departDate: '2027-01-15', returnDate: null, departTime: '17:10', arriveTime: '19:20', durationMinutes: 70, cabinClass: 'premium_economy', price: 149, seatsAvailable: 6 },
  { airline: 'Atlantic Air', from: 'New York', to: 'Chicago', departDate: '2027-02-03', returnDate: '2027-02-10', departTime: '07:00', arriveTime: '08:55', durationMinutes: 115, cabinClass: 'business', price: 420, seatsAvailable: 4 },
  { airline: 'Atlantic Air', from: 'New York', to: 'Chicago', departDate: '2027-02-03', returnDate: '2027-02-10', departTime: '13:40', arriveTime: '15:30', durationMinutes: 110, cabinClass: 'first', price: 890, seatsAvailable: 2 },
  { airline: 'Pacific Wings', from: 'Tokyo', to: 'Osaka', departDate: '2027-03-12', returnDate: null, departTime: '09:15', arriveTime: '10:20', durationMinutes: 65, cabinClass: 'economy', price: 75, seatsAvailable: 30 },

  // More sample flights, to search freely. Arrival time = departure time + duration (time zones ignored).
  // Flight 24 is sold out (0 seats), to test the travellers filter.
  { airline: 'Euro Jet', from: 'London', to: 'Amsterdam', departDate: '2027-01-18', returnDate: '2027-01-22', departTime: '06:45', arriveTime: '08:00', durationMinutes: 75, cabinClass: 'economy', price: 64, seatsAvailable: 25 },
  { airline: 'Euro Jet', from: 'London', to: 'Amsterdam', departDate: '2027-01-18', returnDate: null, departTime: '12:30', arriveTime: '13:45', durationMinutes: 75, cabinClass: 'premium_economy', price: 118, seatsAvailable: 9 },
  { airline: 'Skyways', from: 'London', to: 'Madrid', departDate: '2027-01-20', returnDate: '2027-01-27', departTime: '09:00', arriveTime: '11:25', durationMinutes: 145, cabinClass: 'economy', price: 112, seatsAvailable: 18 },
  { airline: 'Skyways', from: 'London', to: 'Madrid', departDate: '2027-01-20', returnDate: '2027-01-27', departTime: '15:20', arriveTime: '17:50', durationMinutes: 150, cabinClass: 'business', price: 389, seatsAvailable: 5 },
  { airline: 'Iberia Link', from: 'Madrid', to: 'Lisbon', departDate: '2027-01-22', returnDate: null, departTime: '07:30', arriveTime: '08:35', durationMinutes: 65, cabinClass: 'economy', price: 58, seatsAvailable: 40 },
  { airline: 'Iberia Link', from: 'Madrid', to: 'Lisbon', departDate: '2027-01-22', returnDate: '2027-01-29', departTime: '18:10', arriveTime: '19:15', durationMinutes: 65, cabinClass: 'premium_economy', price: 97, seatsAvailable: 11 },
  { airline: 'Alpine Airways', from: 'Paris', to: 'Rome', departDate: '2027-01-25', returnDate: '2027-02-01', departTime: '10:15', arriveTime: '12:15', durationMinutes: 120, cabinClass: 'economy', price: 94, seatsAvailable: 22 },
  { airline: 'Alpine Airways', from: 'Paris', to: 'Rome', departDate: '2027-01-25', returnDate: '2027-02-01', departTime: '16:40', arriveTime: '18:45', durationMinutes: 125, cabinClass: 'business', price: 340, seatsAvailable: 6 },
  { airline: 'Alpine Airways', from: 'Paris', to: 'Rome', departDate: '2027-01-25', returnDate: null, departTime: '20:05', arriveTime: '22:10', durationMinutes: 125, cabinClass: 'first', price: 720, seatsAvailable: 2 },
  { airline: 'Nordic Air', from: 'Amsterdam', to: 'Copenhagen', departDate: '2027-01-28', returnDate: '2027-02-02', departTime: '08:00', arriveTime: '09:25', durationMinutes: 85, cabinClass: 'economy', price: 79, seatsAvailable: 27 },
  { airline: 'Nordic Air', from: 'Amsterdam', to: 'Copenhagen', departDate: '2027-01-28', returnDate: null, departTime: '14:15', arriveTime: '15:40', durationMinutes: 85, cabinClass: 'premium_economy', price: 131, seatsAvailable: 8 },
  { airline: 'Celtic Air', from: 'Dublin', to: 'London', departDate: '2027-02-01', returnDate: '2027-02-05', departTime: '06:30', arriveTime: '07:45', durationMinutes: 75, cabinClass: 'economy', price: 49, seatsAvailable: 35 },
  { airline: 'Celtic Air', from: 'Dublin', to: 'London', departDate: '2027-02-01', returnDate: '2027-02-05', departTime: '11:00', arriveTime: '12:15', durationMinutes: 75, cabinClass: 'economy', price: 55, seatsAvailable: 3 },
  { airline: 'Celtic Air', from: 'Dublin', to: 'Paris', departDate: '2027-02-02', returnDate: '2027-02-09', departTime: '09:45', arriveTime: '12:20', durationMinutes: 155, cabinClass: 'economy', price: 101, seatsAvailable: 16 },
  { airline: 'Celtic Air', from: 'Dublin', to: 'Paris', departDate: '2027-02-02', returnDate: null, departTime: '17:30', arriveTime: '20:05', durationMinutes: 155, cabinClass: 'premium_economy', price: 164, seatsAvailable: 7 },
  { airline: 'Euro Jet', from: 'Berlin', to: 'Vienna', departDate: '2027-02-04', returnDate: '2027-02-08', departTime: '07:10', arriveTime: '08:30', durationMinutes: 80, cabinClass: 'economy', price: 69, seatsAvailable: 30 },
  { airline: 'Euro Jet', from: 'Berlin', to: 'Vienna', departDate: '2027-02-04', returnDate: null, departTime: '13:25', arriveTime: '14:50', durationMinutes: 85, cabinClass: 'business', price: 255, seatsAvailable: 4 },
  { airline: 'Alpine Airways', from: 'Zurich', to: 'Prague', departDate: '2027-02-06', returnDate: '2027-02-10', departTime: '10:00', arriveTime: '11:25', durationMinutes: 85, cabinClass: 'economy', price: 88, seatsAvailable: 21 },
  { airline: 'Alpine Airways', from: 'Zurich', to: 'Prague', departDate: '2027-02-06', returnDate: '2027-02-10', departTime: '19:00', arriveTime: '20:25', durationMinutes: 85, cabinClass: 'premium_economy', price: 142, seatsAvailable: 0 },
  { airline: 'Aegean Sun', from: 'Rome', to: 'Athens', departDate: '2027-02-08', returnDate: '2027-02-15', departTime: '08:20', arriveTime: '11:05', durationMinutes: 165, cabinClass: 'economy', price: 117, seatsAvailable: 24 },
  { airline: 'Aegean Sun', from: 'Rome', to: 'Athens', departDate: '2027-02-08', returnDate: null, departTime: '14:50', arriveTime: '17:35', durationMinutes: 165, cabinClass: 'business', price: 410, seatsAvailable: 6 },
  { airline: 'Aegean Sun', from: 'Rome', to: 'Athens', departDate: '2027-02-08', returnDate: '2027-02-15', departTime: '21:10', arriveTime: '23:55', durationMinutes: 165, cabinClass: 'first', price: 860, seatsAvailable: 2 },
  { airline: 'Iberia Link', from: 'Barcelona', to: 'Milan', departDate: '2027-02-10', returnDate: '2027-02-14', departTime: '07:55', arriveTime: '09:40', durationMinutes: 105, cabinClass: 'economy', price: 83, seatsAvailable: 28 },
  { airline: 'Iberia Link', from: 'Barcelona', to: 'Milan', departDate: '2027-02-10', returnDate: null, departTime: '16:05', arriveTime: '17:50', durationMinutes: 105, cabinClass: 'premium_economy', price: 139, seatsAvailable: 10 },
  { airline: 'Skyways', from: 'London', to: 'Paris', departDate: '2027-02-12', returnDate: '2027-02-16', departTime: '07:00', arriveTime: '08:15', durationMinutes: 75, cabinClass: 'economy', price: 79, seatsAvailable: 20 },
  { airline: 'Skyways', from: 'London', to: 'Paris', departDate: '2027-02-12', returnDate: '2027-02-16', departTime: '18:30', arriveTime: '19:45', durationMinutes: 75, cabinClass: 'business', price: 310, seatsAvailable: 5 },
  { airline: 'Atlantic Air', from: 'London', to: 'New York', departDate: '2027-02-14', returnDate: '2027-02-21', departTime: '10:30', arriveTime: '18:30', durationMinutes: 480, cabinClass: 'economy', price: 389, seatsAvailable: 33 },
  { airline: 'Atlantic Air', from: 'London', to: 'New York', departDate: '2027-02-14', returnDate: '2027-02-21', departTime: '13:15', arriveTime: '21:10', durationMinutes: 475, cabinClass: 'premium_economy', price: 640, seatsAvailable: 12 },
  { airline: 'Atlantic Air', from: 'London', to: 'New York', departDate: '2027-02-14', returnDate: null, departTime: '09:00', arriveTime: '17:10', durationMinutes: 490, cabinClass: 'business', price: 2150, seatsAvailable: 6 },
  { airline: 'Atlantic Air', from: 'London', to: 'New York', departDate: '2027-02-14', returnDate: '2027-02-21', departTime: '11:40', arriveTime: '19:45', durationMinutes: 485, cabinClass: 'first', price: 4390, seatsAvailable: 2 },
  { airline: 'Atlantic Air', from: 'New York', to: 'Chicago', departDate: '2027-02-03', returnDate: '2027-02-10', departTime: '18:20', arriveTime: '20:20', durationMinutes: 120, cabinClass: 'economy', price: 139, seatsAvailable: 26 },
  { airline: 'Atlantic Air', from: 'New York', to: 'Chicago', departDate: '2027-02-05', returnDate: null, departTime: '09:00', arriveTime: '10:55', durationMinutes: 115, cabinClass: 'premium_economy', price: 249, seatsAvailable: 9 },
  { airline: 'Pacific Wings', from: 'Tokyo', to: 'Osaka', departDate: '2027-03-12', returnDate: '2027-03-15', departTime: '18:40', arriveTime: '19:45', durationMinutes: 65, cabinClass: 'economy', price: 82, seatsAvailable: 22 },
  { airline: 'Pacific Wings', from: 'Tokyo', to: 'Osaka', departDate: '2027-03-14', returnDate: null, departTime: '08:05', arriveTime: '09:15', durationMinutes: 70, cabinClass: 'business', price: 190, seatsAvailable: 7 },
  { airline: 'Pacific Wings', from: 'Tokyo', to: 'Osaka', departDate: '2027-03-14', returnDate: '2027-03-20', departTime: '12:00', arriveTime: '13:05', durationMinutes: 65, cabinClass: 'first', price: 340, seatsAvailable: 3 },
  { airline: 'Gulf Crown', from: 'Paris', to: 'Dubai', departDate: '2027-03-01', returnDate: '2027-03-10', departTime: '09:30', arriveTime: '16:10', durationMinutes: 400, cabinClass: 'economy', price: 489, seatsAvailable: 31 },
  { airline: 'Gulf Crown', from: 'Paris', to: 'Dubai', departDate: '2027-03-01', returnDate: '2027-03-10', departTime: '11:15', arriveTime: '18:00', durationMinutes: 405, cabinClass: 'premium_economy', price: 790, seatsAvailable: 10 },
  { airline: 'Gulf Crown', from: 'Paris', to: 'Dubai', departDate: '2027-03-01', returnDate: null, departTime: '08:00', arriveTime: '14:35', durationMinutes: 395, cabinClass: 'business', price: 2480, seatsAvailable: 5 },
  { airline: 'Gulf Crown', from: 'Paris', to: 'Dubai', departDate: '2027-03-01', returnDate: '2027-03-10', departTime: '10:20', arriveTime: '17:00', durationMinutes: 400, cabinClass: 'first', price: 4950, seatsAvailable: 2 },
  { airline: 'Gulf Crown', from: 'Dubai', to: 'Singapore', departDate: '2027-03-18', returnDate: '2027-03-28', departTime: '08:30', arriveTime: '15:50', durationMinutes: 440, cabinClass: 'economy', price: 512, seatsAvailable: 29 },
  { airline: 'Gulf Crown', from: 'Dubai', to: 'Singapore', departDate: '2027-03-18', returnDate: null, departTime: '10:10', arriveTime: '17:25', durationMinutes: 435, cabinClass: 'business', price: 2290, seatsAvailable: 4 },
  { airline: 'Skyways', from: 'London', to: 'Paris', departDate: '2027-03-20', returnDate: '2027-03-24', departTime: '12:10', arriveTime: '13:25', durationMinutes: 75, cabinClass: 'economy', price: 92, seatsAvailable: 14 },
  { airline: 'Euro Jet', from: 'London', to: 'Amsterdam', departDate: '2027-03-22', returnDate: '2027-03-25', departTime: '17:05', arriveTime: '18:20', durationMinutes: 75, cabinClass: 'economy', price: 71, seatsAvailable: 1 },
  { airline: 'Celtic Air', from: 'Dublin', to: 'London', departDate: '2027-03-26', returnDate: null, departTime: '19:20', arriveTime: '20:35', durationMinutes: 75, cabinClass: 'premium_economy', price: 112, seatsAvailable: 8 },
  { airline: 'Iberia Link', from: 'Lisbon', to: 'Dublin', departDate: '2027-04-02', returnDate: '2027-04-09', departTime: '11:30', arriveTime: '14:25', durationMinutes: 175, cabinClass: 'economy', price: 133, seatsAvailable: 19 },
];

// Each flight gets a random id once, when this file loads.
const FLIGHTS = SEED_FLIGHTS.map((flight) => ({ id: crypto.randomUUID(), ...flight }));

// Tests switch this on to make the service fail, so the error path can be checked.
let shouldFail = false;

export function setFailureMode(on) {
  shouldFail = on;
}

// Text comparison that ignores capital letters, so 'london' matches 'London'.
function sameText(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}

// Returns true only if the flight matches every search value that was given.
// A missing or empty search value (undefined or '') is ignored.
// `const { from, to } = query` is destructuring: it pulls named fields out of an object.
function matches(flight, query) {
  const { from, to, departDate, returnDate, travellers, cabinClass } = query;

  if (from && !sameText(flight.from, from)) return false;
  if (to && !sameText(flight.to, to)) return false;
  if (departDate && flight.departDate !== departDate) return false;
  if (returnDate && flight.returnDate !== returnDate) return false;
  // Query values arrive as text, so travellers is converted to a number first.
  if (travellers && Number(travellers) > flight.seatsAvailable) return false;
  if (cabinClass && flight.cabinClass !== cabinClass) return false;

  return true;
}

// Returns the flights that match the search. `async` means it returns a promise,
// like a real network call would.
export async function searchFlights(query = {}) {
  if (shouldFail) {
    throw new Error('External flight service is unavailable');
  }
  // filter keeps the flights for which matches() returns true.
  // structuredClone returns copies, so callers can't change the sample data.
  return structuredClone(FLIGHTS.filter((flight) => matches(flight, query)));
}
