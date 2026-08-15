import React, { useState } from "react";
import { Clapperboard, Popcorn } from "lucide-react";
import { colors } from "../theme.js";

export default function Home({ onCreate, onJoin, busy, error }) {
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [mode, setMode] = useState("create"); // create | join

  function submit() {
    if (!name.trim()) return;
    if (mode === "create") {
      onCreate(name.trim());
    } else {
      if (!joinCode.trim()) return;
      onJoin(joinCode.trim().toUpperCase(), name.trim());
    }
  }

  return (
    <div style={{ width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, paddingTop: 30 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
        <Clapperboard size={40} color={colors.gold} strokeWidth={1.6} />
        <h1 className="display" style={{ fontSize: 40, margin: 0 }}>MOVIE NIGHT</h1>
        <p style={{ fontSize: 14, color: colors.textDim, margin: 0, lineHeight: 1.5, maxWidth: 300 }}>
          Swipe through movies with your friends until everyone lands on the same one.
        </p>
      </div>

      <div style={{ width: "100%", background: colors.card, border: `1px solid ${colors.cardBorder}`, borderRadius: 16, padding: 22, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <TabButton active={mode === "create"} onClick={() => setMode("create")}>New room</TabButton>
          <TabButton active={mode === "join"} onClick={() => setMode("join")}>Join room</TabButton>
        </div>

        <input
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={inputStyle}
        />

        {mode === "join" && (
          <input
            placeholder="Room code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={6}
            style={{ ...inputStyle, letterSpacing: 2 }}
          />
        )}

        {error && <div style={{ fontSize: 12.5, color: colors.red }}>{error}</div>}

        <button
          onClick={submit}
          disabled={busy}
          style={{
            width: "100%", background: colors.gold, color: colors.bg, border: "none",
            borderRadius: 10, padding: "13px 16px", fontWeight: 700, fontSize: 15,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            opacity: busy ? 0.7 : 1,
          }}
        >
          <Popcorn size={18} /> {busy ? "One sec..." : mode === "create" ? "Start a room" : "Join room"}
        </button>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1, padding: "8px 10px", borderRadius: 8, fontSize: 13, fontWeight: 600,
        background: active ? "rgba(242,179,61,0.15)" : "transparent",
        color: active ? colors.gold : colors.textDim,
        border: `1px solid ${active ? "transparent" : colors.cardBorder}`,
      }}
    >
      {children}
    </button>
  );
}

const inputStyle = {
  width: "100%", background: colors.bg, border: `1px solid ${colors.inputBorder}`,
  borderRadius: 10, padding: "11px 12px", color: colors.text, fontSize: 14,
};
