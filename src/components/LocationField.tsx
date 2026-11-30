import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { searchPlaces } from '../services/routing'
import type { Place } from '../types'

interface LocationFieldProps {
  label: string
  value: string
  placeholder: string
  onChange: (value: string) => void
  onSelect: (place: Place) => void
}

export default function LocationField({ label, value, placeholder, onChange, onSelect }: LocationFieldProps) {
  const [results, setResults] = useState<Place[]>([])
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen || value.trim().length < 3) {
      setResults([])
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchPlaces(value, controller.signal).then(setResults).catch(() => {
        if (!controller.signal.aborted) setResults([])
      })
    }, 900)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [isOpen, value])

  return (
    <label className="field location-field">
      <span>{label}</span>
      <span className="input-icon"><MapPin size={16} /><input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
        placeholder={placeholder}
        autoComplete="off"
      /></span>
      {isOpen && results.length > 0 && (
        <div className="suggestions" role="listbox">
          {results.map((place) => (
            <button type="button" key={`${place.lat}-${place.lon}`} onMouseDown={() => onSelect(place)}>
              <MapPin size={15} /><span>{place.name}</span>
            </button>
          ))}
        </div>
      )}
    </label>
  )
}
