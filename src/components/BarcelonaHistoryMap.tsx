import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, Compass, Minus, Plus } from 'lucide-react';
import { Lang, TranslationContent } from '../data/content';

// Self-contained MapLibre GL v6 worker served from /public (works identically in Vite dev & Vercel prod)
maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');

const MAP_GESTURE_TEXT: Record<Lang, string> = {
  en: 'Use two fingers to move the map',
  cat: 'Fes servir dos dits per moure el mapa',
  es: 'Usa dos dedos para mover el mapa',
  fr: 'Utilisez deux doigts pour déplacer la carte',
};

interface BarcelonaHistoryMapProps {
  lang: Lang;
  eyebrow: string;
  items: TranslationContent['about']['history'];
}

interface HotelGeoMeta {
  coords: [number, number]; // [lng, lat] exact real OpenStreetMap building center
  focusBearing: number; // Exact real-world compass bearing aligning the map streets parallel to the PNG's facades!
  focusPitch: number; // Exact oblique pitch matching the Google Earth 3D render perspective
  focusZoom: number; // Calibrated zoom so the real OSM city block matches the PNG 1:1 in scale
  cutoutImage: string; // Photorealistic transparent Google Earth 3D cutout of ONLY this hotel building
  desktopWidthPx: number;
  mobileWidthPx: number;
  anchorYPercent: number; // Vertical grounding point so the building base sits flush on its real street footprint
  offsetXPx?: number;
  offsetYPx?: number;
}

// Verified exact real-world Barcelona GPS coordinates + calibrated bearings + heroic scale covering the real block
const HOTEL_GEO: Record<string, HotelGeoMeta> = {
  'el-palace': {
    coords: [2.17265, 41.39175], // Exact real OSM corner of Gran Via 668 & Roger de Llúria
    focusBearing: -38, // Aligns Gran Via / Roger de Llúria chamfered Eixample corner cleanly with facade
    focusPitch: 56,
    focusZoom: 17.4,
    cutoutImage: '/images/map-hotels/el-palace.png',
    desktopWidthPx: 276,
    mobileWidthPx: 196,
    anchorYPercent: 78,
    offsetXPx: 0,
    offsetYPx: 10,
  },
  'grand-hyatt': {
    coords: [2.12316, 41.386091],
    focusBearing: 28, // Aligns the real long tower slab parallel to grand-hyatt.png's main facade!
    focusPitch: 56,
    focusZoom: 17.0,
    cutoutImage: '/images/map-hotels/grand-hyatt.png',
    desktopWidthPx: 335,
    mobileWidthPx: 235,
    anchorYPercent: 80,
    offsetXPx: 0,
    offsetYPx: 16,
  },
  'mandarin-oriental': {
    coords: [2.166914, 41.391381],
    focusBearing: 12, // Exact match to both Passeig de Gràcia (23° down-right) & cross-street (35° up-right) walls!
    focusPitch: 57,
    focusZoom: 17.45,
    cutoutImage: '/images/map-hotels/mandarin-oriental.png',
    desktopWidthPx: 262,
    mobileWidthPx: 186,
    anchorYPercent: 77,
    offsetXPx: 14,
    offsetYPx: 16,
  },
  'soho-house': {
    coords: [2.17912, 41.37858],
    focusBearing: -12, // Exact Google Earth orientation of Plaça Medinaceli (bottom-left) & Pg. de Colom (bottom-right)
    focusPitch: 57,
    focusZoom: 17.45,
    cutoutImage: '/images/map-hotels/soho-house.png',
    desktopWidthPx: 270,
    mobileWidthPx: 192,
    anchorYPercent: 74,
    offsetXPx: 4,
    offsetYPx: -2,
  },
  'hotel-arts': {
    coords: [2.196222, 41.386891],
    focusBearing: -6, // Aligns Vila Olímpica grid diagonally at 45° with Gehry's Peix d'Or facing the seafront!
    focusPitch: 58,
    focusZoom: 16.55,
    cutoutImage: '/images/map-hotels/hotel-arts.png',
    desktopWidthPx: 305,
    mobileWidthPx: 212,
    anchorYPercent: 86,
    offsetXPx: 10,
    offsetYPx: 12,
  },
};

interface MonumentGeo {
  id: string;
  label: string;
  coords: [number, number];
}

