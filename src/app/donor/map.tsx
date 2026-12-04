'use client'
import React from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons missing in Vite/Webpack builds
import L from 'leaflet';
import { LatLngExpression } from 'leaflet'
import { Map as LeafletMap } from 'leaflet'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

const getfromzip = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/getByZip`

// This allows for markers on the map to be properly available. I have only checked this with 'npm run dev' and not on S3 deployment
const url = (img: any): string => (typeof img === 'string' ? img : img.src)

const DefaultIcon = L.icon({
  iconUrl: url(markerIcon),
  iconRetinaUrl: url(markerIcon2x),
  shadowUrl: url(markerShadow),
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})
//L.Marker.prototype.options.icon = DefaultIcon;

type MapProps = {
    onCreateBox: (dcName: string) => void
}

type locationInfo = {
    name: string;
    coords: number[];
}

// Sample location data. NOTE: THESE are hard-coded but you can arrange anyway you want...
const LOCATIONS = [
  { id: 1, name: 'Boston Common', coords: [42.3551, -71.0657], info: 'Oldest city park in the US.' },
  { id: 2, name: 'Fenway Park', coords: [42.3467, -71.0972], info: 'Home of the Boston Red Sox.' },
  { id: 3, name: 'Museum of Science', coords: [42.3675, -71.0708], info: 'Science museum and indoor zoo.' },
];

// safe function to convert gps coords[] into LatLngExpression
function toLatLng(coords: number[]): LatLngExpression {
  if (coords.length < 2) {
    throw new Error('Coordinate array must contain at least [lat, lng]');
  }
  return [coords[0], coords[1]];
}

export default function Map({ onCreateBox}: MapProps) {
  const [activeLocation, setActiveLocation] = React.useState("");  // marker user clicks on
  const [zip, setZip] = React.useState("")                         // user-entered in ZIP code.
  const [locations, setLocations] = React.useState<locationInfo[]>([])

  // this is how you refer to the map
  const mapRef = React.useRef<LeafletMap | null>(null);

  const adjustMap = async () => {
    if (!zip) return;

    //get donation center stuffs
    try {
        const res = await fetch(getfromzip, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(zip)
        })

        const body = await res.json()
        if(res.status == 400){
            throw new Error(body.error ?? "Invalid Response")
        }

        if(!res.ok){
            throw new Error(`API Error ${res.status}: ${JSON.stringify(body)}`)
        }
        if(body == null){
            setLocations([])
        } else {
            setLocations((body.donationCenterInformation as locationInfo[]) || [])
        }


    } catch (error) {

    }

    // Query Nominatim using the 'postalcode' parameter (restricting to US here) to retrieve GPS coords based on zip code
    const url = `https://nominatim.openstreetmap.org/search?postalcode=${zip}&country=US&format=json&limit=1`
    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.length === 0) {
          return;
        }

        const { lat, lon, display_name } = data[0];
        const coords = [parseFloat(lat), parseFloat(lon)];

        if (mapRef.current) {
            mapRef.current.setView(toLatLng(coords), 13);     // 13 is a good zoom level for zip codes....
        }
    } catch (error) {
        console.error('Error fetching coordinates:', error);
        alert('Failed to search ZIP code.');
      }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: 'sans-serif' }}>
      <header style={{ padding: '1rem', background: '#1e293b', color: 'white' }}>
        <h2 style={{ margin: 0 }}>Boston Explorer</h2>
        <b>Enter Zip Code: </b> 
          <input id="zip" value={zip} placeholder="i.e., 01609" onChange={(e) => setZip(e.target.value)}/>
          <button onClick={() => adjustMap()}>Search</button>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: '#cbd5e1' }}>
          {activeLocation ? `Selected: ${activeLocation}` : 'Click a marker on the map to inspect a location.'}
        </p>
      </header>

      {/* MapContainer requires an explicit height to render. I gave 100px border for visibility */}
      <MapContainer
        center={[42, -92]}
        ref={mapRef}
        zoom={3 /* a good default for US-lower-48 */}
        style={{ margin: '100px', height: '400px', width: '400px'}}
      >
        <TileLayer
          attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {locations.map((loc, index) => (
          <Marker
            key={index}
            position={toLatLng(loc.coords)}
            icon={DefaultIcon}
            eventHandlers={{
              click: () => setActiveLocation(loc.name),
            }}
          >
            <Popup>
              <strong>{loc.name}</strong>
              <br />
              <button className="button" onClick= {() => onCreateBox(loc.name)}>Create Box</button>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
