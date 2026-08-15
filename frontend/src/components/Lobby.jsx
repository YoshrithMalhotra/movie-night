import React, { useState } from "react";
import { Copy, RotateCcw, X, Heart, PartyPopper, Star, Flame, Ghost, Rocket, Laugh, Skull, Wand2 } from "lucide-react";
import { colors } from "../theme.js";
import MovieCard from "./MovieCard.jsx";
import StreamingBadges from "./StreamingBadges.jsx";

const GENRE_ICON = {
  Action: Flame, Romance: Heart, Horror: Ghost, "Science Fiction": Rocket,
  Comedy: Laugh, Thriller: Skull, Fantasy: Wand2, Drama: Star,
};

export default function Lobby({ roomCode, memberId, members, deck, index, votes, matches, onSwipe, onLoadMore, onLeave }) {
  const [copied, setCopied] = useState(false);
  const finished = index >= deck.length;
  const current = deck[index];
  const votesForCurrent = current ? (votes[current.id] || {}) : {};
  const yesSoFar = Object.values(votesForCurrent).filter(Boolean).length;
  const majorityCount = Math.floor((members.length || 1) / 2) + 1;

  function copyCode() {
    navigator.clipboard?.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div style={{ width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 14, position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 11, color: colors.textFaint, textTransform: "uppercase", letterSpacing: 1 }}>Room code</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="display" style={{ fontSize: 26, letterSpacing: 3, color: colors.gold }}>{roomCode}</span>
            <button onClick={copyCode} style={{ background: colors.card, border: `1px solid ${colors.cardBorder}`, borderRadius: 8, padding: 6, color: colors.textDim, display: "flex" }} aria-label="Copy room code">
              <Copy size={15} />
            </button>
          </div>
        </div>
        <button onClick={onLeave} style={{ background: "transparent", border: "none", color: colors.textDim, fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
          <RotateCcw size={14} /> Leave
        </button>
      </div>

      {copied && <div style={{ position: "absolute", top: -6, right: 0, fontSize: 11, color: colors.green }}>Copied</div>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {members.map((m) => {
          const voted = current ? votes[current.id]?.[m.id] !== undefined : false;
          return (
            <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 6, background: colors.card, border: `1px solid ${colors.cardBorder}`, borderRadius: 20, padding: "5px 10px", fontSize: 12 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: m.online ? colors.green : colors.textFaint, opacity: voted || finished ? 1 : 0.5 }} />
              {m.name}{m.id === memberId ? " (you)" : ""}
            </div>
          );
        })}
      </div>

      {!finished && current && (
        <>
          <MovieCard movie={current} onSwipe={onSwipe} />
          <div style={{ textAlign: "center", fontSize: 12, color: colors.textDim }}>
            {yesSoFar}/{members.length} in \u2014 needs {majorityCount} to match
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 22 }}>
            <button onClick={() => onSwipe(current, false)} aria-label="Pass" style={{ width: 56, height: 56, borderRadius: "50%", background: colors.card, border: `1px solid ${colors.inputBorder}`, color: colors.red, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <X size={26} />
            </button>
            <button onClick={() => onSwipe(current, true)} aria-label="Like" style={{ width: 62, height: 62, borderRadius: "50%", background: colors.gold, border: "none", color: colors.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Heart size={24} fill={colors.bg} />
            </button>
          </div>
          <div style={{ height: 4, borderRadius: 4, background: "#1B1F31", overflow: "hidden" }}>
            <div style={{ height: "100%", background: colors.gold, transition: "width 0.3s ease", width: `${(index / deck.length) * 100}%` }} />
          </div>
        </>
      )}

      {finished && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center", padding: "40px 6px" }}>
          <PartyPopper size={30} color={colors.gold} />
          <h2 className="display" style={{ fontSize: 28, margin: "4px 0 0" }}>That's the stack</h2>
          {matches.length === 0 ? (
            <p style={{ fontSize: 14, color: colors.textDim }}>No matches yet from this batch.</p>
          ) : (
            <>
              <p style={{ fontSize: 14, color: colors.textDim }}>
                {matches.length} movie{matches.length > 1 ? "s" : ""} your room matched on:
              </p>
              <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
                {matches.map((mv) => {
                  const genre = (mv.genres && mv.genres[0]) || "Drama";
                  const Icon = GENRE_ICON[genre] || Star;
                  return (
                    <div key={mv.id} style={{ display: "flex", alignItems: "center", gap: 12, background: colors.card, border: `1px solid ${colors.cardBorder}`, borderRadius: 12, padding: 10, textAlign: "left" }}>
                      <div style={{ width: 46, height: 46, borderRadius: 8, flexShrink: 0, background: "linear-gradient(160deg, #1B2A4A, #0B0E1A)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Icon size={20} color="rgba(255,255,255,0.85)" strokeWidth={1.4} />
                      </div>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{mv.title}</div>
                        <StreamingBadges providers={mv.providers} small />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          <button
            onClick={onLoadMore}
            style={{ width: "100%", background: colors.gold, color: colors.bg, border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 700, fontSize: 15, marginTop: 8 }}
          >
            Load more movies
          </button>
        </div>
      )}
    </div>
  );
}
