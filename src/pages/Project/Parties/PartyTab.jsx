import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addParty,
  updateParty,
  deleteParty,
} from "../../../redux/slices/partySlice";
import {
  EMPTY_LIST,
  transactionTotals,
  money,
} from "../../../utils/domain.mjs";
import Dialog from "../../../components/Workspace/Dialog";
const TYPES = [
  "Client",
  "Staff",
  "Worker",
  "Investor",
  "Material Supplier",
  "Labour Contractor",
  "Equipment Supplier",
];
const blank = { type: TYPES[0], name: "", phone: "", email: "", address: "" };
export default function PartyTab({ projectId }) {
  const dispatch = useDispatch();
  const all = useSelector((state) => state.parties.parties);
  const transactions = useSelector(
    (state) => state.transactions.byProject[projectId] || EMPTY_LIST,
  );
  const parties = all.filter(
    (party) => !party.projectId || String(party.projectId) === projectId,
  );
  const [form, setForm] = useState(blank);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const shown = parties.filter(
    (party) =>
      (type === "All" || party.type === type) &&
      [party.name, party.phone, party.email].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
  );
  const change = (event) =>
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.name.trim() || !/^\+?[\d\s().-]{7,20}$/.test(form.phone.trim()))
      return setError("Enter a name and valid phone number.");
    const data = {
      // Only persist fields accepted by the Firestore party schema.
      ...(form.id ? { id: form.id } : {}),
      projectId: form.id ? form.projectId : projectId,
      type: form.type,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: (form.email || "").trim(),
      address: (form.address || "").trim(),
    };
    if (
      !(await dispatch(
        form.id
          ? updateParty(data)
          : addParty(data),
      ))
    )
      return setError("Party could not be saved. Check the sync message and try again.");
    setForm(blank);
  };
  return (
    <section className="ws-panel">
      <h2>Parties and contacts</h2>
      <p className="ws-muted">
        Manage project contacts. Do not store government identifiers or
        unnecessary confidential personal data.
      </p>
      <div className="ws-split">
        <div className="ws-panel">
          <h3>{form.id ? "Edit party" : "New party"}</h3>
          {error && (
            <p className="ws-error" role="alert">
              {error}
            </p>
          )}
          <form className="ws-form" onSubmit={submit}>
            <label>
              Party type
              <select name="type" value={form.type} onChange={change}>
                {TYPES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Name
              <input name="name" required value={form.name} onChange={change} />
            </label>
            <label>
              Phone
              <input
                name="phone"
                type="tel"
                required
                value={form.phone}
                onChange={change}
              />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                value={form.email || ""}
                onChange={change}
              />
            </label>
            <label>
              Address
              <textarea
                rows={2}
                name="address"
                value={form.address || ""}
                onChange={change}
              />
            </label>
            <div className="ws-actions">
              <button className="ws-button" type="submit">
                Save party
              </button>
              {form.id && (
                <button
                  className="ws-button ws-button--secondary"
                  type="button"
                  onClick={() => setForm(blank)}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
        <div className="ws-panel">
          <h3>Contact directory</h3>
          <div className="ws-toolbar">
            <label className="ws-field">
              Search
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="ws-field">
              Party type
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {["All", ...TYPES].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
          {shown.length ? (
            <div className="ws-list">
              {shown.map((party) => {
                const totals = transactionTotals(
                  transactions.filter(
                    (record) =>
                      record.partyId != null &&
                      record.partyId !== "" &&
                      String(record.partyId) === String(party.id),
                  ),
                );
                return (
                  <article key={party.id} className="ws-record">
                    <div className="ws-heading">
                      <h3>{party.name}</h3>
                      <span className="ws-chip">{party.type}</span>
                    </div>
                    <p>{party.phone}</p>
                    {party.email && <p>{party.email}</p>}
                    {party.address && <p>{party.address}</p>}
                    <p className="ws-muted">
                      Project cash in: {money(totals.income)} · Cash out:{" "}
                      {money(totals.outflow)}
                    </p>
                    <div className="ws-actions">
                      <button
                        className="ws-button ws-button--secondary"
                        onClick={() => setForm({ ...blank, ...party })}
                      >
                        Edit
                      </button>
                      <button
                        className="ws-button ws-button--danger"
                        onClick={() => setDeleting(party)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="ws-empty">No matching parties.</p>
          )}
        </div>
      </div>
      {deleting && (
        <Dialog title="Delete party?" onClose={() => setDeleting(null)}>
          <p>
            Remove {deleting.name} from the directory? Existing transactions
            will remain in the project.
          </p>
          <div className="ws-actions">
            <button
              className="ws-button ws-button--secondary"
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button
              className="ws-button ws-button--danger"
              onClick={async () => {
                if (!(await dispatch(deleteParty(deleting.id)))) return;
                if (form.id === deleting.id) setForm(blank);
                setDeleting(null);
              }}
            >
              Delete
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