const BARCELONA_MONUMENTS: MonumentGeo[] = [
  { id: 'sagrada-familia', label: 'SAGRADA FAMÍLIA', coords: [2.174428, 41.403505] },
  { id: 'torre-agbar', label: 'TORRE GLÒRIES', coords: [2.18952, 41.40352] },
  { id: 'camp-nou', label: 'CAMP NOU', coords: [2.122818, 41.380881] },
  { id: 'catedral', label: 'CATEDRAL', coords: [2.176554, 41.38393] },
  { id: 'colom', label: 'COLOM', coords: [2.177774, 41.375802] },
  { id: 'placa-espanya', label: 'PL. ESPANYA', coords: [2.14955, 41.375235] },
];

const OVERVIEW_DESKTOP = {
  center: [2.1605, 41.3878] as [number, number],
  zoom: 13.05,
  pitch: 48,
  bearing: -34,
};

const OVERVIEW_MOBILE = {
  center: [2.1595, 41.3865] as [number, number],
  zoom: 11.75,
  pitch: 36,
  bearing: -24,
};

// Iconic pedestrian promenade highlight (La Rambla: Pl. Catalunya -> Colom)
const LA_RAMBLA_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'La Rambla' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [2.17008, 41.38695],
          [2.17122, 41.38525],
          [2.17255, 41.38328],
          [2.17385, 41.38128],
          [2.17535, 41.37905],
          [2.17665, 41.37715],
          [2.17762, 41.37588],
        ],
      },
    },
  ],
};

// Shortest angular delta between two compass bearings in degrees (0..180)
function bearingDeltaDeg(a: number, b: number): number {
  const diff = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(diff);
}

// =========================================================================
// PURE MONOCHROME BARCELONA STYLE (Zero garish colored blocks!)
// - High Altitude: crisp minimalist 2D real Eixample silhouettes + highlighted avenues (Diagonal, Paral·lel, Gran Via, La Rambla)
// - Close Zoom: solid opaque monochrome 3D surrounding buildings while ONLY the photorealistic Google Earth 3D hotel blooms in place!
// =========================================================================
function createPureMonochromeStyle(): StyleSpecification {
  return {
    version: 8,
    light: {
      anchor: 'viewport',
      color: '#ffffff',
      intensity: 0.56,
      position: [1.35, 225, 34],
    },
    sky: {
      'sky-color': '#050505',
      'sky-horizon-blend': 0.55,
      'horizon-color': '#101010',
      'horizon-fog-blend': 0.72,
      'fog-color': '#050505',
      'fog-ground-blend': 0.42,
    },
    sources: {
      openmaptiles: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
      'terrain-dem': {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 12,
      },
      'la-rambla': {
        type: 'geojson',
        data: LA_RAMBLA_GEOJSON,
      },
    },
    layers: [
      {
        id: 'bg',
        type: 'background',
        paint: {
          'background-color': '#060606',
        },
      },
      {
        id: 'landcover-mono',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        paint: {
          'fill-color': '#0c0c0c',
          'fill-opacity': 0.88,
        },
      },
      {
        id: 'park-mono',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: {
          'fill-color': '#111111',
          'fill-opacity': 0.78,
        },
      },
      {
        id: 'terrain-hillshade',
        type: 'hillshade',
        source: 'terrain-dem',
        paint: {
          'hillshade-illumination-direction': 315,
          'hillshade-exaggeration': 0.46,
          'hillshade-highlight-color': '#363636',
          'hillshade-shadow-color': '#000000',
          'hillshade-accent-color': '#161616',
        },
      },
      {
        id: 'water-fill',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: {
          'fill-color': '#020202',
        },
      },
      {
        id: 'water-outline',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: {
          'line-color': '#2e2e2e',
          'line-width': 1.1,
        },
      },
      // Real 2D Barcelona Eixample block silhouettes (lightweight 120fps at high altitude!)
      {
        id: 'barcelona-footprints-2d',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 12,
        paint: {
          'fill-color': '#1e1e1e',
          'fill-outline-color': '#323232',
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 12.2, 0.82, 14.8, 0.86, 15.6, 0.0],
        },
      },
      // Barcelona urban avenue hierarchy (quiet Rondas; luminous Diagonal, Gran Via, Paral·lel, Passeig de Gràcia & La Rambla!)
      {
        id: 'roads-minor',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 12,
        filter: ['in', 'class', 'minor', 'service', 'path', 'track'],
        paint: {
          'line-color': '#232323',
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.4, 15, 1.3, 18, 3.0],
        },
      },
      {
        id: 'roads-highways-muted',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 10,
        filter: ['in', 'class', 'motorway', 'trunk'],
        paint: {
          'line-color': '#272727',
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.55, 14, 1.15, 17, 2.4],
        },
      },
      {
        id: 'roads-secondary',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 11,
        filter: ['in', 'class', 'secondary', 'tertiary'],
        paint: {
          'line-color': '#4d4d4d',
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.7, 14, 1.75, 17, 4.2],
        },
      },
      {
        id: 'roads-avenues',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 10,
        filter: ['==', 'class', 'primary'],
        paint: {
          'line-color': '#8c8c8c',
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.0, 13.5, 2.45, 17, 5.6],
        },
      },
      {
        id: 'road-la-rambla',
        type: 'line',
        source: 'la-rambla',
        paint: {
          'line-color': '#9a9a9a',
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.3, 13.5, 2.5, 17, 5.5],
          'line-opacity': 0.95,
        },
      },
      // Pure Monochrome 3D Surrounding Buildings — smoothly rise ONLY when zoomed into a hotel neighborhood!
      {
        id: 'barcelona-buildings-3d',
        type: 'fill-extrusion',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 14.5,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'render_height'], 16],
            0,
            '#1b1b1b',
            16,
            '#313131',
            35,
            '#4a4a4a',
            80,
            '#686868',
            140,
            '#8b8b8b',
          ],
          'fill-extrusion-height': [
            'interpolate',
            ['linear'],
            ['zoom'],
            14.6,
            0,
            15.5,
            ['coalesce', ['get', 'render_height'], 16],
          ],
          'fill-extrusion-base': [
            'interpolate',
            ['linear'],
            ['zoom'],
            14.6,
            0,
            15.5,
            ['coalesce', ['get', 'render_min_height'], 0],
          ],
          'fill-extrusion-vertical-gradient': true,
          'fill-extrusion-opacity': 1,
        },
      },
    ],
  };
}

