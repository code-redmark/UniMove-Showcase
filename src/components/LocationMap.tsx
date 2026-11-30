import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { Place } from '../types'
import 'leaflet/dist/leaflet.css'

interface LocationMapProps {
  origin?: Place | null
  destination?: Place | null
  route?: [number, number][]
  onMapPick?: (place: Place) => void
}

function MapPicker({ onMapPick }: { onMapPick?: LocationMapProps['onMapPick'] }) {
  useMapEvents({
    click(event) {
      onMapPick?.({ name: `${event.latlng.lat.toFixed(5)}, ${event.latlng.lng.toFixed(5)}`, lat: event.latlng.lat, lon: event.latlng.lng })
    },
  })
  return null
}

function RouteViewport({ points }: { points: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 15 })
    else if (points.length === 1) map.setView(points[0], 14)
  }, [map, points])
  return null
}

function marker(color: string) {
  return L.divIcon({
    className: 'map-pin-wrapper',
    html: `<span class="map-pin" style="--pin-color:${color}"></span>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

export default function LocationMap({ origin, destination, route, onMapPick }: LocationMapProps) {
  const originIcon = useMemo(() => marker('#246bfd'), [])
  const destinationIcon = useMemo(() => marker('#16a875'), [])
  const points = useMemo<[number, number][]>(() => route?.length
    ? route
    : [origin, destination].filter((place): place is Place => place !== null && place !== undefined).map((place) => [place.lat, place.lon]),
  [destination, origin, route])

  return (
    <div className="map-frame">
      <MapContainer center={[40.8518, 14.2681]} zoom={12} scrollWheelZoom className="route-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapPicker onMapPick={onMapPick} />
        <RouteViewport points={points} />
        {origin && <Marker position={[origin.lat, origin.lon]} icon={originIcon} />}
        {destination && <Marker position={[destination.lat, destination.lon]} icon={destinationIcon} />}
        {route && route.length > 1 && <Polyline positions={route} pathOptions={{ color: '#246bfd', weight: 5, opacity: 0.86 }} />}
      </MapContainer>
      <div className="map-caption"><span className="map-legend blue-dot" /> Partenza <span className="map-legend green-dot" /> Arrivo</div>
    </div>
  )
}
