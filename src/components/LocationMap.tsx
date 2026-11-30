import { useMemo } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Polyline, TileLayer, useMapEvents } from 'react-leaflet'
import type { Place } from '../types'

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

  return (
    <div className="map-frame">
      <MapContainer center={[40.8518, 14.2681]} zoom={12} scrollWheelZoom className="route-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapPicker onMapPick={onMapPick} />
        {origin && <Marker position={[origin.lat, origin.lon]} icon={originIcon} />}
        {destination && <Marker position={[destination.lat, destination.lon]} icon={destinationIcon} />}
        {route && route.length > 1 && <Polyline positions={route} pathOptions={{ color: '#246bfd', weight: 5, opacity: 0.86 }} />}
      </MapContainer>
      <div className="map-caption"><span className="map-legend blue-dot" /> Partenza <span className="map-legend green-dot" /> Arrivo</div>
    </div>
  )
}
