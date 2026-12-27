import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { saveCard } from "../../redux/slices/workspaceSlice";
import { downloadFile } from "../../utils/download";
import { safeHttpUrl } from "../../utils/domain.mjs";
const escapeVCard = (value) =>
  String(value || "")
    .replaceAll("\\", "\\\\")
    .replaceAll("\n", "\\n")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\r", "");
export default function BusinessCard() {
  const user = useSelector((state) => state.auth.user);
  const saved = useSelector((state) => state.workspace.card);
  const dispatch = useDispatch();
  const [form, setForm] = useState(
    saved || {
      name: user?.name || "",
      company: user?.company || "",
      email: user?.email || "",
      phone: "",
      title: "",
      website: "",
    },
  );
  const [message, setMessage] = useState("");
  const change = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
    setMessage("");
  };
  const save = async (event) => {
    event.preventDefault();
    if (form.website && !safeHttpUrl(form.website))
      return setMessage("Use a valid HTTP or HTTPS website.");
    if (!(await dispatch(saveCard(form)))) return;
    setMessage("Business card saved to your account.");
  };
  function exportCard() {
    downloadFile(
      "business-card.vcf",
      [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:;${escapeVCard(form.name)};;;`,
        `FN:${escapeVCard(form.name)}`,
        `ORG:${escapeVCard(form.company)}`,
        `TITLE:${escapeVCard(form.title)}`,
        `TEL:${escapeVCard(form.phone)}`,
        `EMAIL:${escapeVCard(form.email)}`,
        `URL:${escapeVCard(safeHttpUrl(form.website))}`,
        "END:VCARD",
        "",
      ].join("\r\n"),
      "text/vcard;charset=utf-8",
    );
  }
  return (
    <div className="ws-page">
      <h1>Business card</h1>
      <div className="ws-split">
        <section className="ws-panel">
          <h2>Contact details</h2>
          <form className="ws-form" onSubmit={save}>
            {[
              ["name", "Name", "text"],
              ["company", "Company", "text"],
              ["title", "Job title", "text"],
              ["email", "Email", "email"],
              ["phone", "Phone", "tel"],
              ["website", "Website", "url"],
            ].map(([name, label, type]) => (
              <label key={name}>
                {label}
                <input
                  name={name}
                  type={type}
                  required={name === "name"}
                  value={form[name] || ""}
                  onChange={change}
                />
              </label>
            ))}
            <button className="ws-button" type="submit">
              Save card
            </button>
          </form>
          {message && (
            <p className="ws-notice" role="status">
              {message}
            </p>
          )}
        </section>
        <section className="ws-panel">
          <h2>Card preview</h2>
          <div className="ws-card-preview">
            <strong>{form.company || "Your company"}</strong>
            <h2>{form.name || "Your name"}</h2>
            <p>{form.title}</p>
            <p>{form.email}</p>
            <p>{form.phone}</p>
            <p>{form.website}</p>
          </div>
          <button
            className="ws-button"
            disabled={!form.name.trim()}
            onClick={exportCard}
          >
            Download contact card (.vcf)
          </button>
        </section>
      </div>
    </div>
  );
}
