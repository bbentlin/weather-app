export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = searchParams.get("lat");
    const lon = searchParams.get("lon");

    if (!lat || !lon) {
      return NextResponse.json({ name: null }, { status: 400 });
    }

    // Use Nominatim (OpenStreetMap) for reverse geocoding
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("lat", lat);
    url.searchParams.set("lon", lon);
    url.searchParams.set("format", "json");
    url.searchParams.set("zoom", "10"); // City-level detail

    const res = await fetch(url.toString(), { 
      cache: "no-store",
      headers: {
        'User-Agent': 'WeatherApp/1.0',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      }
    });

    if (!res.ok) {
      console.error(`Nominatim reverse geocode failed: ${res.status}`);
      return NextResponse.json({ name: `Location (${Number(lat).toFixed(2)}, ${Number(lon).toFixed(2)})` }, { status: 200 });
    }

    const data = await res.json();
    
    // Extract meaningful location name
    const address = data.address || {};
    const name = address.city 
      || address.town 
      || address.village 
      || address.county 
      || address.state 
      || data.display_name?.split(',')[0]
      || `Location (${Number(lat).toFixed(2)}, ${Number(lon).toFixed(2)})`;
    
    const parts = [
      name,
      address.state,
      address.country
    ].filter(Boolean);

    const fullName = parts.join(", ");
    
    console.log(`Reverse geocoded: ${lat},${lon} -> ${fullName}`);
    
    return NextResponse.json({ name: fullName }, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      }
    });
  } catch (error) {
    console.error("Reverse geocode error:", error);
    const lat = new URL(req.url).searchParams.get("lat");
    const lon = new URL(req.url).searchParams.get("lon");
    return NextResponse.json({ 
      name: `Location (${Number(lat).toFixed(2)}, ${Number(lon).toFixed(2)})` 
    }, { status: 200 });
  }
}