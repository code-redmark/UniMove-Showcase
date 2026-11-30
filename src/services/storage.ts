import { seedAnalytics, seedRides, seedRouteHistory, seedUsers } from '../data/seed'
import type { AppData } from '../types'

const STORAGE_KEYS = {
  users: 'users',
  activeUser: 'activeUser',
  rides: 'rides',
  routeHistory: 'routeHistory',
  routeFavorites: 'routeFavorites',
  analytics: 'analytics',
  settings: 'settings',
} as const

const read = <T>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

export function loadAppData(): AppData {
  const users = read(STORAGE_KEYS.users, seedUsers)
  if (!localStorage.getItem(STORAGE_KEYS.users)) {
    const initialData: AppData = {
      users,
      activeUser: users[0]?.id ?? '',
      rides: seedRides,
      routeHistory: seedRouteHistory,
      routeFavorites: [],
      analytics: seedAnalytics,
      settings: { distanceUnit: 'km', notifications: true },
    }
    saveAppData(initialData)
  }

  const storedUsers = read(STORAGE_KEYS.users, seedUsers)
  const activeUser = read(STORAGE_KEYS.activeUser, storedUsers[0]?.id ?? '')
  return {
    users: storedUsers.length ? storedUsers : seedUsers,
    activeUser: storedUsers.some((user) => user.id === activeUser)
      ? activeUser
      : (storedUsers[0]?.id ?? ''),
    rides: read(STORAGE_KEYS.rides, seedRides),
    routeHistory: read(STORAGE_KEYS.routeHistory, []),
    routeFavorites: read(STORAGE_KEYS.routeFavorites, []),
    analytics: read(STORAGE_KEYS.analytics, seedAnalytics),
    settings: read(STORAGE_KEYS.settings, { distanceUnit: 'km', notifications: true }),
  }
}

export function saveAppData(data: AppData): void {
  for (const key of Object.keys(STORAGE_KEYS) as (keyof AppData)[]) {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(data[key]))
  }
}
