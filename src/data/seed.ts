import type { AnalyticsData, Ride, RouteRecord, User } from '../types'

const names = [
  ['Giulia', 'Rossi', 'blu'], ['Marco', 'Esposito', 'green'], ['Sara', 'Romano', 'violet'],
  ['Luca', 'Ricci', 'amber'], ['Elena', 'Marino', 'rose'], ['Andrea', 'Greco', 'teal'],
  ['Chiara', 'Bruno', 'blue'], ['Matteo', 'Gallo', 'orange'], ['Francesca', 'Conti', 'pink'],
  ['Davide', 'De Luca', 'indigo'],
] as const

const campuses = ['Centro Direzionale', 'Via Acton', 'Villa Doria', 'Centro Direzionale', 'Via Medina']
const colors: Record<string, string> = {
  blu: '#2563eb', green: '#16a875', violet: '#8b5cf6', amber: '#d97706', rose: '#e11d48',
  teal: '#0f9f92', blue: '#0284c7', orange: '#ea580c', pink: '#db2777', indigo: '#4f46e5',
}

export const seedUsers: User[] = names.map(([firstName, lastName, color], index) => ({
  id: `student-${index + 1}`,
  firstName,
  lastName,
  city: 'Napoli',
  campus: campuses[index % campuses.length],
  avatarColor: colors[color],
  points: [840, 620, 510, 420, 355, 290, 240, 180, 125, 90][index],
  totalKm: [286, 214, 190, 155, 141, 118, 94, 72, 48, 36][index],
  co2SavedKg: [34.3, 25.7, 22.8, 18.6, 16.9, 14.2, 11.3, 8.6, 5.8, 4.3][index],
  ridesOffered: index < 5 ? 2 + (index % 3) : index % 2,
  ridesJoined: 4 + (index % 5),
  createdAt: new Date(Date.now() - index * 86400000 * 12).toISOString(),
}))

const dateFor = (days: number, hour: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

const rideSeeds = [
  ['Vomero', 'Centro Direzionale', 6.8, 22, 2, 2],
  ['Pozzuoli', 'Via Acton', 14.2, 34, 3, 1],
  ['Fuorigrotta', 'Centro Direzionale', 9.5, 28, 1, 3],
  ['Arenella', 'Via Medina', 5.6, 19, 2, 1],
  ['Portici', 'Centro Direzionale', 11.8, 31, 3, 2],
  ['Chiaia', 'Via Acton', 3.2, 14, 2, 0],
  ['Caserta', 'Centro Direzionale', 31.4, 48, 3, 2],
  ['Piazza Garibaldi', 'Villa Doria', 8.1, 24, 1, 2],
  ['Bagnoli', 'Via Medina', 10.6, 29, 2, 1],
  ['Ercolano', 'Centro Direzionale', 12.4, 33, 3, 1],
  ['Vomero', 'Villa Doria', 7.3, 23, 2, 1],
  ['Aversa', 'Via Acton', 18.2, 39, 3, 2],
  ['Materdei', 'Centro Direzionale', 4.9, 18, 1, 1],
  ['San Giorgio a Cremano', 'Via Medina', 10.2, 28, 2, 0],
  ['Pianura', 'Centro Direzionale', 12.8, 35, 3, 2],
] as const

export const seedRides: Ride[] = rideSeeds.map((ride, index) => ({
  id: `ride-${index + 1}`,
  driverId: seedUsers[(index + 1) % seedUsers.length].id,
  origin: ride[0],
  destination: ride[1],
  distanceKm: ride[2],
  durationMinutes: ride[3],
  availableSeats: ride[4],
  occupiedSeats: ride[5],
  date: dateFor(index % 5, 7 + (index % 5)),
  passengers: [],
  vehicleType: index % 3 === 0 ? 'Ibrida' : 'Elettrica',
  time: `${String(7 + (index % 5)).padStart(2, '0')}:30`,
}))

const routeHistorySeed = [
  ['Vomero', 'Centro Direzionale', 6.8, 22],
  ['Pozzuoli', 'Via Acton', 14.2, 34],
  ['Chiaia', 'Villa Doria', 3.2, 14],
  ['Fuorigrotta', 'Centro Direzionale', 9.5, 28],
  ['Arenella', 'Via Medina', 5.6, 19],
  ['Portici', 'Centro Direzionale', 11.8, 31],
  ['Vomero', 'Via Acton', 7.3, 23],
  ['Piazza Garibaldi', 'Villa Doria', 8.1, 24],
  ['Bagnoli', 'Via Medina', 10.6, 29],
  ['Ercolano', 'Centro Direzionale', 12.4, 33],
  ['Aversa', 'Via Acton', 18.2, 39],
  ['Materdei', 'Centro Direzionale', 4.9, 18],
] as const

export const seedRouteHistory: RouteRecord[] = routeHistorySeed.map((route, index) => {
  const date = new Date()
  date.setDate(date.getDate() - index * 2)
  return {
    id: `route-${index + 1}`,
    origin: route[0],
    destination: route[1],
    distanceKm: route[2],
    durationMinutes: route[3],
    date: date.toISOString(),
    userId: seedUsers[index % seedUsers.length].id,
  }
})

export const seedAnalytics: AnalyticsData = {
  monthlyRides: [
    { month: 'Gen', rides: 34, routes: 42 }, { month: 'Feb', rides: 48, routes: 57 },
    { month: 'Mar', rides: 62, routes: 71 }, { month: 'Apr', rides: 54, routes: 64 },
    { month: 'Mag', rides: 79, routes: 86 }, { month: 'Giu', rides: 92, routes: 104 },
    { month: 'Lug', rides: 68, routes: 75 }, { month: 'Ago', rides: 37, routes: 43 },
    { month: 'Set', rides: 86, routes: 95 }, { month: 'Ott', rides: 108, routes: 121 },
    { month: 'Nov', rides: 118, routes: 137 }, { month: 'Dic', rides: 75, routes: 83 },
  ],
  campusDistribution: [
    { name: 'Centro Direzionale', value: 38 }, { name: 'Via Acton', value: 27 },
    { name: 'Villa Doria', value: 18 }, { name: 'Via Medina', value: 17 },
  ],
  transportDistribution: [
    { name: 'Carpool', value: 44 }, { name: 'Walk', value: 26 },
    { name: 'Transit', value: 21 }, { name: 'Bike', value: 9 },
  ],
  impact: [
    { month: 'Gen', co2: 18 }, { month: 'Feb', co2: 26 }, { month: 'Mar', co2: 34 },
    { month: 'Apr', co2: 42 }, { month: 'Mag', co2: 57 }, { month: 'Giu', co2: 69 },
    { month: 'Lug', co2: 78 }, { month: 'Ago', co2: 83 }, { month: 'Set', co2: 97 },
    { month: 'Ott', co2: 116 }, { month: 'Nov', co2: 132 }, { month: 'Dic', co2: 148 },
  ],
}
