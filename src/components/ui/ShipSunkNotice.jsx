import { useShipDamageStore } from "@/store/useShipDamageStore";

export default function ShipSunkNotice() {
  const isSunk = useShipDamageStore((state) => state.isSunk);
  if (!isSunk) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: "16%",
        left: "50%",
        zIndex: 1100,
        transform: "translateX(-50%)",
        width: "min(340px, calc(100vw - 32px))",
        padding: "14px 20px",
        border: "1px solid rgba(115, 202, 205, 0.28)",
        borderRadius: 12,
        background: "rgba(5, 16, 29, 0.82)",
        boxShadow: "0 8px 28px rgba(0, 0, 0, 0.2)",
        backdropFilter: "blur(10px)",
        color: "#eaf7f7",
        textAlign: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          color: "#82d8d0",
          font: "600 11px/1.4 sans-serif",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
        }}
      >
        Barco hundido
      </div>
      <div
        style={{
          marginTop: 5,
          color: "rgba(234, 247, 247, 0.78)",
          font: "400 13px/1.5 sans-serif",
        }}
      >
        Reparando y regresando al puerto...
      </div>
    </div>
  );
}
