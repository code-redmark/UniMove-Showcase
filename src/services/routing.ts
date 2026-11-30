import type { Place, RouteDetails } from '../types'

const ORS_API_KEY = import.meta.env.VITE_ORS_API_KEY

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  if (query.trim().length < 3) return []
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: '5',
    countrycodes: 'it',
    viewbox: '13.5,41.1,14.6,40.5',
    bounded: '0',
  })
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) throw new Error('Ricerca località non disponibile.')
  const results = (await response.json()) as { display_name: string; lat: string; lon: string }[]
  return results.map((item) => ({
    name: item.display_name.split(',').slice(0, 3).join(','),
    lat: Number(item.lat),
    lon: Number(item.lon),
  }))
}

export async function reverseGeocode(lat: number, lon: number): Promise<Place> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon), format: 'jsonv2' })
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error('Non riesco a identificare la tua posizione.')
  const result = (await response.json()) as { display_name: string }
  return { name: result.display_name.split(',').slice(0, 3).join(','), lat, lon }
}

export async function geocodePlace(name: string): Promise<Place> {
  const places = await searchPlaces(name)
  if (places[0]) return places[0]
  throw new Error(`Non trovo “${name}”. Prova con un indirizzo o una città più precisa.`)
}

async function openRouteService(origin: Place, destination: Place): Promise<RouteDetails> {
  const response = await fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
    method: 'POST',
    headers: { Authorization: ORS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      coordinates: [[origin.lon, origin.lat], [destination.lon, destination.lat]],
      instructions: true,
    }),
  })
  if (!response.ok) throw new Error('OpenRouteService non disponibile.')
  const data = (await response.json()) as {
    features: [{
      geometry: { coordinates: [number, number][] }
      properties: { summary: { distance: number; duration: number }; segments: { steps: { instruction: string }[] }[] }
    }]
  }
  const feature = data.features[0]
  if (!feature) throw new Error('Nessun percorso trovato tra queste località.')
  return {
    distanceKm: feature.properties.summary.distance / 1000,
    durationMinutes: feature.properties.summary.duration / 60,
    coordinates: feature.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    instructions: feature.properties.segments.flatMap((segment) => segment.steps.map((step) => step.instruction)),
  }
}

async function osrmRoute(origin: Place, destination: Place): Promise<RouteDetails> {
  const coordinates = `${origin.lon},${origin.lat};${destination.lon},${destination.lat}`
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=true`)
  if (!response.ok) throw new Error('Servizio di navigazione non disponibile.')
  const data = (await response.json()) as {
    routes: [{
      distance: number
      duration: number
      geometry: { coordinates: [number, number][] }
      legs: { steps: { name: string; maneuver: { type: string; modifier?: string } }[] }[]
    }]
  }
  const route = data.routes[0]
  if (!route) throw new Error('Nessun percorso trovato tra queste località.')
  return {
    distanceKm: route.distance / 1000,
    durationMinutes: route.duration / 60,
    coordinates: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    instructions: route.legs.flatMap((leg) =>
      leg.steps.map((step) => [step.maneuver.type, step.maneuver.modifier, step.name].filter(Boolean).join(' ')),
    ),
  }
}

export async function calculateRoute(origin: Place, destination: Place): Promise<RouteDetails> {
  if (ORS_API_KEY) {
    try {
      return await openRouteService(origin, destination)
    } catch {
      return osrmRoute(origin, destination)
    }
  }
  return osrmRoute(origin, destination)
}
