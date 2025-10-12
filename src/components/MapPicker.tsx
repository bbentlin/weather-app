"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import type * as L from "leaflet";

type Props = {
  initial: { lat: number; lon: number };
  onChange: (lat: number, lon: number) => void;
  height?: number;
  radar?: boolean;
  animateRadar?: boolean;
  radarOpacity?: number;
  radarStepMs?: number;
  showRadarControls?: boolean;
  showLayerControls?: boolean; 
};

type Frame = { time: number; path: string };

interface TileLayerWithOpacity extends L.TileLayer {
  _targetOpacity?: number;
}

export default function MapPicker({
  initial,
  onChange,
  height = 360,
  radar = true,
  animateRadar = true,
  radarOpacity = 0.7,
  radarStepMs = 800,
  showRadarControls = true,
  showLayerControls = true, 
}: Props) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const framesRef = useRef<Frame[]>([]);
  const layersCtrlRef = useRef<L.Control.Layers | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const radarGroupRef = useRef<L.LayerGroup | null>(null);
  const radarLayersRef = useRef<TileLayerWithOpacity[]>([]);
  const radarLoadedRef = useRef<boolean[]>([]);

  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(animateRadar);

  const urlForPath = (path: string) =>
    `https://tilecache.rainviewer.com/v2/radar/${path}/512/{z}/{x}/{y}/2/1_1.png`;

  const showFrame = useCallback((idx: number) => {
    const layers = radarLayersRef.current;
    if (!layers.length) return;
    const clamped = Math.max(0, Math.min(idx, layers.length - 1));
    layers.forEach((lyr, i) => {
      try {
        lyr.setOpacity(i === clamped ? (lyr._targetOpacity ?? 0.7) : 0);
        if (i === clamped && lyr.bringToFront) lyr.bringToFront();
      } catch {
        // Ignore errors
      }
    });
  }, []);

  useEffect(() => {
    let LeafletLib: typeof L;
    let cancelled = false;

    const resetContainer = () => {
      const el = mapElRef.current;
      if (!el) return;
      try {
        el.replaceChildren();
      } catch {
        el.innerHTML = "";
      }
      const leafletEl = el as HTMLElement & { _leaflet_id?: number };
      if (leafletEl._leaflet_id) {
        try {
          delete leafletEl._leaflet_id;
        } catch {
          const parent = el.parentElement;
          if (parent) {
            const fresh = el.cloneNode(false) as HTMLDivElement;
            parent.replaceChild(fresh, el);
            mapElRef.current = fresh;
          }
        }
      }
    };

    (async () => {
      const mod = await import("leaflet");
      if (cancelled) return;
      LeafletLib = mod.default || mod;

      resetContainer();
      const container = mapElRef.current!;
      if (!container) return;

      const icon = LeafletLib.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      const streets = LeafletLib.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      });
      const satellite = LeafletLib.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles &copy; Esri",
          maxZoom: 19,
        }
      );
      const topo = LeafletLib.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
        attribution: "Map data: &copy; OpenStreetMap contributors, SRTM",
        maxZoom: 17,
      });

      const baseLayers: Record<string, L.TileLayer> = {
        "Streets (OSM)": streets,
        "Satellite (Esri)": satellite,
        "Topographic (OTM)": topo,
      };

      const map = LeafletLib.map(container, {
        center: [initial.lat, initial.lon],
        zoom: 6,
        zoomControl: true,
        preferCanvas: false,
        fadeAnimation: true,
        zoomAnimation: true,
      });
      
      if (cancelled) {
        try { map.remove(); } catch { /* ignore */ }
        return;
      }
      
      mapRef.current = map;
      streets.addTo(map);

      if (showLayerControls) {
        const ctrl = LeafletLib.control.layers(baseLayers, {}, { collapsed: false, position: "topright" });
        ctrl.addTo(map);
        layersCtrlRef.current = ctrl;
      }

      if (radar) {
        try {
          const res = await fetch("https://api.rainviewer.com/public/weather-maps.json", { cache: "no-store" });
          if (cancelled) return;
          if (res.ok) {
            const j = await res.json();
            const past: Frame[] = (j?.radar?.past ?? []).slice(-6);
            const nowcast: Frame[] = j?.radar?.nowcast ?? [];
            const frames: Frame[] = [...past, ...nowcast];
            framesRef.current = frames;

            radarGroupRef.current?.remove();
            radarLayersRef.current.forEach((lyr) => lyr.remove());
            radarLayersRef.current = [];
            radarLoadedRef.current = [];

            const group = LeafletLib.layerGroup([]);
            radarGroupRef.current = group;
            group.addTo(map);
            
            if (layersCtrlRef.current) {
              layersCtrlRef.current.addOverlay(group, "Radar");
            }

            frames.forEach((f, i) => {
              const tl = LeafletLib.tileLayer(urlForPath(f.path), {
                opacity: 0,
                crossOrigin: true,
              }) as TileLayerWithOpacity;
              
              tl._targetOpacity = radarOpacity;
              let pending = 0;
              
              tl.on("loading", () => { pending++; });
              tl.on("load", () => {
                pending = Math.max(0, pending - 1);
                if (pending === 0) radarLoadedRef.current[i] = true;
              });

              tl.addTo(group);
              radarLayersRef.current.push(tl);
              radarLoadedRef.current.push(false);
            });

            const last = Math.max(frames.length - 1, 0);
            setFrameIdx(last);
            showFrame(last);
          }
        } catch {
          if (cancelled || !mapRef.current) return;
          const tl = LeafletLib.tileLayer(
            "https://tilecache.rainviewer.com/v2/radar/nowcast_0/512/{z}/{x}/{y}/2/1_1.png",
            { opacity: radarOpacity, crossOrigin: true }
          ) as TileLayerWithOpacity;
          
          tl.addTo(mapRef.current);
          radarGroupRef.current = LeafletLib.layerGroup([tl]).addTo(mapRef.current);
          if (layersCtrlRef.current) layersCtrlRef.current.addOverlay(radarGroupRef.current, "Radar");
          radarLayersRef.current = [tl];
          radarLoadedRef.current = [true];
          framesRef.current = [];
        }
      }

      const marker = LeafletLib.marker([initial.lat, initial.lon], { draggable: true, icon }).addTo(map);
      markerRef.current = marker;
      
      marker.on("dragend", () => {
        const { lat, lng } = marker.getLatLng();
        onChange(lat, lng);
      });
      
      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onChange(e.latlng.lat, e.latlng.lng);
      });
    })();

    return () => {
      cancelled = true;
      try {
        if (timerRef.current) clearInterval(timerRef.current);
        radarGroupRef.current?.remove();
        radarLayersRef.current.forEach((lyr) => lyr.remove());
        radarLayersRef.current = [];
        radarLoadedRef.current = [];
        layersCtrlRef.current?.remove();
        markerRef.current = null;
        if (mapRef.current) {
          mapRef.current.off();
          mapRef.current.remove();
          mapRef.current = null;
        }
        const el = mapElRef.current;
        if (el) {
          try { el.replaceChildren(); } catch { el.innerHTML = ""; }
          const leafletEl = el as HTMLElement & { _leaflet_id?: number };
          try { delete leafletEl._leaflet_id; } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
    };
  }, [initial.lat, initial.lon, onChange, radar, radarOpacity, showLayerControls, showFrame]);

  useEffect(() => {
    if (!radar || !animateRadar) return;
    if (timerRef.current) clearInterval(timerRef.current);
    if (!playing) return;

    const tick = () => {
      const layers = radarLayersRef.current;
      if (!layers.length) return;

      let next = (frameIdx + 1) % layers.length;
      const N = layers.length;
      let tries = 0;
      while (tries < N && !radarLoadedRef.current[next]) {
        next = (next + 1) % layers.length;
        tries++;
      }
      setFrameIdx(next);
      showFrame(next);
    };

    timerRef.current = setInterval(tick, Math.max(200, radarStepMs));
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [radar, animateRadar, radarStepMs, playing, frameIdx, showFrame]);

  const onScrub = (idx: number) => {
    setFrameIdx(idx);
    showFrame(idx);
  };

  const frameTimeLabel = (() => {
    const frames = framesRef.current;
    if (!frames.length) return "Radar";
    const t = frames[frameIdx]?.time;
    if (!t) return "Radar";
    try {
      const d = new Date(t * 1000);
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
        timeZone: tz,
        timeZoneName: "short",
      }).format(d);
    } catch {
      return "Radar";
    }
  })();

  return (
    <div
      style={{ height }}
      className="relative rounded-2xl overflow-hidden ring-1 ring-black/10 dark:ring-white/10"
    >
      <div ref={mapElRef} className="absolute inset-0 z-0" />

      {radar && showRadarControls && (
        <div className="absolute left-2 right-2 bottom-2 sm:left-3 sm:right-3 sm:bottom-3 z-[1001] pointer-events-none">
          <div className="flex items-center gap-2 rounded-xl px-2 py-1.5 bg-white/80 dark:bg-black/60 backdrop-blur ring-1 ring-black/10 dark:ring-white/15 pointer-events-auto">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15"
              title={playing ? "Pause" : "Play"}
            >
              {playing ? "Pause" : "Play"}
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(framesRef.current.length - 1, 0)}
              step={1}
              value={Math.min(frameIdx, Math.max(framesRef.current.length - 1, 0))}
              onChange={(e) => onScrub(Number(e.target.value))}
              className="flex-1 accent-sky-600"
            />
            <span className="text-xs tabular-nums opacity-80 min-w-[64px] text-right">{frameTimeLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
}