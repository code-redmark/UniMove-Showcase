import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ArrowRight, ArrowUpRight, Bell, Bike, CarFront, Check,
  ChevronDown, Clock3, Compass, Gift, Leaf, Map, MapPin, Menu, Plus, Route as RouteIcon,
  Search, Sparkles, Sprout, Trophy, UsersRound, Wallet, X, Zap,
} from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import LocationField from './components/LocationField'
import LocationMap from './components/LocationMap'
import { calculateRoute, geocodePlace, reverseGeocode } from './services/routing'
import { loadAppData, saveAppData } from './services/storage'
import { CO2_CAR_PER_KM, CO2_TRANSIT_PER_KM } from './utils/sustainability'
import type { AppData, Place, Ride, RouteDetails, RouteRecord, User } from './types'
import './App.css'

const navigation = [
  { title: 'Panoramica', path: '/', icon: Compass },
  { title: 'Pianifica percorso', path: '/route-planner', icon: Map },
  { title: 'Carpooling', path: '/carpooling', icon: CarFront },
  { title: 'Utenti', path: '/users', icon: UsersRound },
  { title: 'Premi', path: '/rewards', icon: Gift },
  { title: 'Analytics', path: '/analytics', icon: Zap },
  { title: 'Il progetto', path: '/about', icon: Leaf },
]

