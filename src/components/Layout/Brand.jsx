import logo from "../../assets/buildgrid-logo.webp";

export const BRAND = "BuildGrid";

export default function Brand({ compact = false }) {
  return (
    <span className={`cv-brand${compact ? " cv-brand--compact" : ""}`}>
      <span className="cv-brand__logo-surface">
        <img className="cv-brand__logo" src={logo} alt={BRAND} />
      </span>
      {!compact && <small className="cv-brand__descriptor">Construction workspace</small>}
    </span>
  );
}
