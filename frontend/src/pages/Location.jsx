import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import heroFallback from "../assets/img/library4.jpg";
import "../styles/location.css";

export default function Location() {
  const readUser = useCallback(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  const [user, setUser] = useState(() => readUser());
  const [coords, setCoords] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const mapRef = useRef(null);

  // Keep user/address in sync if updated from Profile during the session
  useEffect(() => {
    const refreshUser = () => setUser(readUser());
    const onFocus = () => refreshUser();
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", refreshUser);
    };
  }, [readUser]);

  // If no address, try browser geolocation once
  useEffect(() => {
    const address = user?.address || user?.user?.address || "";
    if (address || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setCoords(null),
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 8000 }
    );
  }, [user]);

  // Lazy-render the map only when visible (reduces initial load)
  useEffect(() => {
    const node = mapRef.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        setShowMap(true);
        observer.disconnect();
      }
    }, { rootMargin: '200px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const address = user?.address || user?.user?.address || "";
  const query = encodeURIComponent(address || "public library near me");
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;

  const embedSrc = useMemo(() => {
    if (apiKey) {
      if (address) {
        return `https://www.google.com/maps/embed/v1/search?key=${apiKey}&zoom=12&q=library+near+${encodeURIComponent(address)}`;
      }
      if (coords) {
        return `https://www.google.com/maps/embed/v1/search?key=${apiKey}&q=libraries&center=${coords.lat},${coords.lng}&zoom=12`;
      }
    }
    // No key fallback
    if (address) return `https://maps.google.com/maps?q=library%20near%20${encodeURIComponent(address)}&t=&z=12&ie=UTF8&iwloc=&output=embed`;
    if (coords) return `https://maps.google.com/maps?q=libraries%20near%20${coords.lat},${coords.lng}&t=&z=12&ie=UTF8&iwloc=&output=embed`;
    return `https://maps.google.com/maps?q=library%20near%20me&t=&z=12&ie=UTF8&iwloc=&output=embed`;
  }, [apiKey, address, coords]);

  const [bgUrl, setBgUrl] = useState(heroFallback);

  // Try to use the Gemini image if available; gracefully fall back
  useEffect(() => {
    let isMounted = true;
    const candidates = [
      "/assets/Gemini_Generated_Image_d1eccmd1eccmd1ec.png",
      "/dist/assets/Gemini_Generated_Image_d1eccmd1eccmd1ec.png",
    ];
    const tryLoad = (index = 0) => {
      if (index >= candidates.length) return;
      const img = new Image();
      img.onload = () => { if (isMounted) setBgUrl(candidates[index]); };
      img.onerror = () => tryLoad(index + 1);
      img.src = candidates[index];
    };
    tryLoad(0);
    return () => { isMounted = false; };
  }, []);

  return (
    <main className="location-page" style={{ background: `linear-gradient(rgba(15,23,42,0.35), rgba(15,23,42,0.35)), url('${bgUrl}') center/cover no-repeat fixed` }}>
      <div className="location-container">
        <h1 className="location-title">Nearby Libraries</h1>
        <p className="location-subtext">
          <span>
            {address
              ? `Showing libraries near: ${address}`
              : "No saved address. Showing libraries near your device location (if allowed)."}
          </span>
          <button type="button" className="location-refresh" onClick={() => setUser(readUser())}>
            Refresh
          </button>
        </p>
        <div ref={mapRef} className="location-card">
          {showMap ? (
            <iframe
              title="Nearby Libraries"
              width="100%"
              height="600"
              style={{ border: 0, display: 'block' }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={embedSrc}
            />
          ) : (
            <div className="location-loader">
              Loading map…
            </div>
          )}
        </div>
      </div>
    </main>
  );
}