export function BarcelonaHistoryMap({ lang, eyebrow, items }: BarcelonaHistoryMapProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [shouldMountMap, setShouldMountMap] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const sectionRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const hotelLabelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const monumentLabelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cutoutOverlayRef = useRef<HTMLDivElement | null>(null);

  const selectedIdxRef = useRef<number | null>(null);
  const isMobileRef = useRef(false);

  useEffect(() => {
    selectedIdxRef.current = selectedIdx;
  }, [selectedIdx]);

  useEffect(() => {
    const update = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      isMobileRef.current = mobile;
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (selectedIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIdx(null);
      else if (e.key === 'ArrowRight')
        setSelectedIdx((i) => (i === null ? 0 : (i + 1) % items.length));
      else if (e.key === 'ArrowLeft')
        setSelectedIdx((i) => (i === null ? 0 : (i - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIdx, items.length]);

  const hotelData = useMemo(
    () =>
      [...items].reverse().map((item) => {
        const meta = HOTEL_GEO[item.id] ?? {
          coords: [2.1669, 41.3914] as [number, number],
          focusBearing: 0,
          focusPitch: 56,
          focusZoom: 17.5,
          cutoutImage: '/images/map-hotels/mandarin-oriental.png',
          desktopWidthPx: 205,
          mobileWidthPx: 148,
          anchorYPercent: 74,
        };
        return {
          ...item,
          ...meta,
        };
      }),
    [items]
  );

  // Preload all 4 transparent Google Earth 3D hotel PNGs once the map approaches viewport so zoom-in is instant
  useEffect(() => {
    if (!shouldMountMap) return;
    hotelData.forEach((h) => {
      const pre = new Image();
      pre.src = h.cutoutImage;
    });
  }, [shouldMountMap, hotelData]);

  // Project pins AND smoothly lock the photorealistic Google Earth 3D hotel building cutout directly onto its real map footprint!
  const updateProjectedOverlays = useCallback(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return;

    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const sel = selectedIdxRef.current;
    const mobile = isMobileRef.current;
    const zoom = map.getZoom();
    const bearing = map.getBearing();

    // 1. Overview clickable pins for Oriol's 4 hotels
    hotelData.forEach((h, idx) => {
      const el = hotelLabelRefs.current[idx];
      if (!el) return;
      const pt = map.project(h.coords);
      const inView = pt.x >= -40 && pt.x <= cw + 40 && pt.y >= -20 && pt.y <= ch + 20;
      const visible = inView && sel === null;

      if (!visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      const anchorTranslateX =
        h.id === 'mandarin-oriental'
          ? 'calc(-100% + 12.5px)'
          : h.id === 'el-palace'
            ? '-12.5px'
            : '-50%';
      el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${(pt.y - 10).toFixed(1)}px, 0) translate(${anchorTranslateX}, -100%)`;
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
    });

    // 2. Subtle monochrome monument labels (overview, desktop)
    BARCELONA_MONUMENTS.forEach((m, idx) => {
      const el = monumentLabelRefs.current[idx];
      if (!el) return;
      const pt = map.project(m.coords);
      const inView = pt.x >= 20 && pt.x <= cw - 20 && pt.y >= 20 && pt.y <= ch - 20;
      const visible = inView && sel === null && !mobile;

      if (!visible) {
        el.style.opacity = '0';
        return;
      }
      el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${(pt.y - 10).toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = '0.68';
    });

    // 3. REAL GOOGLE EARTH 3D HOTEL SUPERIMPOSITION — Locked cleanly to the hotel's exact projected 3D footprint!
    const cutEl = cutoutOverlayRef.current;
    if (cutEl) {
      if (sel !== null && hotelData[sel]) {
        const h = hotelData[sel];
        const pt = map.project(h.coords);
        const refZoom = mobile ? h.focusZoom - 0.5 : h.focusZoom;

        // Smoothly bloom in as the camera descends past z=15.0 into the neighborhood
        const zoomOpacity = Math.max(0, Math.min(1, (zoom - 14.9) / 0.95));
        // If user rotates far away from the building's isometric front angle, fade softly so it never looks misaligned
        const bDelta = bearingDeltaDeg(bearing, h.focusBearing);
        const angleOpacity = Math.max(0, Math.min(1, 1 - (bDelta - 28) / 36));
        const finalOpacity = zoomOpacity * angleOpacity;

        // Exact 1:1 zoom scale ratio so the photorealistic 3D building stays locked footprint-for-footprint to its city block!
        const zoomScale = Math.max(0.45, Math.min(2.0, Math.pow(2, zoom - refZoom)));
        const baseW = mobile ? h.mobileWidthPx : h.desktopWidthPx;
        const ox = (h.offsetXPx ?? 0) * zoomScale;
        const oy = (h.offsetYPx ?? 0) * zoomScale;

        cutEl.style.width = `${baseW}px`;
        cutEl.style.transform = `translate3d(${(pt.x + ox).toFixed(1)}px, ${(pt.y + oy).toFixed(1)}px, 0) translate(-50%, -${h.anchorYPercent}%) scale(${zoomScale.toFixed(3)})`;
        cutEl.style.opacity = finalOpacity.toFixed(3);
      } else {
        cutEl.style.opacity = '0';
      }
    }
  }, [hotelData]);

  // Lazy-mount MapLibre GL only when approaching #history so Hero & About load at 120fps
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || shouldMountMap) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldMountMap(true);
          io.disconnect();
        }
      },
      { rootMargin: '550px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldMountMap]);

  // =========================================================================
  // INITIALIZE PURE MONOCHROME BARCELONA MAP ENGINE
  // =========================================================================
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !shouldMountMap) return;

    const mobileMode = window.innerWidth < 768;
    const initial = mobileMode ? OVERVIEW_MOBILE : OVERVIEW_DESKTOP;

    const map = new maplibregl.Map({
      container,
      style: createPureMonochromeStyle(),
      center: initial.center,
      zoom: initial.zoom,
      pitch: initial.pitch,
      bearing: initial.bearing,
      minZoom: 11.0,
      maxZoom: 18.2,
      maxPitch: mobileMode ? 62 : 70,
      pixelRatio: mobileMode
        ? Math.min(window.devicePixelRatio || 1, 1.5)
        : Math.min(window.devicePixelRatio || 1, 2),
      maxTileCacheSize: mobileMode ? 22 : 80,
      fadeDuration: 0,
      refreshExpiredTiles: false,
      scrollZoom: false,
      cooperativeGestures: mobileMode, // Mobile: 1 finger scrolls the page smoothly; 2 fingers pan/zoom/rotate the 3D map like Google Maps!
      locale: {
        'CooperativeGesturesHandler.MobileHelpText': MAP_GESTURE_TEXT[lang],
      },
      dragPan: true,
      dragRotate: true,
      touchZoomRotate: true,
      touchPitch: true,
      doubleClickZoom: true,
      attributionControl: false,
    });

    mapRef.current = map;

    map.on('load', () => {
      setMapReady(true);
      updateProjectedOverlays();
    });

    map.on('move', () => {
      updateProjectedOverlays();
    });

    map.on('resize', () => {
      updateProjectedOverlays();
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [shouldMountMap, updateProjectedOverlays]);

  useEffect(() => {
    updateProjectedOverlays();
  }, [selectedIdx, hoveredIdx, updateProjectedOverlays]);

  // =========================================================================
  // SMOOTH CAMERA FLIGHT: Pure Monochrome Overview <-> Google Earth 3D Hotel Reveal
  // =========================================================================
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (selectedIdx !== null && hotelData[selectedIdx]) {
      const h = hotelData[selectedIdx];
      const mobile = isMobileRef.current;
      if (mobile) {
        map.resize();
        window.setTimeout(() => map.resize(), 320);
      }
      map.flyTo({
        center: h.coords,
        zoom: mobile ? h.focusZoom - 0.55 : h.focusZoom,
        pitch: mobile ? h.focusPitch - 2 : h.focusPitch,
        bearing: h.focusBearing,
        padding: mobile
          ? { top: 85, bottom: 12, left: 0, right: 0 }
          : { top: 100, bottom: 20, left: 30, right: 460 },
        duration: mobile ? 1050 : 1650,
        curve: mobile ? 1.15 : 1.32,
        essential: true,
      });
    } else {
      const mobile = isMobileRef.current;
      if (mobile) {
        map.resize();
        window.setTimeout(() => map.resize(), 320);
      }
      const target = mobile ? OVERVIEW_MOBILE : OVERVIEW_DESKTOP;
      map.flyTo({
        center: target.center,
        zoom: target.zoom,
        pitch: target.pitch,
        bearing: target.bearing,
        padding: { top: 0, bottom: 0, left: 0, right: 0 },
        duration: mobile ? 900 : 1350,
        curve: mobile ? 1.1 : 1.25,
        essential: true,
      });
    }
  }, [selectedIdx, mapReady, hotelData]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: map.getZoom() + delta, duration: 400 });
  };

  const handleResetView = () => {
    if (selectedIdx !== null) {
      setSelectedIdx(null);
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    const target = isMobileRef.current ? OVERVIEW_MOBILE : OVERVIEW_DESKTOP;
    map.flyTo({
      ...target,
      padding: { top: 0, bottom: 0, left: 0, right: 0 },
      duration: 1000,
    });
  };

  const activeHotel = selectedIdx !== null ? hotelData[selectedIdx] : null;

  // Keep MapLibre's mobile two-finger hint translated live when user switches language
  useEffect(() => {
    const text = MAP_GESTURE_TEXT[lang];
    const map = mapRef.current as (maplibregl.Map & { _locale?: Record<string, string> }) | null;
    if (map?._locale) {
      map._locale['CooperativeGesturesHandler.MobileHelpText'] = text;
    }
    const hintEl = mapContainerRef.current?.querySelector('.maplibregl-cooperative-gesture-screen > p');
    if (hintEl) {
      hintEl.textContent = text;
    }
  }, [lang, mapReady]);

  return (
    <div
      id="history"
      ref={sectionRef}
      data-cursor="native"
      className="relative flex min-h-[100lvh] flex-col justify-between overflow-hidden border-t border-[#1A1613]/15 bg-[#050505] text-[#F5EFE6] md:h-screen md:min-h-[680px] md:max-h-[1000px]"
    >
      {/* Top Bar: Left-aligned HISTORY (aligned with ABOUT ME & WHAT I DID) + Status / Back Button */}
      <div className="relative z-30 mx-auto flex w-full max-w-[1260px] shrink-0 flex-wrap items-center justify-between gap-4 px-6 pt-10 md:px-16 md:pr-28 md:pt-8 lg:pr-36 lg:pt-10">
        <div className="flex flex-col gap-1">
          <p className="font-display text-[11px] font-semibold tracking-[0.32em] uppercase text-[#E5B974]/95">
            {eyebrow}
          </p>
          <p className="font-display text-[10px] font-medium tracking-[0.26em] uppercase text-white/45">
            BARCELONA · 2011 — 2027
          </p>
        </div>

        <AnimatePresence mode="wait">
          {activeHotel ? (
            <motion.button
              key="back-btn"
              type="button"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.28 }}
              onClick={() => setSelectedIdx(null)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E5B974]/45 bg-[#0A0908]/92 px-4 py-1.5 font-display text-[10px] font-semibold tracking-[0.24em] uppercase text-[#E5B974] transition-colors hover:border-[#E5B974] hover:bg-[#E5B974]/15 md:backdrop-blur-md"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>BARCELONA</span>
            </motion.button>
          ) : (
            <motion.div
              key="coords-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.18em] uppercase text-white/45"
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E5B974] shadow-[0_0_8px_#E5B974]" />
              <span>41°23&apos;N · 2°10&apos;E</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ================================================================
          PURE MONOCHROME BARCELONA + REAL GOOGLE EARTH 3D HOTEL SUPERIMPOSITION
         ================================================================ */}
      <div
        className={`relative mx-auto mt-2 w-full max-w-[1440px] transition-[height] duration-300 sm:h-[580px] md:mt-2 md:h-[calc(100vh-215px)] md:min-h-[420px] md:max-h-[680px] ${
          activeHotel ? 'h-[42svh] min-h-[300px]' : 'h-[54svh] min-h-[390px]'
        }`}
      >
        {/* Soft obsidian edge vignettes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-[#050505] via-[#050505]/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-[#050505] via-[#050505]/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-16 bg-gradient-to-r from-[#050505] to-transparent xl:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-16 bg-gradient-to-l from-[#050505] to-transparent xl:block"
        />

        {/* MapLibre GL Canvas (Full Google Maps interactive pan, pinch-zoom & 3D rotate on mobile & desktop!) */}
        <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />

        {/* ================================================================
            REAL GOOGLE EARTH 3D BUILDING SUPERIMPOSITION (ONLY THE HOTEL!)
            Anchored pixel-exact to the hotel's projected coordinates on the monochrome 3D map,
            blooming smoothly in as you fly down into the hotel neighborhood!
           ================================================================ */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div
            ref={cutoutOverlayRef}
            style={{ opacity: 0 }}
            className="absolute top-0 left-0 origin-bottom will-change-transform"
          >
            {activeHotel && (
              <div className="relative flex flex-col items-center">
                {/* Subtle luminous ground contact aura beneath the real 3D building */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 left-1/2 h-10 w-[72%] -translate-x-1/2 rounded-full bg-[#E5B974]/22 blur-xl"
                />
                <img
                  key={activeHotel.cutoutImage}
                  src={activeHotel.cutoutImage}
                  alt={activeHotel.place}
                  draggable={false}
                  className="relative z-10 h-auto w-full select-none drop-shadow-[0_24px_34px_rgba(0,0,0,0.92)]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Projected Monochrome Micro-Labels for Iconic Barcelona Monuments (Overview, Desktop) */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {BARCELONA_MONUMENTS.map((m, idx) => (
            <div
              key={`mon-lbl-${m.id}`}
              ref={(el) => {
                monumentLabelRefs.current[idx] = el;
              }}
              style={{ opacity: 0 }}
              className="absolute top-0 left-0 whitespace-nowrap transition-opacity duration-300 will-change-transform"
            >
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#050505]/72 px-1.5 py-0.5 font-display text-[8px] font-medium tracking-[0.22em] uppercase text-white/70">
                <span className="h-1 w-1 rounded-full bg-white/55" />
                {m.label}
              </span>
            </div>
          ))}
        </div>

        {/* Projected Clickable Champagne-Gold Pins for Oriol's 4 Barcelona Houses */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {hotelData.map((h, idx) => {
            const isHovered = hoveredIdx === idx;
            const shortName = h.place.replace(' Barcelona', '').toUpperCase();
            const stemAlign =
              h.id === 'mandarin-oriental'
                ? 'items-end'
                : h.id === 'el-palace'
                  ? 'items-start'
                  : 'items-center';
            const stemMargin =
              h.id === 'mandarin-oriental'
                ? 'mr-[12px]'
                : h.id === 'el-palace'
                  ? 'ml-[12px]'
                  : '';
            return (
              <button
                key={`hot-lbl-${h.id}`}
                ref={(el) => {
                  hotelLabelRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                onMouseEnter={() => !isMobile && setHoveredIdx(idx)}
                onMouseLeave={() => !isMobile && setHoveredIdx(null)}
                style={{ opacity: 0 }}
                className={`group absolute top-0 left-0 flex cursor-pointer flex-col ${stemAlign} whitespace-nowrap transition-opacity duration-300 will-change-transform focus:outline-none`}
              >
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 transition-all duration-300 md:px-3 md:backdrop-blur-md ${
                    isHovered
                      ? 'scale-105 border-[#E5B974] bg-[#14100C]/96 text-[#F5EFE6] shadow-[0_6px_26px_rgba(229,185,116,0.36)]'
                      : 'border-[#E5B974]/75 bg-[#090807]/94 text-[#F5EFE6]/95 hover:border-[#E5B974] md:bg-[#080706]/88'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E5B974] shadow-[0_0_8px_#E5B974]" />
                  <span className="font-display text-[9px] font-semibold tracking-[0.2em] uppercase md:text-[10px]">
                    {shortName}
                  </span>
                </span>
                <span className={`h-3.5 w-px bg-gradient-to-b from-[#E5B974]/85 to-transparent ${stemMargin}`} />
              </button>
            );
          })}
        </div>

        {/* Minimalist 3D Camera Controls (Mobile & Desktop) */}
        <div className="pointer-events-auto absolute top-4 left-4 z-20 flex flex-col gap-1.5 sm:top-6 sm:left-5 md:left-16">
          <button
            type="button"
            onClick={() => handleZoom(0.85)}
            aria-label="Zoom in"
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-[#080808]/88 text-white/75 transition-colors hover:border-[#E5B974]/70 hover:text-[#E5B974] md:backdrop-blur-md"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-0.85)}
            aria-label="Zoom out"
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-[#080808]/88 text-white/75 transition-colors hover:border-[#E5B974]/70 hover:text-[#E5B974] md:backdrop-blur-md"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset 3D Barcelona view"
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-[#080808]/88 text-white/75 transition-colors hover:border-[#E5B974]/70 hover:text-[#E5B974] md:backdrop-blur-md"
          >
            <Compass className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Discreet open cartography credit */}
        <div className="pointer-events-none absolute right-5 bottom-2 z-10 font-mono text-[8.5px] tracking-[0.08em] text-white/25 md:right-10">
          © OpenStreetMap · OpenFreeMap
        </div>

        {/* ================================================================
            SLEEK EDITORIAL HOTEL CARD (Desktop: beside 3D building; Mobile: cleanly below map so building is 100% unobstructed!)
           ================================================================ */}
        <AnimatePresence mode="wait">
          {activeHotel && selectedIdx !== null && (
            <motion.div
              key={`desktop-${activeHotel.id}`}
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto absolute top-1/2 right-20 z-30 hidden w-[405px] -translate-y-1/2 md:block lg:right-28 lg:w-[430px]"
            >
              <div className="overflow-hidden border border-[#E5B974]/35 bg-[#0A0908]/88 p-8 shadow-[0_24px_64px_rgba(0,0,0,0.65)] backdrop-blur-xl">
                <div className="flex flex-col">
                  {/* Monumental Years + GPS */}
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-condensed text-[clamp(1.9rem,3.8vw,2.9rem)] font-extrabold leading-none tracking-[0.06em] uppercase text-[#E5B974]">
                      {activeHotel.period}
                    </span>
                    <span className="font-mono text-[9px] tracking-[0.14em] uppercase text-white/45">
                      {activeHotel.coordsLabel}
                    </span>
                  </div>

                  {/* Hotel Name */}
                  <h3 className="mt-2.5 font-display text-[clamp(1.25rem,2.1vw,1.8rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-[#F5EFE6]">
                    {activeHotel.place}
                  </h3>

                  {/* Role + District */}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-display text-[10px] font-semibold tracking-[0.18em] uppercase">
                    <span className="text-[#E5B974]/90">{activeHotel.role}</span>
                    <span className="text-white/30">·</span>
                    <span className="text-white/55">{activeHotel.district}</span>
                  </div>

                  {/* Authentic LinkedIn Description */}
                  <p className="mt-3.5 border-t border-white/12 pt-3.5 text-[14px] leading-relaxed text-[#F1E6D4]/88">
                    {activeHotel.summary}
                  </p>

                  {/* Navigation Controls */}
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setSelectedIdx(null)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-display text-[10px] font-semibold tracking-[0.22em] uppercase text-white/55 transition-colors hover:text-[#E5B974]"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      <span>BARCELONA</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIdx((selectedIdx - 1 + hotelData.length) % hotelData.length)
                        }
                        aria-label="Previous house"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/18 text-white/75 transition-colors hover:border-[#E5B974] hover:text-[#E5B974]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="font-display text-[10px] font-semibold tracking-[0.2em] text-white/55">
                        0{selectedIdx + 1} / 0{hotelData.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedIdx((selectedIdx + 1) % hotelData.length)}
                        aria-label="Next house"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/18 text-white/75 transition-colors hover:border-[#E5B974] hover:text-[#E5B974]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Hotel Card cleanly BELOW the 3D map (zero overlap with the 3D building!) */}
      <AnimatePresence mode="wait">
        {activeHotel && selectedIdx !== null && (
          <motion.div
            key={`mobile-${activeHotel.id}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-30 mx-auto w-full max-w-[1260px] px-4 pt-2 pb-16 md:hidden"
          >
            <div className="overflow-hidden border border-[#E5B974]/35 bg-[#0A0908]/95 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.6)]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-condensed text-[1.75rem] font-extrabold leading-none tracking-[0.06em] uppercase text-[#E5B974]">
                  {activeHotel.period}
                </span>
                <span className="font-mono text-[8.5px] tracking-[0.14em] uppercase text-white/45">
                  {activeHotel.coordsLabel}
                </span>
              </div>

              <h3 className="mt-1.5 font-display text-[1.2rem] font-semibold leading-[1.1] tracking-[-0.02em] text-[#F5EFE6]">
                {activeHotel.place}
              </h3>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-display text-[9.5px] font-semibold tracking-[0.16em] uppercase">
                <span className="text-[#E5B974]/90">{activeHotel.role}</span>
                <span className="text-white/30">·</span>
                <span className="text-white/55">{activeHotel.district}</span>
              </div>

              <p className="mt-2.5 border-t border-white/12 pt-2.5 text-[12px] leading-relaxed text-[#F1E6D4]/88">
                {activeHotel.summary}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedIdx(null)}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-display text-[9.5px] font-semibold tracking-[0.22em] uppercase text-white/60 transition-colors hover:text-[#E5B974]"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>BARCELONA</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIdx((selectedIdx - 1 + hotelData.length) % hotelData.length)
                    }
                    aria-label="Previous house"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/18 text-white/75"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-display text-[10px] font-semibold tracking-[0.2em] text-white/55">
                    0{selectedIdx + 1} / 0{hotelData.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIdx((selectedIdx + 1) % hotelData.length)}
                    aria-label="Next house"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/18 text-white/75"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom 5-House Quick Selector Bar (hidden on mobile while viewing an active hotel card so both fit on one screen) */}
      <div
        className={`relative z-20 mx-auto w-full max-w-[1260px] shrink-0 px-4 pt-2 pb-16 md:block md:px-24 md:pt-3 md:pb-8 lg:pb-10 ${
          activeHotel ? 'hidden' : 'block'
        }`}
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 md:gap-3">
          {hotelData.map((item, idx) => {
            const isSelected = selectedIdx === idx;
            const shortName = item.place.replace(' Barcelona', '');
            return (
              <button
                key={`bar-${item.id}`}
                type="button"
                onClick={() => setSelectedIdx((prev) => (prev === idx ? null : idx))}
                onMouseEnter={() => !isMobile && setHoveredIdx(idx)}
                onMouseLeave={() => !isMobile && setHoveredIdx(null)}
                className={`group flex cursor-pointer flex-col items-start gap-0.5 border px-3 py-2 text-left transition-all duration-300 focus:outline-none md:gap-1 md:px-4 md:py-3 ${
                  isSelected
                    ? 'border-[#E5B974]/80 bg-[#E5B974]/12'
                    : 'border-white/12 bg-white/[0.02] hover:border-[#E5B974]/45 hover:bg-white/[0.05]'
                }`}
              >
                <span
                  className={`font-display text-[9.5px] font-semibold tracking-[0.22em] uppercase transition-colors ${
                    isSelected ? 'text-[#E5B974]' : 'text-white/45 group-hover:text-[#E5B974]/85'
                  }`}
                >
                  {item.period}
                </span>
                <span
                  className={`font-display text-[12.5px] font-semibold tracking-[-0.01em] transition-colors md:text-[13.5px] ${
                    isSelected ? 'text-[#F5EFE6]' : 'text-white/78 group-hover:text-white'
                  }`}
                >
                  {shortName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
