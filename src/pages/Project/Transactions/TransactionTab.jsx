import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addTransaction,
  updateTransaction,
  deleteTransaction,
} from "../../../redux/slices/transactionSlice";
import {
  EMPTY_LIST,
  TRANSACTION_TYPES,
  transactionTotals,
  positiveAmount,
  dateKey,
  displayDate,
  money,
  filterByDate,
} from "../../../utils/domain.mjs";
import Dialog from "../../../components/Workspace/Dialog";
import { downloadCsv } from "../../../utils/download";

const blank = () => ({
  type: "Payment In",
  amount: "",
  date: dateKey(),
  note: "",
  partyId: "",
});
export default function TransactionTab({ projectId }) {
  const dispatch = useDispatch();
  const records = useSelector(
    (state) => state.transactions.byProject[projectId] || EMPTY_LIST,
  );
  const allParties = useSelector((state) => state.parties.parties);
  const parties = allParties.filter(
    (party) => !party.projectId || String(party.projectId) === projectId,
  );
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [type, setType] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const totals = transactionTotals(records);
  const shown = filterByDate(records, from, to).filter(
    (record) => type === "All" || record.type === type,
  );
  const change = (event) =>
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    if (!positiveAmount(form.amount) || !form.date)
      return setError("Enter a positive amount and date.");
    const data = {
      ...form,
      amount: Number(form.amount),
      note: form.note.trim(),
      projectId,
    };
    if (
      !(await dispatch(
        form.id ? updateTransaction(data) : addTransaction(data),
      ))
    )
      return;
    setForm(blank());
    setError("");
  };
  const partyName = (id) =>
    parties.find((party) => String(party.id) === String(id))?.name || "—";
  return (
    <section className="ws-panel">
      <h2>Transactions</h2>
      <div className="ws-grid">
        {[
          [totals.balance, "Cash balance"],
          [totals.income, "Total in"],
          [totals.outflow, "Total out"],
          [totals.expenses, "Recorded expenses"],
          [totals.invoices, "Invoices issued (non-cash)"],
        ].map(([value, label]) => (
          <div className="ws-stat" key={label}>
            <span>{label}</span>
            <strong>{money(value)}</strong>
          </div>
        ))}
      </div>
      <p className="ws-muted">
        Cash payments and expense entries are tracked separately by category.
        Record each actual outflow only once; invoices do not change cash
        balance until paid.
      </p>
      <div className="ws-split">
        <div className="ws-panel">
          <h3>{form.id ? "Edit transaction" : "Add transaction"}</h3>
          {error && (
            <p className="ws-error" role="alert">
              {error}
            </p>
          )}
          <form className="ws-form" onSubmit={submit}>
            <label>
              Type
              <select name="type" value={form.type} onChange={change}>
                {TRANSACTION_TYPES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Amount (₹)
              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={change}
              />
            </label>
            <label>
              Date
              <input
                name="date"
                type="date"
                required
                value={form.date}
                onChange={change}
              />
            </label>
            <label>
              Party (optional)
              <select name="partyId" value={form.partyId} onChange={change}>
                <option value="">No party</option>
                {parties.map((party) => (
                  <option value={party.id} key={party.id}>
                    {party.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Note
              <textarea
                name="note"
                rows={2}
                value={form.note}
                onChange={change}
              />
            </label>
            <div className="ws-actions">
              <button className="ws-button" type="submit">
                {form.id ? "Save changes" : "Add transaction"}
              </button>
              {form.id && (
                <button
                  className="ws-button ws-button--secondary"
                  type="button"
                  onClick={() => {
                    setForm(blank());
                    setError("");
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
        <div className="ws-panel">
          <div className="ws-heading">
            <h3>Transaction history</h3>
            <button
              className="ws-button ws-button--secondary"
              disabled={!shown.length}
              onClick={() =>
                downloadCsv("transactions.csv", [
                  ["Date", "Type", "Amount (INR)", "Party", "Note"],
                  ...shown.map((record) => [
                    dateKey(record.date || record.createdAt),
                    record.type,
                    record.amount,
                    partyName(record.partyId),
                    record.note,
                  ]),
                ])
              }
            >
              CSV
            </button>
          </div>
          <div className="ws-toolbar">
            <label className="ws-field">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="ws-field">
              To
              <input
                type="date"
                min={from || undefined}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            <label className="ws-field">
              Type
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {["All", ...TRANSACTION_TYPES].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
          {from && to && from > to && (
            <p className="ws-error" role="alert">
              Start date must not be after end date.
            </p>
          )}
          {shown.length ? (
            <div className="ws-list">
              {shown.map((record) => (
                <article className="ws-record" key={record.id}>
                  <div className="ws-heading">
                    <strong>{record.type}</strong>
                    <strong>{money(record.amount)}</strong>
                  </div>
                  <p className="ws-muted">
                    {displayDate(record.date || record.createdAt)} ·{" "}
                    {partyName(record.partyId)}
                  </p>
                  {record.note && <p>{record.note}</p>}
                  <div className="ws-actions">
                    <button
                      className="ws-button ws-button--secondary"
                      onClick={() => {
                        setForm({
                          ...blank(),
                          ...record,
                          date: dateKey(record.date || record.createdAt),
                          partyId: record.partyId || "",
                        });
                        setError("");
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="ws-button ws-button--danger"
                      onClick={() => setDeleteTarget(record)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="ws-empty">No matching transactions.</p>
          )}
        </div>
      </div>
      {deleteTarget && (
        <Dialog
          title="Delete transaction?"
          onClose={() => setDeleteTarget(null)}
        >
          <p>Remove this transaction from the project totals?</p>
          <div className="ws-actions">
            <button
              className="ws-button ws-button--secondary"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button
              className="ws-button ws-button--danger"
              onClick={async () => {
                if (
                  !(await dispatch(
                    deleteTransaction({ projectId, id: deleteTarget.id }),
                  ))
                )
                  return;
                if (form.id === deleteTarget.id) setForm(blank());
                setDeleteTarget(null);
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
