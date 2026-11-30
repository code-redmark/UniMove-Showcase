export interface User {
  id: string
  firstName: string
  lastName: string
  city: string
  campus: string
  avatarColor: string
  points: number
  totalKm: number
  co2SavedKg: number
  ridesOffered: number
  ridesJoined: number
  createdAt: string
}

export interface Ride {
  id: string
  driverId: string
  origin: string
  destination: string
  distanceKm: number
  durationMinutes: number
  availableSeats: number
  occupiedSeats: number
  date: string
  passengers: string[]
  vehicleType: string
  time: string
}

export interface RouteRecord {
  id: string
  origin: string
  destination: string
  distanceKm: number
  durationMinutes: number
  date: string
  userId: string
}

export interface Place {
  name: string
  lat: number
  lon: number
}

export interface RouteDetails {
  distanceKm: number
  durationMinutes: number
  coordinates: [number, number][]
  instructions: string[]
}

export interface AnalyticsData {
  monthlyRides: { month: string; rides: number; routes: number }[]
  campusDistribution: { name: string; value: number }[]
  transportDistribution: { name: string; value: number }[]
  impact: { month: string; co2: number }[]
}

export interface AppData {
  users: User[]
  activeUser: string
  rides: Ride[]
  routeHistory: RouteRecord[]
  routeFavorites: RouteRecord[]
  analytics: AnalyticsData
  settings: { distanceUnit: 'km'; notifications: boolean }
}
