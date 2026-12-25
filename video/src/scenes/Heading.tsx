import { rise } from "../anim";

export const Heading: React.FC<{ t: number; children: React.ReactNode; top?: number }> = ({ t, children, top = 120 }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", fontSize: 64, fontWeight: 900, letterSpacing: "0.04em", ...rise(t, 0.05, 0.6, 24) }}>
    {children}
  </div>
);
