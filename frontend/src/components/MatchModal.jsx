import React from "react";
import { ArrowRight, Star, Flame, Heart, Ghost, Rocket, Laugh, Skull, Wand2 } from "lucide-react";
import { colors } from "../theme.js";
import StreamingBadges from "./StreamingBadges.jsx";

const GENRE_ICON = {
  Action: Flame, Romance: Heart, Horror: Ghost, "Science Fiction": Rocket,
  Comedy: Laugh, Thriller: Skull, Fantasy: Wand2, Drama: Star,
};

export default function MatchModal({ movie, onClose }) {
  const genre = (movie.genres && movie.genres[0]) || "Drama";
  const Icon = GENRE_ICON[genre] || Star;
  const year = movie.releaseDate ? movie.releaseDate.slice(0, 4) : "";

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,6,12,0.82)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }}>
      <div style={{ animation: "popIn 0.25s ease", background: colors.card, border: `1px solid ${colors.inputBorder}`, borderRadius: 20, padding: "26px 24px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, maxWidth: 300, textAlign: "center" }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 4 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className="bulb" style={{ width: 8, height: 8, borderRadius: "50%", background: colors.gold, animationDelay: `${i * 0.09}s` }} />
          ))}
        </div>
        <div className="display" style={{ fontSize: 30, color: colors.gold, marginBottom: 6 }}>IT'S A MATCH</div>
        <div style={{ width: 90, height: 90, borderRadius: 8, background: "linear-gradient(160deg, #1B2A4A, #0B0E1A)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={40} color="rgba(255,255,255,0.85)" strokeWidth={1.4} />
        </div>
        <h3 style={{ fontSize: 18, margin: "6px 0 0", fontWeight: 700 }}>{movie.title}</h3>
        <div style={{ fontSize: 12, color: colors.textDim }}>{year} \u00b7 {genre}</div>
        <StreamingBadges providers={movie.providers} />
        <div style={{ marginTop: 12 }}>
          <button
            onClick={onClose}
            style={{ background: "transparent", color: colors.text, border: `1px solid ${colors.inputBorder}`, borderRadius: 10, padding: "10px 16px", fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
          >
            Keep swiping <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
