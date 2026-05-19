import { useEffect, useRef } from "react";

export default function VideoPlayer({ stream, label, muted = false, mirrored = false, style = {} }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream || null;
  }, [stream]);

  return (
    <div style={{
      position: "relative", borderRadius: 14, overflow: "hidden",
      background: "#0a0f1e", border: "1px solid rgba(255,255,255,0.07)",
      display: "flex", alignItems: "center", justifyContent: "center",
      ...style,
    }}>
      {stream ? (
        <video ref={ref} autoPlay playsInline muted={muted}
          style={{ width: "100%", height: "100%", objectFit: "cover", transform: mirrored ? "scaleX(-1)" : "none" }} />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(139,92,246,0.15)", border: "2px solid rgba(139,92,246,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.75rem" }}>👤</div>
          <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.35)" }}>{label}</span>
        </div>
      )}
      {label && (
        <div style={{
          position: "absolute", bottom: 10, left: 12,
          background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)",
          padding: "3px 10px", borderRadius: 20, fontSize: "0.7rem", color: "#f1f5f9",
        }}>{label}</div>
      )}
    </div>
  );
}
