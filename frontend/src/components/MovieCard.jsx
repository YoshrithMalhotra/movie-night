import React, { useRef, useState } from "react";
import { Star, Flame, Heart, Ghost, Rocket, Laugh, Skull, Wand2 } from "lucide-react";
import { colors } from "../theme.js";
import StreamingBadges from "./StreamingBadges.jsx";

const GENRE_ICON = {
  Action: Flame, Romance: Heart, Horror: Ghost, "Science Fiction": Rocket,
  Comedy: Laugh, Thriller: Skull, Fantasy: Wand2, Drama: Star,
};

const POSTER_IMG_BASE = "https://image.tmdb.org/t/p/w500";

export default function MovieCard({ movie, onSwipe }) {
  const dragState = useRef({ dragging: false, startX: 0, dx: 0 });
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);

  function onPointerDown(e) {
    dragState.current = { dragging: true, startX: e.clientX, dx: 0 };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e) {
    if (!dragState.current.dragging) return;
    const dx = e.clientX - dragState.current.startX;
    dragState.current.dx = dx;
    setDx(dx);
  }
  function onPointerUp() {
    if (!dragState.current.dragging) return;
    const finalDx = dragState.current.dx;
    dragState.current.dragging = false;
    setDragging(false);
    if (finalDx > 110) onSwipe(movie, true);
    else if (finalDx < -110) onSwipe(movie, false);
    else setDx(0);
  }

  const rotate = Math.max(-14, Math.min(14, dx / 12));
  const genre = (movie.genres && movie.genres[0]) || "Drama";
  const Icon = GENRE_ICON[genre] || Star;
  const year = movie.releaseDate ? movie.releaseDate.slice(0, 4) : "";

  return (
    <div style={{ position: "relative", height: 430 }}>
      <div style={{ position: "absolute", inset: 10, borderRadius: 18, background: colors.card, border: `1px solid #1E2338`, transform: "scale(0.96) translateY(8px)" }} />
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{
          position: "absolute", inset: 0, borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)",
          display: "flex", flexDirection: "column", overflow: "hidden", touchAction: "none", userSelect: "none",
          transform: `translateX(${dx}px) rotate(${rotate}deg)`,
          transition: dragging ? "none" : "transform 0.25s ease",
          background: movie.posterPath
            ? `linear-gradient(180deg, rgba(11,14,26,0.15), rgba(11,14,26,0.9)), url(${POSTER_IMG_BASE}${movie.posterPath}) center/cover`
            : "linear-gradient(160deg, #1B2A4A, #0B0E1A)",
        }}
      >
        {dx > 40 && <Stamp text="IN" color={colors.green} side="left" />}
        {dx < -40 && <Stamp text="PASS" color={colors.red} side="right" />}

        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {!movie.posterPath && <Icon size={54} color="rgba(255,255,255,0.85)" strokeWidth={1.3} />}
        </div>

        <div style={{ background: "rgba(11,14,26,0.72)", padding: "16px 18px 22px", borderTop: "1px dashed rgba(255,255,255,0.15)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: colors.gold, background: "rgba(242,179,61,0.15)", padding: "3px 9px", borderRadius: 20 }}>{genre}</span>
            <span style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 3, color: "#D7D9E3" }}>
              <Star size={11} fill={colors.gold} color={colors.gold} /> {movie.voteAverage?.toFixed?.(1) ?? "-"}
            </span>
          </div>
          <h2 className="display" style={{ fontSize: 24, margin: "0 0 2px", color: "#FFFFFF" }}>{movie.title}</h2>
          <div style={{ fontSize: 12, color: colors.textDim }}>{year}</div>
          <p style={{ fontSize: 12.5, color: "#C7CADB", lineHeight: 1.5, margin: "8px 0 0" }}>
            {movie.overview?.length > 140 ? movie.overview.slice(0, 140) + "\u2026" : movie.overview}
          </p>
          <StreamingBadges providers={movie.providers} />
        </div>
      </div>
    </div>
  );
}

function Stamp({ text, color, side }) {
  return (
    <div style={{
      position: "absolute", top: 24, [side]: 20, fontSize: 20, fontWeight: 800,
      padding: "4px 10px", border: `3px solid ${color}`, color, borderRadius: 8,
      transform: "rotate(-12deg)", zIndex: 3,
    }}>
      {text}
    </div>
  );
}