const chartColors = ['#246bfd', '#16a875', '#ffb547', '#8e75ff']
const formatNumber = (value: number) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(value)
const formatDate = (date: string) => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' }).format(new Date(date))
const initials = (user: User) => `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`
const displayName = (user: User) => `${user.firstName} ${user.lastName}`
const arrivalTime = (time: string, durationMinutes: number) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const totalMinutes = Math.round(hours * 60 + minutes + durationMinutes) % (24 * 60)
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`
}

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppShell />
    </BrowserRouter>
  )
}

function AppShell() {
  const [data, setData] = useState<AppData>(loadAppData)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const activeUser = data.users.find((user) => user.id === data.activeUser) ?? data.users[0]
  const pageTitle = navigation.find((item) => item.path === location.pathname)?.title ??
    (location.pathname === '/carpooling/create' ? 'Offri un passaggio' : 'UniMove')

  useEffect(() => saveAppData(data), [data])

  function saveRoute(record: RouteRecord, mode: 'fastest' | 'cheapest' | 'greenest') {
    setData((current) => ({
      ...current,
      routeHistory: [record, ...current.routeHistory],
      routeFavorites: current.routeFavorites.some((item) => item.origin === record.origin && item.destination === record.destination)
        ? current.routeFavorites
        : [record, ...current.routeFavorites],
      analytics: {
        ...current.analytics,
        monthlyRides: current.analytics.monthlyRides.map((month, index) => index === new Date().getMonth() ? { ...month, routes: month.routes + 1 } : month),
      },
      users: current.users.map((user) => user.id === record.userId
        ? {
          ...user,
          points: user.points + 10 + Math.round(record.distanceKm) + (mode === 'greenest' ? 25 : 0),
          totalKm: user.totalKm + record.distanceKm,
          co2SavedKg: user.co2SavedKg + record.distanceKm * (mode === 'greenest' ? CO2_CAR_PER_KM : mode === 'cheapest' ? CO2_CAR_PER_KM - CO2_TRANSIT_PER_KM : 0),
        }
        : user),
    }))
  }

  function joinRide(rideId: string) {
    if (!activeUser) return
    setData((current) => {
      const selectedRide = current.rides.find((ride) => ride.id === rideId)
      if (!selectedRide || selectedRide.availableSeats < 1 || selectedRide.driverId === activeUser.id || selectedRide.passengers.includes(activeUser.id)) return current
      return {
        ...current,
        rides: current.rides.map((ride) => ride.id === rideId
          ? { ...ride, availableSeats: ride.availableSeats - 1, occupiedSeats: ride.occupiedSeats + 1, passengers: [...ride.passengers, activeUser.id] }
          : ride),
        analytics: {
          ...current.analytics,
          monthlyRides: current.analytics.monthlyRides.map((month, index) => index === new Date().getMonth() ? { ...month, rides: month.rides + 1 } : month),
        },
        users: current.users.map((user) => user.id === activeUser.id
          ? {
            ...user,
            ridesJoined: user.ridesJoined + 1,
            points: user.points + 50 + Math.round(selectedRide.distanceKm),
            totalKm: user.totalKm + selectedRide.distanceKm,
            co2SavedKg: user.co2SavedKg + selectedRide.distanceKm * CO2_CAR_PER_KM,
          }
          : user),
      }
    })
  }

  function offerRide(ride: Ride) {
    setData((current) => ({
      ...current,
      rides: [ride, ...current.rides],
      analytics: {
        ...current.analytics,
        monthlyRides: current.analytics.monthlyRides.map((month, index) => index === new Date().getMonth() ? { ...month, rides: month.rides + 1 } : month),
      },
      users: current.users.map((user) => user.id === ride.driverId
        ? { ...user, ridesOffered: user.ridesOffered + 1, points: user.points + 75 }
        : user),
    }))
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <Link to="/" className="brand" onClick={() => setSidebarOpen(false)}>
          <span className="brand-mark"><img src={`${import.meta.env.BASE_URL}unimove-icon.png`} alt="" /></span>
          <span><b>unimove</b><small>PARTHENOPE</small></span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Navigazione principale">
          {navigation.map(({ title, path, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={19} strokeWidth={1.8} /><span>{title}</span>
              {path === '/rewards' && activeUser && <i className="nav-indicator" />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Sprout size={18} /></span>
            <b>Piccoli gesti, grande impatto.</b>
            <p>Ogni viaggio condiviso rende Napoli più leggera.</p>
            <Link to="/about">Scopri di più <ArrowRight size={13} /></Link>
          </div>
          <div className="sidebar-foot"><span className="online-dot" /> Piattaforma demo <span>v1.0</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Apri navigazione" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>UniMove</span><span className="crumb-slash">/</span><b>{pageTitle}</b></div>
          <div className="topbar-actions">
            <span className="semester-tag"><span /> A.A. {new Date().getFullYear()}/{String(new Date().getFullYear() + 1).slice(-2)}</span>
            <button className="icon-button notification-button" aria-label="Notifiche"><Bell size={18} /><i /></button>
            {activeUser && (
              <label className="user-switch">
                <span className="avatar small-avatar" style={{ backgroundColor: activeUser.avatarColor }}>{initials(activeUser)}</span>
                <select aria-label="Studente attivo" value={activeUser.id} onChange={(event) => setData((current) => ({ ...current, activeUser: event.target.value }))}>
                  {data.users.map((user) => <option value={user.id} key={user.id}>{user.firstName} {user.lastName}</option>)}
                </select>
                <ChevronDown size={14} />
              </label>
            )}
          </div>
        </header>

        <section className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard data={data} user={activeUser} />} />
            <Route path="/route-planner" element={<RoutePlanner data={data} user={activeUser} onSave={saveRoute} />} />
            <Route path="/carpooling" element={<CarpoolPage data={data} user={activeUser} onJoin={joinRide} />} />
            <Route path="/carpooling/create" element={<CreateRidePage user={activeUser} onOffer={offerRide} />} />
            <Route path="/users" element={<UsersPage data={data} setData={setData} />} />
            <Route path="/rewards" element={<RewardsPage user={activeUser} />} />
            <Route path="/analytics" element={<AnalyticsPage data={data} />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </section>
      </main>
      {sidebarOpen && <button className="sidebar-scrim" aria-label="Chiudi navigazione" onClick={() => setSidebarOpen(false)} />}
      <nav className="mobile-nav" aria-label="Navigazione mobile">
        {navigation.slice(0, 5).map(({ path, title, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
            <Icon size={20} /><span>{title === 'Pianifica percorso' ? 'Percorsi' : title === 'Panoramica' ? 'Home' : title}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: ReactNode; description?: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

function Avatar({ user, size = 'normal' }: { user?: User; size?: 'normal' | 'small' }) {
  if (!user) return <span className={`avatar ${size === 'small' ? 'small-avatar' : ''}`}>?</span>
  return <span className={`avatar ${size === 'small' ? 'small-avatar' : ''}`} style={{ backgroundColor: user.avatarColor }}>{initials(user)}</span>
}

function StatCard({ icon: Icon, label, value, suffix, trend, tone }: {
  icon: typeof UsersRound; label: string; value: string; suffix?: string; trend?: string; tone: string
}) {
  return (
    <article className="stat-card">
      <span className={`stat-icon ${tone}`}><Icon size={19} /></span>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}<small>{suffix}</small></div>
      {trend && <div className="stat-trend"><ArrowUpRight size={14} /> {trend}</div>}
    </article>
  )
}

function Dashboard({ data, user }: { data: AppData; user?: User }) {
  const totalKm = data.users.reduce((total, item) => total + item.totalKm, 0)
  const savedCo2 = data.users.reduce((total, item) => total + item.co2SavedKg, 0)
  const points = data.users.reduce((total, item) => total + item.points, 0)
  const stats = [
    { icon: UsersRound, label: 'Studenti attivi', value: formatNumber(data.users.length), trend: '+12% questo mese', tone: 'blue' },
    { icon: Map, label: 'Percorsi pianificati', value: formatNumber(data.routeHistory.length), trend: '+8% questo mese', tone: 'violet' },
    { icon: CarFront, label: 'Passaggi condivisi', value: formatNumber(data.rides.length), trend: 'in tutta la community', tone: 'orange' },
    { icon: MapPin, label: 'Chilometri sostenibili', value: formatNumber(totalKm), suffix: 'km', tone: 'green' },
    { icon: Leaf, label: 'CO₂ risparmiata', value: savedCo2.toFixed(1), suffix: 'kg', trend: 'rispetto al viaggio singolo', tone: 'mint' },
    { icon: Gift, label: 'Eco-punti generati', value: formatNumber(points), trend: 'pronti per i tuoi premi', tone: 'yellow' },
  ]
  const recent = data.routeHistory.slice(0, 4)

  return (
    <>
      <PageHeading eyebrow={new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())} title={<>Ciao, {user?.firstName ?? 'studente'} <span className="heading-wave">✦</span></>} description="La tua mobilità, un po’ più sostenibile ogni giorno." />
      <section className="hero-panel">
        <div className="hero-copy"><span className="hero-pill"><Sparkles size={13} /> IL TUO IMPATTO DI OGGI</span><h2>Un viaggio condiviso.<br /><span>Un futuro più leggero.</span></h2><p>Hai già risparmiato <b>{(user?.co2SavedKg ?? 0).toFixed(1)} kg di CO₂</b> con le tue scelte di mobilità.</p><Link className="button button-light" to="/route-planner">Pianifica un percorso <ArrowRight size={16} /></Link></div>
        <div className="hero-art" aria-hidden="true"><div className="hero-circle circle-one" /><div className="hero-circle circle-two" /><div className="hero-path"><span /><span /><span /></div><div className="hero-leaf"><Leaf size={72} /></div><div className="hero-route-label"><MapPin size={14} /> Napoli, Italia</div></div>
      </section>
      <div className="section-title-row"><div><h2>La community in numeri</h2><p>Un piccolo passo per ogni studente.</p></div><Link className="text-link" to="/analytics">Tutti gli analytics <ArrowRight size={15} /></Link></div>
      <div className="stats-grid">{stats.map((stat) => <StatCard key={stat.label} {...stat} />)}</div>
      <div className="dashboard-lower">
        <section className="card recent-card">
          <div className="card-heading"><div><h3>Attività recente</h3><p>I percorsi della community</p></div><Link className="icon-link" to="/route-planner" aria-label="Apri cronologia"><ArrowUpRight size={18} /></Link></div>
          <div className="activity-list">
            {recent.length ? recent.map((record, index) => {
              const profile = data.users.find((item) => item.id === record.userId)
              return <div className="activity-item" key={record.id}><Avatar user={profile} size="small" /><div className="activity-description"><b>{profile ? displayName(profile) : 'Studente'} ha pianificato un percorso</b><span>{record.origin} <ArrowRight size={12} /> {record.destination}</span></div><time>{formatDate(record.date)}</time>{index === 0 && <span className="activity-new">Nuovo</span>}</div>
            }) : <p className="empty-note">I tuoi percorsi salvati appariranno qui.</p>}
          </div>
        </section>
        <section className="card quick-card">
          <div className="card-heading"><div><h3>Da dove partiamo?</h3><p>Azioni rapide per muoverti meglio</p></div></div>
          <Link className="quick-action" to="/route-planner"><span className="quick-icon blue"><Map size={19} /></span><span><b>Pianifica un percorso</b><small>Confronta tempo, costo e impatto</small></span><ArrowRight size={16} /></Link>
          <Link className="quick-action" to="/carpooling"><span className="quick-icon green"><CarFront size={19} /></span><span><b>Trova un passaggio</b><small>Viaggia insieme alla community</small></span><ArrowRight size={16} /></Link>
          <Link className="quick-action" to="/rewards"><span className="quick-icon amber"><Trophy size={19} /></span><span><b>Scopri i tuoi premi</b><small>{user?.points ?? 0} punti disponibili</small></span><ArrowRight size={16} /></Link>
        </section>
      </div>
    </>
  )
}

function RoutePlanner({ data, user, onSave }: { data: AppData; user?: User; onSave: (record: RouteRecord, mode: 'fastest' | 'cheapest' | 'greenest') => void }) {
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [originPlace, setOriginPlace] = useState<Place | null>(null)
  const [destinationPlace, setDestinationPlace] = useState<Place | null>(null)
  const [details, setDetails] = useState<RouteDetails | null>(null)
  const [selectedMode, setSelectedMode] = useState<'fastest' | 'cheapest' | 'greenest'>('greenest')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [locationLoading, setLocationLoading] = useState(false)
  const routeRequestId = useRef(0)
  const durationForMode = details ? selectedMode === 'fastest' ? details.durationMinutes : selectedMode === 'cheapest' ? details.durationMinutes * 1.45 : details.distanceKm / 14 * 60 : 0
  const costForMode = details ? selectedMode === 'fastest' ? details.distanceKm * 0.18 : selectedMode === 'cheapest' ? 1.5 : 0 : 0
  const emissionsForMode = details ? details.distanceKm * (selectedMode === 'fastest' ? CO2_CAR_PER_KM : selectedMode === 'cheapest' ? CO2_TRANSIT_PER_KM : 0) : 0

  function invalidateRouteCalculation() {
    routeRequestId.current += 1
    setDetails(null)
    setLoading(false)
    setError('')
  }

  async function planRoute(event: FormEvent) {
    event.preventDefault()
    const requestId = ++routeRequestId.current
    const submittedOrigin = origin
    const submittedDestination = destination
    const submittedOriginPlace = originPlace
    const submittedDestinationPlace = destinationPlace
    setLoading(true)
    setError('')
    setSaved(false)
    try {
      const start = submittedOriginPlace ?? await geocodePlace(submittedOrigin)
      const end = submittedDestinationPlace ?? await geocodePlace(submittedDestination)
      const route = await calculateRoute(start, end)
      if (requestId !== routeRequestId.current) return
      setOriginPlace(start)
      setDestinationPlace(end)
      setDetails(route)
    } catch (reason) {
      if (requestId === routeRequestId.current) {
        setError(reason instanceof Error ? reason.message : 'Non è stato possibile calcolare il percorso.')
      }
    } finally {
      if (requestId === routeRequestId.current) setLoading(false)
    }
  }

  function pickOnMap(place: Place) {
    invalidateRouteCalculation()
    if (!originPlace) {
      setOrigin(place.name)
      setOriginPlace(place)
    } else {
      setDestination(place.name)
      setDestinationPlace(place)
    }
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('La geolocalizzazione non è supportata da questo browser.')
      return
    }
    setLocationLoading(true)
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const place = await reverseGeocode(coords.latitude, coords.longitude)
        invalidateRouteCalculation()
        setOrigin(place.name)
        setOriginPlace(place)
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Non riesco a identificare la tua posizione.')
      } finally {
        setLocationLoading(false)
      }
    }, () => {
      setError('Consenti la posizione nel browser per usare la tua posizione attuale.')
      setLocationLoading(false)
    }, { enableHighAccuracy: true, timeout: 10000 })
  }

  function saveCurrentRoute() {
    if (!details || !user) return
    onSave({
      id: crypto.randomUUID(),
      origin,
      destination,
      distanceKm: details.distanceKm,
      durationMinutes: durationForMode,
      date: new Date().toISOString(),
      userId: user.id,
    }, selectedMode)
    setSaved(true)
  }

  return (
    <>
      <PageHeading eyebrow="MOBILITÀ INTELLIGENTE" title="Pianifica il tuo percorso" description="Trova il modo migliore per arrivare a destinazione, con meno impatto." />
      <div className="planner-layout">
        <div className="planner-controls card">
          <div className="card-heading"><div><h3>Dove vuoi andare?</h3><p>Inserisci partenza e destinazione</p></div><span className="soft-icon"><Map size={17} /></span></div>
          <form onSubmit={planRoute} className="route-form">
            <LocationField label="PARTENZA" value={origin} placeholder="Es. Vomero, Napoli" onChange={(value) => { invalidateRouteCalculation(); setOrigin(value); setOriginPlace(null) }} onSelect={(place) => { invalidateRouteCalculation(); setOrigin(place.name); setOriginPlace(place) }} />
            <button type="button" className="location-shortcut" onClick={useCurrentLocation} disabled={locationLoading}>{locationLoading ? <span className="spinner spinner-blue" /> : <MapPin size={13} />}{locationLoading ? 'Rilevo la posizione…' : 'Usa la mia posizione'}</button>
            <div className="route-connector"><span /><i /><span /></div>
            <LocationField label="DESTINAZIONE" value={destination} placeholder="Es. Via Acton, Napoli" onChange={(value) => { invalidateRouteCalculation(); setDestination(value); setDestinationPlace(null) }} onSelect={(place) => { invalidateRouteCalculation(); setDestination(place.name); setDestinationPlace(place) }} />
            <button className="button button-primary full-button" type="submit" disabled={loading || !origin || !destination}>{loading ? <span className="spinner" /> : <Search size={16} />}{loading ? 'Calcolo del percorso…' : 'Trova il percorso'}</button>
          </form>
          {error && <p className="form-error" role="alert">{error}</p>}
          {details && <div className="route-results">
            <div className="result-title"><div><span className="eyebrow">MIGLIOR PERCORSO</span><h3>{origin} <ArrowRight size={15} /> {destination}</h3></div><span className="recommended">Consigliato</span></div>
            <div className="route-metrics"><span><RouteIcon size={16} /><b>{details.distanceKm.toFixed(1)} km</b></span><span><Clock3 size={16} /><b>{Math.round(durationForMode)} min</b></span><span><Wallet size={16} /><b>€ {costForMode.toFixed(2)}</b></span></div>
            <div className="sustainability-callout"><Leaf size={18} /><span><b>{emissionsForMode.toFixed(1)} kg CO₂</b><small>emissioni stimate · {Math.max(0, details.distanceKm * CO2_CAR_PER_KM - emissionsForMode).toFixed(1)} kg in meno rispetto all’auto</small></span></div>
            <div className="comparison-grid">
              <button type="button" className={selectedMode === 'fastest' ? 'selected' : ''} onClick={() => setSelectedMode('fastest')}><span>⚡</span><small>PIÙ VELOCE</small><b>{Math.round(details.durationMinutes)} min</b><em>Auto · € {(details.distanceKm * 0.18).toFixed(2)}</em></button>
              <button type="button" className={selectedMode === 'cheapest' ? 'selected' : ''} onClick={() => setSelectedMode('cheapest')}><span>€</span><small>PIÙ ECONOMICO</small><b>€ 1,50</b><em>Transit · {(details.distanceKm * CO2_TRANSIT_PER_KM).toFixed(1)} kg CO₂</em></button>
              <button type="button" className={selectedMode === 'greenest' ? 'selected' : ''} onClick={() => setSelectedMode('greenest')}><span>♧</span><small>PIÙ SOSTENIBILE</small><b>{Math.round(details.distanceKm / 14 * 60)} min</b><em>Bici · 0 kg CO₂ · +25 pt</em></button>
            </div>
            {details.instructions.length > 0 && <details className="instructions"><summary>Indicazioni del percorso <ChevronDown size={15} /></summary><ol>{details.instructions.slice(0, 6).map((instruction, index) => <li key={`${instruction}-${index}`}>{instruction}</li>)}</ol></details>}
            <button className={`button ${saved ? 'button-success' : 'button-outline'} full-button`} onClick={saveCurrentRoute} disabled={saved}>{saved ? <Check size={16} /> : <Plus size={16} />}{saved ? 'Percorso salvato · + punti' : `Salva percorso · +${10 + Math.round(details.distanceKm) + (selectedMode === 'greenest' ? 25 : 0)} punti`}</button>
          </div>}
          <div className="planner-note"><Leaf size={15} /><span>Ogni km sostenibile ti avvicina al prossimo premio.</span></div>
        </div>
        <div className="map-column"><LocationMap origin={originPlace} destination={destinationPlace} route={details?.coordinates} onMapPick={pickOnMap} /><div className="map-hint"><MapPin size={15} /> Clicca sulla mappa per impostare partenza o arrivo</div></div>
      </div>
      <section className="card history-card">
        <div className="card-heading"><div><h3>La tua cronologia</h3><p>Gli ultimi tragitti salvati</p></div><span className="history-count">{data.routeHistory.length} percorsi</span></div>
        <div className="history-list">{data.routeHistory.slice(0, 5).map((item) => <div className="history-item" key={item.id}><span className="history-route-icon"><RouteIcon size={17} /></span><span className="history-names"><b>{item.origin}</b><ArrowRight size={13} /><b>{item.destination}</b></span><span>{item.distanceKm.toFixed(1)} km</span><span>{Math.round(item.durationMinutes)} min</span><time>{formatDate(item.date)}</time></div>)}</div>
      </section>
    </>
  )
}

function matchScore(ride: Ride, origin: string, destination: string, time: string) {
  const similarity = (a: string, b: string) => !b ? 0.6 : a.toLocaleLowerCase().includes(b.toLocaleLowerCase()) || b.toLocaleLowerCase().includes(a.toLocaleLowerCase()) ? 1 : 0.2
  const originScore = similarity(ride.origin, origin)
  const destinationScore = similarity(ride.destination, destination)
  const timeScore = !time || Math.abs(Number(ride.time.slice(0, 2)) - Number(time.slice(0, 2))) <= 1 ? 1 : 0.3
  return Math.round((originScore * 0.4 + destinationScore * 0.4 + timeScore * 0.2) * 100)
}

function CarpoolPage({ data, user, onJoin }: { data: AppData; user?: User; onJoin: (rideId: string) => void }) {
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [time, setTime] = useState('')
  const [submitted, setSubmitted] = useState({ origin: '', destination: '', time: '' })
  const rides = useMemo(() => data.rides
    .filter((ride) => ride.availableSeats > 0 && !ride.passengers.includes(user?.id ?? '') && ride.driverId !== user?.id)
    .map((ride) => ({ ride, score: matchScore(ride, submitted.origin, submitted.destination, submitted.time) }))
    .sort((a, b) => b.score - a.score), [data.rides, submitted, user?.id])

  return (
    <>
      <PageHeading eyebrow="VIAGGIA INSIEME" title="Un passaggio, mille possibilità." description="Condividi il tragitto con chi va nella tua stessa direzione." action={<Link className="button button-primary" to="/carpooling/create"><Plus size={17} /> Offri un passaggio</Link>} />
      <section className="carpool-search card">
        <div className="search-intro"><span className="soft-icon green"><CarFront size={18} /></span><div><h3>Trova il tuo passaggio</h3><p>Abbina il tuo tragitto a quello di altri studenti.</p></div></div>
        <form className="carpool-fields" onSubmit={(event) => { event.preventDefault(); setSubmitted({ origin, destination, time }) }}><label className="field"><span>PARTENZA</span><input value={origin} onChange={(event) => setOrigin(event.target.value)} placeholder="Quartiere o città" /></label><label className="field"><span>DESTINAZIONE</span><input value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="Campus o indirizzo" /></label><label className="field date-field"><span>ORARIO</span><input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label><button className="button button-primary search-button" type="submit"><Search size={16} /> Cerca</button></form>
        <div className="match-caption"><Sparkles size={14} /> I passaggi più compatibili sono mostrati per primi.</div>
      </section>
      <div className="section-title-row rides-title"><div><h2>Passaggi disponibili <span className="count-badge">{rides.length}</span></h2><p>Studenti pronti a condividere il viaggio.</p></div><button className="sort-button" type="button"><span>Più compatibili</span><ChevronDown size={14} /></button></div>
      <div className="ride-list">
        {rides.length ? rides.map(({ ride, score }) => {
          const driver = data.users.find((person) => person.id === ride.driverId)
          return <article className="ride-card card" key={ride.id}>
            <div className="ride-date"><b>{new Intl.DateTimeFormat('it-IT', { weekday: 'short' }).format(new Date(ride.date))}</b><span>{formatDate(ride.date)}</span></div>
            <div className="ride-route"><div className="ride-stops"><span className="stop-dot start" /><span className="stop-line" /><span className="stop-dot end" /></div><div className="ride-locations"><div><b>{ride.origin}</b><small>{ride.time} · Partenza</small></div><div><b>{ride.destination}</b><small>Arrivo stimato · {arrivalTime(ride.time, ride.durationMinutes)}</small></div></div></div>
            <div className="ride-stats"><span><RouteIcon size={14} />{ride.distanceKm} km</span><span><Clock3 size={14} />{ride.durationMinutes} min</span><span><UsersRound size={14} />{ride.availableSeats} posti</span></div>
            <div className="ride-driver"><Avatar user={driver} size="small" /><div><b>{driver ? displayName(driver) : 'Studente UniMove'}</b><small>{ride.vehicleType} · Parthenope</small></div></div>
            <div className="ride-footer"><span className="match-score"><Sparkles size={13} /> {score}% match</span><button className="button button-outline join-button" onClick={() => onJoin(ride.id)}>Unisciti <ArrowRight size={15} /></button></div>
          </article>
        }) : <EmptyState title="Nessun passaggio disponibile" text="Prova a cambiare i filtri o torna più tardi." />}
      </div>
      <section className="carpool-banner"><span><Leaf size={20} /></span><div><b>Una scelta condivisa vale doppio</b><p>Ogni passaggio condiviso riduce traffico ed emissioni. Inoltre, guadagni 50 Eco-punti!</p></div><Link to="/rewards">Scopri i premi <ArrowRight size={15} /></Link></section>
    </>
  )
}

function CreateRidePage({ user, onOffer }: { user?: User; onOffer: (ride: Ride) => void }) {
  const navigate = useNavigate()
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [originPlace, setOriginPlace] = useState<Place | null>(null)
  const [destinationPlace, setDestinationPlace] = useState<Place | null>(null)
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10))
  const [time, setTime] = useState('08:30')
  const [seats, setSeats] = useState('3')
  const [vehicle, setVehicle] = useState('Ibrida')
  const [route, setRoute] = useState<RouteDetails | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function calculate(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const start = originPlace ?? await geocodePlace(origin)
      const end = destinationPlace ?? await geocodePlace(destination)
      setOriginPlace(start)
      setDestinationPlace(end)
      setRoute(await calculateRoute(start, end))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Non è stato possibile trovare il percorso.')
    } finally {
      setLoading(false)
    }
  }

  function submitRide() {
    if (!route || !user) return
    onOffer({
      id: crypto.randomUUID(),
      driverId: user.id,
      origin,
      destination,
      distanceKm: Number(route.distanceKm.toFixed(1)),
      durationMinutes: Math.round(route.durationMinutes),
      availableSeats: Number(seats),
      occupiedSeats: 0,
      date: new Date(`${date}T${time}`).toISOString(),
      passengers: [],
      vehicleType: vehicle,
      time,
    })
    navigate('/carpooling')
  }

  return (
    <>
      <PageHeading eyebrow="COMMUNITY FIRST" title="Offri un passaggio" description="Hai un posto libero? Condividi il tuo tragitto con la community." />
      <div className="create-ride-layout">
        <form className="card create-ride-form" onSubmit={calculate}>
          <div className="card-heading"><div><h3>Dettagli del viaggio</h3><p>Ci occupiamo noi di calcolare il tragitto.</p></div><span className="soft-icon green"><CarFront size={18} /></span></div>
          <LocationField label="PARTENZA" value={origin} placeholder="Es. Vomero, Napoli" onChange={(value) => { setOrigin(value); setOriginPlace(null); setRoute(null) }} onSelect={(place) => { setOrigin(place.name); setOriginPlace(place); setRoute(null) }} />
          <LocationField label="DESTINAZIONE" value={destination} placeholder="Es. Università Parthenope" onChange={(value) => { setDestination(value); setDestinationPlace(null); setRoute(null) }} onSelect={(place) => { setDestination(place.name); setDestinationPlace(place); setRoute(null) }} />
          <div className="form-row"><label className="field"><span>DATA</span><input required type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} /></label><label className="field"><span>ORARIO</span><input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label></div>
          <div className="form-row"><label className="field"><span>POSTI DISPONIBILI</span><select value={seats} onChange={(event) => setSeats(event.target.value)}>{[1, 2, 3, 4, 5, 6].map((number) => <option key={number} value={number}>{number} {number === 1 ? 'posto' : 'posti'}</option>)}</select></label><label className="field"><span>VEICOLO</span><select value={vehicle} onChange={(event) => setVehicle(event.target.value)}><option>Elettrica</option><option>Ibrida</option><option>Benzina</option><option>Diesel</option></select></label></div>
          <button className="button button-primary full-button" type="submit" disabled={loading || !origin || !destination}>{loading ? <span className="spinner" /> : <RouteIcon size={16} />}{loading ? 'Calcolo del tragitto…' : 'Calcola tragitto'}</button>
          {error && <p className="form-error">{error}</p>}
          {route && <div className="created-route-summary"><span><RouteIcon size={15} /> {route.distanceKm.toFixed(1)} km</span><span><Clock3 size={15} /> {Math.round(route.durationMinutes)} min</span></div>}
          <button className="button button-success full-button" type="button" disabled={!route} onClick={submitRide}><Plus size={16} /> Pubblica passaggio · +75 punti</button>
        </form>
        <div className="create-map-column"><LocationMap origin={originPlace} destination={destinationPlace} route={route?.coordinates} /><div className="offer-tip"><span><Sparkles size={17} /></span><div><b>Un passaggio fa la differenza</b><p>Condividi il viaggio e guadagna 75 Eco-punti. I tuoi passeggeri ne guadagneranno 50.</p></div></div></div>
      </div>
    </>
  )
}

function UsersPage({ data, setData }: { data: AppData; setData: React.Dispatch<React.SetStateAction<AppData>> }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [city, setCity] = useState('Napoli')
  const [campus, setCampus] = useState('Centro Direzionale')

  function startEdit(user: User) {
    setEditing(user.id)
    setFirstName(user.firstName)
    setLastName(user.lastName)
    setCity(user.city)
    setCampus(user.campus)
  }

  function saveUser(event: FormEvent) {
    event.preventDefault()
    if (!firstName.trim() || !lastName.trim()) return
    if (editing) {
      setData((current) => ({ ...current, users: current.users.map((user) => user.id === editing ? { ...user, firstName: firstName.trim(), lastName: lastName.trim(), city: city.trim(), campus } : user) }))
    } else {
      const user: User = { id: crypto.randomUUID(), firstName: firstName.trim(), lastName: lastName.trim(), city: city.trim(), campus, avatarColor: chartColors[data.users.length % chartColors.length], points: 0, totalKm: 0, co2SavedKg: 0, ridesOffered: 0, ridesJoined: 0, createdAt: new Date().toISOString() }
      setData((current) => ({ ...current, users: [...current.users, user], activeUser: user.id }))
    }
    setEditing(null)
    setFirstName('')
    setLastName('')
    setCity('Napoli')
  }

  function deleteUser(userId: string) {
    if (data.users.length <= 1) return
    setData((current) => {
      const users = current.users.filter((user) => user.id !== userId)
      const rides = current.rides
        .filter((ride) => ride.driverId !== userId)
        .map((ride) => ride.passengers.includes(userId)
          ? {
            ...ride,
            passengers: ride.passengers.filter((passenger) => passenger !== userId),
            occupiedSeats: Math.max(0, ride.occupiedSeats - 1),
            availableSeats: ride.availableSeats + 1,
          }
          : ride)
      const removedRouteHistory = current.routeHistory.filter((route) => route.userId === userId)
      const removedRoutesByMonth = new globalThis.Map<number, number>()
      removedRouteHistory.forEach((route) => {
        const month = new Date(route.date).getMonth()
        if (!Number.isNaN(month)) removedRoutesByMonth.set(month, (removedRoutesByMonth.get(month) ?? 0) + 1)
      })
      return {
        ...current,
        users,
        rides,
        routeHistory: current.routeHistory.filter((route) => route.userId !== userId),
        routeFavorites: current.routeFavorites.filter((route) => route.userId !== userId),
        analytics: {
          ...current.analytics,
          monthlyRides: current.analytics.monthlyRides.map((month, index) => {
            const removedRoutes = removedRoutesByMonth.get(index) ?? 0
            return removedRoutes ? { ...month, routes: Math.max(0, month.routes - removedRoutes) } : month
          }),
        },
        activeUser: current.activeUser === userId ? users[0].id : current.activeUser,
      }
    })
  }

  return (
    <>
      <PageHeading eyebrow="LA COMMUNITY" title="Studenti UniMove" description="Gestisci i profili demo e scegli chi vive l’esperienza in prima persona." />
      <div className="users-layout">
        <section className="card users-card"><div className="card-heading"><div><h3>Studenti registrati</h3><p>{data.users.length} profili nella community</p></div><span className="history-count">{data.users.length} studenti</span></div>
          <div className="user-table">{data.users.map((user) => <div className="user-row" key={user.id}><Avatar user={user} /><div className="user-info"><b>{displayName(user)}{data.activeUser === user.id && <span className="active-tag">ATTIVO</span>}</b><small>{user.campus} · {user.city}</small></div><div className="user-points"><Trophy size={14} /> {formatNumber(user.points)} <small>pt</small></div><div className="user-actions"><button title="Modifica profilo" aria-label={`Modifica ${displayName(user)}`} onClick={() => startEdit(user)}><ChevronDown size={16} /></button><button title="Elimina profilo" aria-label={`Elimina ${displayName(user)}`} onClick={() => deleteUser(user.id)} disabled={data.users.length <= 1}><X size={16} /></button></div></div>)}</div>
        </section>
        <form className="card user-form" onSubmit={saveUser}><div className="card-heading"><div><h3>{editing ? 'Modifica profilo' : 'Nuovo studente'}</h3><p>{editing ? 'Aggiorna i dati dello studente.' : 'Aggiungi uno studente demo.'}</p></div><span className="soft-icon"><UsersRound size={17} /></span></div>
          <label className="field"><span>NOME</span><input required value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Es. Alessia" /></label>
          <label className="field"><span>COGNOME</span><input required value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Es. Ferri" /></label>
          <label className="field"><span>CITTÀ</span><input required value={city} onChange={(event) => setCity(event.target.value)} placeholder="Es. Napoli" /></label>
          <label className="field"><span>CAMPUS</span><select value={campus} onChange={(event) => setCampus(event.target.value)}>{['Centro Direzionale', 'Via Acton', 'Villa Doria', 'Via Medina'].map((place) => <option key={place}>{place}</option>)}</select></label>
          <button className="button button-primary full-button" type="submit">{editing ? <Check size={16} /> : <Plus size={16} />}{editing ? 'Salva modifiche' : 'Crea studente'}</button>
          {editing && <button className="button button-quiet full-button" type="button" onClick={() => setEditing(null)}>Annulla</button>}
          <p className="form-footnote">Nessun accesso o account reale: i profili restano su questo dispositivo.</p>
        </form>
      </div>
    </>
  )
}

function getLevel(points: number) {
  if (points >= 700) return { name: 'Eco Champion', next: 1000, previous: 700, icon: Trophy }
  if (points >= 350) return { name: 'Mobility Expert', next: 700, previous: 350, icon: Zap }
  if (points >= 100) return { name: 'Traveler', next: 350, previous: 100, icon: Bike }
  return { name: 'Explorer', next: 100, previous: 0, icon: Compass }
}

function RewardsPage({ user }: { user?: User }) {
  const points = user?.points ?? 0
  const level = getLevel(points)
  const progress = Math.min(100, ((points - level.previous) / (level.next - level.previous)) * 100)
  const LevelIcon = level.icon
  const badges = [
    { icon: RouteIcon, name: 'Primo percorso', text: 'Il viaggio comincia', earned: (user?.totalKm ?? 0) > 0 },
    { icon: CarFront, name: 'Condividi la strada', text: 'Offri 3 passaggi', earned: (user?.ridesOffered ?? 0) >= 3 },
    { icon: Leaf, name: 'Amico del pianeta', text: 'Risparmia 10 kg CO₂', earned: (user?.co2SavedKg ?? 0) >= 10 },
    { icon: UsersRound, name: 'In buona compagnia', text: 'Unisciti a 5 passaggi', earned: (user?.ridesJoined ?? 0) >= 5 },
  ]
  return (
    <>
      <PageHeading eyebrow="IL TUO IMPATTO, LA TUA RICOMPENSA" title="Ogni scelta conta." description="I tuoi Eco-punti premiano il modo in cui ti muovi." />
      <section className="reward-hero">
        <div className="reward-copy"><span className="hero-pill"><LevelIcon size={14} /> LIVELLO ATTUALE</span><h2>{level.name}</h2><p>Stai rendendo la mobilità universitaria più sostenibile. Continua così!</p><div className="progress-label"><span>Progressi al prossimo livello</span><b>{points} / {level.next} pt</b></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><small className="progress-next">Ti mancano {Math.max(0, level.next - points)} punti per il prossimo livello.</small></div>
        <div className="reward-medal"><div><Trophy size={42} /></div><span>✦</span><i>✦</i></div>
      </section>
      <div className="reward-summary"><article><span className="reward-summary-icon gold"><Trophy size={20} /></span><div><small>Eco-punti</small><b>{formatNumber(points)}</b></div></article><article><span className="reward-summary-icon green"><Leaf size={20} /></span><div><small>CO₂ risparmiata</small><b>{(user?.co2SavedKg ?? 0).toFixed(1)} <small>kg</small></b></div></article><article><span className="reward-summary-icon blue"><RouteIcon size={20} /></span><div><small>Chilometri</small><b>{formatNumber(user?.totalKm ?? 0)} <small>km</small></b></div></article><article><span className="reward-summary-icon violet"><CarFront size={20} /></span><div><small>Passaggi condivisi</small><b>{(user?.ridesOffered ?? 0) + (user?.ridesJoined ?? 0)}</b></div></article></div>
      <section className="card badges-card"><div className="card-heading"><div><h3>I tuoi traguardi</h3><p>Piccole conquiste, grandi cambiamenti.</p></div><span className="history-count">{badges.filter((badge) => badge.earned).length} / {badges.length} sbloccati</span></div><div className="badges-grid">{badges.map(({ icon: Icon, name, text, earned }) => <article className={`badge-card ${earned ? 'earned' : ''}`} key={name}><span className="badge-art"><Icon size={23} /></span><b>{name}</b><small>{text}</small><span className="badge-status">{earned ? <><Check size={12} /> Sbloccato</> : 'Da conquistare'}</span></article>)}</div></section>
      <section className="reward-rules"><span><Sparkles size={17} /></span><div><b>Come guadagnare punti</b><p>1 km percorso: +1 pt · Percorso pianificato: +10 pt · Passaggio condiviso: +50 pt · Passaggio offerto: +75 pt · Scelta green: +25 pt</p></div></section>
    </>
  )
}

function AnalyticsPage({ data }: { data: AppData }) {
  const totalKm = data.users.reduce((total, user) => total + user.totalKm, 0)
  const co2 = data.users.reduce((total, user) => total + user.co2SavedKg, 0)
  const points = data.users.reduce((total, user) => total + user.points, 0)
  return (
    <>
      <PageHeading eyebrow="UNIVERSITY DASHBOARD" title="La mobilità in numeri." description="Una fotografia della community e del suo impatto sostenibile." />
      <div className="analytics-kpis"><StatCard icon={UsersRound} label="Utenti registrati" value={formatNumber(data.users.length)} tone="blue" /><StatCard icon={Map} label="Percorsi pianificati" value={formatNumber(data.routeHistory.length)} tone="violet" /><StatCard icon={CarFront} label="Passaggi condivisi" value={formatNumber(data.rides.length)} tone="orange" /><StatCard icon={Leaf} label="CO₂ risparmiata" value={co2.toFixed(1)} suffix="kg" tone="green" /><StatCard icon={MapPin} label="Chilometri totali" value={formatNumber(totalKm)} suffix="km" tone="mint" /><StatCard icon={Gift} label="Eco-punti" value={formatNumber(points)} tone="yellow" /></div>
      <div className="charts-grid">
        <ChartCard title="Attività della community" subtitle="Passaggi e percorsi pianificati"><ResponsiveContainer width="100%" height={235}><AreaChart data={data.analytics.monthlyRides} margin={{ left: -20, right: 6, top: 8 }}><defs><linearGradient id="rideFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#246bfd" stopOpacity={0.16} /><stop offset="100%" stopColor="#246bfd" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8b94a5', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8b94a5', fontSize: 11 }} /><Tooltip /><Area type="monotone" dataKey="routes" name="Percorsi" stroke="#246bfd" strokeWidth={2.5} fill="url(#rideFill)" /><Area type="monotone" dataKey="rides" name="Passaggi" stroke="#16a875" strokeWidth={2} fill="transparent" /></AreaChart></ResponsiveContainer><ChartLegend items={[['Percorsi', '#246bfd'], ['Passaggi', '#16a875']]} /></ChartCard>
        <ChartCard title="Distribuzione per campus" subtitle="Dove si muove la community"><ResponsiveContainer width="100%" height={235}><PieChart><Pie data={data.analytics.campusDistribution} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={4} stroke="none">{data.analytics.campusDistribution.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="pie-legend">{data.analytics.campusDistribution.map((item, index) => <span key={item.name}><i style={{ backgroundColor: chartColors[index % chartColors.length] }} />{item.name}<b>{item.value}%</b></span>)}</div></ChartCard>
        <ChartCard title="Mezzi scelti" subtitle="Preferenze di trasporto"><ResponsiveContainer width="100%" height={235}><BarChart data={data.analytics.transportDistribution} margin={{ left: -20, right: 8, top: 12 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#8b94a5', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8b94a5', fontSize: 11 }} /><Tooltip /><Bar dataKey="value" name="Viaggi" radius={[6, 6, 0, 0]}>{data.analytics.transportDistribution.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}</Bar></BarChart></ResponsiveContainer></ChartCard>
        <ChartCard title="Impatto ambientale" subtitle="CO₂ evitata nel corso dell’anno"><ResponsiveContainer width="100%" height={235}><LineChart data={data.analytics.impact} margin={{ left: -20, right: 8, top: 12 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8b94a5', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8b94a5', fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="co2" name="CO₂ risparmiata (kg)" stroke="#16a875" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></ChartCard>
      </div>
      <div className="analytics-footnote"><Leaf size={15} /> Indicatori dimostrativi alimentati dai dati salvati localmente nel browser.</div>
    </>
  )
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <section className="card chart-card"><div className="card-heading"><div><h3>{title}</h3><p>{subtitle}</p></div><button className="icon-link" title="Visualizzazione demo"><ArrowUpRight size={17} /></button></div>{children}</section>
}

function ChartLegend({ items }: { items: [string, string][] }) {
  return <div className="chart-legend">{items.map(([name, color]) => <span key={name}><i style={{ backgroundColor: color }} />{name}</span>)}</div>
}

function AboutPage() {
  const pillars = [
    { icon: Map, title: 'Mobilità semplice', text: 'Un unico spazio per pianificare gli spostamenti tra casa, campus e città.' },
    { icon: UsersRound, title: 'Community connessa', text: 'Ogni passaggio condiviso crea relazioni e alleggerisce il traffico urbano.' },
    { icon: Leaf, title: 'Impatto misurabile', text: 'Dati chiari aiutano a trasformare piccoli gesti in un cambiamento concreto.' },
  ]
  return (
    <>
      <PageHeading eyebrow="LA NOSTRA VISIONE" title="Una città più vicina." description="UniMove Parthenope ripensa la mobilità universitaria: più condivisa, semplice e sostenibile." />
      <section className="about-hero"><div className="about-illustration"><div className="about-sun" /><div className="about-route"><span /><span /><span /></div><div className="about-pin"><MapPin size={25} /></div><div className="about-leaf"><Leaf size={42} /></div></div><div className="about-copy"><span className="eyebrow">IL PROGETTO UNIMOVE</span><h2>Il tragitto è solo<br />l’inizio del viaggio.</h2><p>UniMove è un concept di mobilità universitaria pensato per la comunità dell’Università degli Studi di Napoli Parthenope. La piattaforma mette in relazione pianificazione dei percorsi, condivisione dei viaggi e obiettivi di sostenibilità.</p><p>Un modo più consapevole di muoversi può migliorare la vita quotidiana degli studenti e contribuire a una città più accessibile.</p><Link to="/route-planner" className="button button-primary">Prova la piattaforma <ArrowRight size={15} /></Link></div></section>
      <div className="about-pillar-grid">{pillars.map(({ icon: Icon, title, text }) => <article className="card about-pillar" key={title}><span className="soft-icon green"><Icon size={20} /></span><h3>{title}</h3><p>{text}</p></article>)}</div>
      <section className="about-note"><span><Sparkles size={18} /></span><div><b>Un progetto dimostrativo, trasparente per scelta.</b><p>Questa app è una simulazione client-side: profili, premi e passaggi vivono solo nel browser e non rappresentano un servizio di trasporto reale.</p></div></section>
    </>
  )
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="empty-state"><span><CarFront size={25} /></span><b>{title}</b><p>{text}</p></div>
}

export default App
