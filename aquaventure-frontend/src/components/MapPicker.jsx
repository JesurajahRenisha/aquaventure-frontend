import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'

const SRI_LANKA = [7.6, 80.7]

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))) })
  return null
}

/** Small map that sets latitude/longitude on click (OpenStreetMap tiles, no API key). */
export default function MapPicker({ lat, lng, onPick, height = 240 }) {
  const has = lat !== '' && lng !== '' && lat != null && lng != null && !Number.isNaN(Number(lat))
  return (
    <div style={{ height, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--av-border)' }}>
      <MapContainer center={has ? [Number(lat), Number(lng)] : SRI_LANKA} zoom={has ? 10 : 7} style={{ height: '100%' }} scrollWheelZoom={false}>
        <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ClickHandler onPick={onPick} />
        {has && <CircleMarker center={[Number(lat), Number(lng)]} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: '#1A73E8', fillOpacity: 1 }} />}
      </MapContainer>
    </div>
  )
}
