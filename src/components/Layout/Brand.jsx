export const BRAND = "Civrenza";
export default function Brand({ compact = false }) {
  return <span className={`cv-brand${compact ? " cv-brand--compact" : ""}`}>
    <span className="cv-brand__mark" aria-hidden="true">C</span>
    <span className="cv-brand__wordmark">{BRAND}{!compact&&<small>Construction workspace</small>}</span>
  </span>;
}
