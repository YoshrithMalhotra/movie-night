import React from "react";
import { providerColor } from "../theme.js";

export default function StreamingBadges({ providers, small }) {
  if (!providers || providers.length === 0) {
    return (
      <div style={{ fontSize: small ? 10 : 11, color: "#5C6180", marginTop: small ? 4 : 10 }}>
        Not currently streaming
      </div>
    );
  }

  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: small ? 4 : 10 }}>
      {providers.map((name) => (
        <span
          key={name}
          style={{
            fontSize: small ? 10 : 11,
            fontWeight: 600,
            padding: small ? "2px 7px" : "3px 9px",
            borderRadius: 20,
            color: "#0B0E1A",
            background: providerColor(name),
          }}
        >
          {name}
        </span>
      ))}
    </div>
  );
}
