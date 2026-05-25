import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Loader2 } from "lucide-react";

interface MapViewProps {
  className?: string;
  height?: string;
  label?: string;
  origin?: string;
  destination?: string;
}

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || "";

// Default center (e.g., Yaounde, Cameroon)
const DEFAULT_CENTER: [number, number] = [11.5021, 3.8480];
const DEFAULT_ZOOM = 5.5;

async function geocode(placeName: string): Promise<[number, number] | null> {
  if (!placeName || !MAPBOX_TOKEN) return null;
  // Prioritize Cameroon in search results
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
    placeName,
  )}.json?country=cm&access_token=${MAPBOX_TOKEN}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.features && data.features.length > 0) {
      return data.features[0].center as [number, number];
    }
  } catch (e) {
    console.error("Geocoding error:", e);
  }
  return null;
}

async function getRoute(
  originCoords: [number, number],
  destCoords: [number, number],
) {
  if (!MAPBOX_TOKEN) return null;
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${originCoords[0]},${originCoords[1]};${destCoords[0]},${destCoords[1]}?geometries=geojson&access_token=${MAPBOX_TOKEN}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.routes && data.routes.length > 0) {
      return data.routes[0].geometry;
    }
  } catch (e) {
    console.error("Routing error:", e);
  }
  return null;
}

export default function MapViewInner({
  className,
  height = "200px",
  label,
  origin,
  destination,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [loading, setLoading] = useState(false);

  // Initialize and destroy map
  useEffect(() => {
    if (!mapContainer.current || !MAPBOX_TOKEN) return;

    if (!map.current) {
      mapboxgl.accessToken = MAPBOX_TOKEN;
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: "mapbox://styles/mapbox/dark-v11",
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        attributionControl: false,
      });

      map.current.addControl(
        new mapboxgl.AttributionControl({ compact: true }),
        "bottom-right",
      );
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Update map features based on origin/destination
  useEffect(() => {
    const currentMap = map.current;
    if (!currentMap) return;

    let isActive = true;

    async function updateMapData() {
      if (!currentMap) return;
      setLoading(true);

      // Clean up previous layers/markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      if (currentMap.getLayer("route")) currentMap.removeLayer("route");
      if (currentMap.getSource("route")) currentMap.removeSource("route");

      if (!origin && !destination) {
        currentMap.flyTo({
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          duration: 1000,
        });
        if (isActive) setLoading(false);
        return;
      }

      let originCoords: [number, number] | null = null;
      let destCoords: [number, number] | null = null;

      if (origin) originCoords = await geocode(origin);
      if (destination) destCoords = await geocode(destination);

      if (!isActive) return;

      const bounds = new mapboxgl.LngLatBounds();

      // Origin Marker
      if (originCoords) {
        const el = document.createElement("div");
        el.className =
          "w-4 h-4 bg-primary rounded-full border-2 border-background shadow-lg";
        const m = new mapboxgl.Marker(el)
          .setLngLat(originCoords)
          .addTo(currentMap);
        markersRef.current.push(m);
        bounds.extend(originCoords);
      }

      // Destination Marker
      if (destCoords) {
        const el = document.createElement("div");
        el.className =
          "w-4 h-4 bg-red-500 rounded-full border-2 border-background shadow-lg";
        const m = new mapboxgl.Marker(el)
          .setLngLat(destCoords)
          .addTo(currentMap);
        markersRef.current.push(m);
        bounds.extend(destCoords);
      }

      // Route line
      if (originCoords && destCoords) {
        const geometry = await getRoute(originCoords, destCoords);
        if (!isActive) return;

        if (geometry) {
          currentMap.addSource("route", {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: geometry,
            },
          });
          currentMap.addLayer({
            id: "route",
            type: "line",
            source: "route",
            layout: {
              "line-join": "round",
              "line-cap": "round",
            },
            paint: {
              "line-color": "#3b82f6", // tailwind blue-500
              "line-width": 4,
              "line-opacity": 0.8,
            },
          });
        }
      }

      if (!bounds.isEmpty()) {
        currentMap.fitBounds(bounds, {
          padding: 40,
          maxZoom: 14,
          duration: 1000,
        });
      }

      if (isActive) setLoading(false);
    }

    if (currentMap.isStyleLoaded()) {
      updateMapData();
    } else {
      currentMap.once("load", updateMapData);
    }

    return () => {
      isActive = false;
    };
  }, [origin, destination]);

  return (
    <div
      className={cn(
        "relative w-full rounded-xl overflow-hidden border border-border/60 bg-muted",
        className,
      )}
      style={{ height }}
    >
      {!MAPBOX_TOKEN && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted text-muted-foreground text-xs">
          Mapbox token missing in .env
        </div>
      )}
      <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
      {loading && (
        <div className="absolute top-2 right-2 z-10 bg-background/80 backdrop-blur-sm p-1.5 rounded-md shadow-sm">
          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
        </div>
      )}
      {label && !origin && !destination && !loading && (
        <div className="absolute top-2 left-2 z-10 bg-background/80 backdrop-blur-sm px-2 py-1 rounded-md shadow-sm text-xs font-medium text-foreground">
          {label}
        </div>
      )}
    </div>
  );
}
