import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { saveRecord, deleteRecord } from "../../redux/slices/workspaceSlice";
import {
  dateKey,
  displayDate,
  EMPTY_LIST,
  safeHttpUrl,
} from "../../utils/domain.mjs";
import { downloadCsv } from "../../utils/download";
import Dialog from "./Dialog";

const configs = {
  site: {
    title: "Daily site log",
    singular: "site log",
    heading: "title",
    fields: [
      { name: "title", label: "Work summary", required: true },
      { name: "date", label: "Work date", type: "date", required: true },
      { name: "weather", label: "Weather / site conditions" },
      { name: "workers", label: "Workers on site", type: "number", min: 0 },
      {
        name: "notes",
        label: "Progress and issues",
        type: "textarea",
        required: true,
      },
    ],
  },
  mom: {
    title: "Minutes of meeting",
    singular: "meeting",
    heading: "title",
    fields: [
      { name: "title", label: "Meeting title", required: true },
      { name: "date", label: "Meeting date", type: "date", required: true },
      { name: "attendees", label: "Attendees", required: true },
      {
        name: "notes",
        label: "Discussion and decisions",
        type: "textarea",
        required: true,
      },
      { name: "action", label: "Action item", type: "textarea" },
      { name: "owner", label: "Action owner" },
      { name: "dueDate", label: "Action due date", type: "date" },
      {
        name: "status",
        label: "Action status",
        options: ["Open", "In progress", "Closed"],
      },
    ],
  },
  design: {
    title: "Design register",
    singular: "design",
    heading: "title",
    fields: [
      { name: "title", label: "Design / drawing title", required: true },
      { name: "reference", label: "Drawing number", required: true },
      { name: "revision", label: "Revision", required: true },
      { name: "date", label: "Revision date", type: "date", required: true },
      {
        name: "status",
        label: "Review status",
        options: ["Draft", "In review", "Approved", "Superseded"],
      },
      { name: "url", label: "Drawing link (optional)", type: "url" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  documents: {
    title: "Document register",
    singular: "document",
    heading: "title",
    fields: [
      { name: "title", label: "Document title", required: true },
      {
        name: "category",
        label: "Category",
        options: ["Contract", "Permit", "Invoice", "Safety", "Other"],
      },
      { name: "date", label: "Document date", type: "date", required: true },
      { name: "reference", label: "Document reference" },
      { name: "url", label: "File link (optional)", type: "url" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
};

function RecordForm({ config, existing, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    Object.fromEntries(
      config.fields.map((field) => [
        field.name,
        existing?.[field.name] ??
          (field.name === "date" ? dateKey() : field.options?.[0] || ""),
      ]),
    ),
  );
  const [error, setError] = useState("");
  const change = (event) =>
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  function submit(event) {
    event.preventDefault();
    const record = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [
        key,
        typeof value === "string" ? value.trim() : value,
      ]),
    );
    if (
      config.fields.some(
        (field) => field.required && !String(record[field.name] ?? "").trim(),
      )
    )
      return setError("Complete all required fields.");
    if (record.url && !safeHttpUrl(record.url))
      return setError("Enter an HTTP or HTTPS link.");
    if (record.dueDate && record.dueDate < record.date)
      return setError("Action due date cannot precede the meeting.");
    onSave({ ...existing, ...record });
  }
  return (
    <form className="ws-form" onSubmit={submit}>
      {error && (
        <p className="ws-error" role="alert">
          {error}
        </p>
      )}
      {config.fields.map((field) => (
        <label key={field.name}>
          {field.label}
          {field.required ? " *" : ""}
          {field.options ? (
            <select
              name={field.name}
              value={form[field.name]}
              onChange={change}
            >
              {field.options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : field.type === "textarea" ? (
            <textarea
              rows={3}
              name={field.name}
              required={field.required}
              value={form[field.name]}
              onChange={change}
            />
          ) : (
            <input
              name={field.name}
              type={field.type || "text"}
              min={field.min}
              required={field.required}
              value={form[field.name]}
              onChange={change}
            />
          )}
        </label>
      ))}
      <div className="ws-actions">
        <button className="ws-button" type="submit">
          Save {config.singular}
        </button>
        <button
          className="ws-button ws-button--secondary"
          type="button"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function RecordRegister({ projectId, group }) {
  const config = configs[group];
  const dispatch = useDispatch();
  const records = useSelector(
    (state) => state.workspace.byProject[projectId]?.[group] || EMPTY_LIST,
  );
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [query, setQuery] = useState("");
  const shown = records.filter((record) =>
    config.fields.some((field) =>
      String(record[field.name] || "")
        .toLowerCase()
        .includes(query.toLowerCase()),
    ),
  );
  return (
    <section className="ws-panel">
      <div className="ws-heading">
        <div>
          <h2>{config.title}</h2>
          {(group === "design" || group === "documents") && (
            <p>
              Track revisions and external file links. Files are not uploaded.
            </p>
          )}
        </div>
        <button className="ws-button" onClick={() => setEditing({})}>
          + Add {config.singular}
        </button>
      </div>
      <div className="ws-toolbar">
        <label className="ws-field">
          Search records
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button
          className="ws-button ws-button--secondary"
          disabled={!shown.length}
          onClick={() =>
            downloadCsv(`${group}-records.csv`, [
              config.fields.map((field) => field.label),
              ...shown.map((record) =>
                config.fields.map((field) => record[field.name]),
              ),
            ])
          }
        >
          Export CSV
        </button>
      </div>
      {shown.length ? (
        <div className="ws-list">
          {shown.map((record) => (
            <article className="ws-record" key={record.id}>
              <div className="ws-heading">
                <h3>{record[config.heading]}</h3>
                {record.status && (
                  <span className="ws-chip" data-status={record.status}>{record.status}</span>
                )}
              </div>
              {config.fields
                .filter(
                  (field) =>
                    ![config.heading, "status", "url"].includes(field.name) &&
                    record[field.name] !== "" &&
                    record[field.name] != null,
                )
                .map((field) => (
                  <p key={field.name}>
                    <strong>{field.label}:</strong>{" "}
                    {field.type === "date"
                      ? displayDate(record[field.name])
                      : record[field.name]}
                  </p>
                ))}
              {safeHttpUrl(record.url) && (
                <a
                  className="ws-link ws-button--secondary"
                  href={safeHttpUrl(record.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open linked file
                </a>
              )}
              <div className="ws-actions">
                <button
                  className="ws-button ws-button--secondary"
                  onClick={() => setEditing(record)}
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
        <p className="ws-empty">
          {records.length
            ? "No matching records."
            : `No ${config.singular} records yet.`}
        </p>
      )}
      {editing && (
        <Dialog
          title={
            editing.id ? `Edit ${config.singular}` : `Add ${config.singular}`
          }
          onClose={() => setEditing(null)}
        >
          <RecordForm
            config={config}
            existing={editing}
            onCancel={() => setEditing(null)}
            onSave={async (record) => {
              if (await dispatch(saveRecord({ projectId, group, record })))
                setEditing(null);
            }}
          />
        </Dialog>
      )}
      {deleteTarget && (
        <Dialog title="Delete record?" onClose={() => setDeleteTarget(null)}>
          <p>Remove {deleteTarget.title} from this project?</p>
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
                    deleteRecord({ projectId, group, id: deleteTarget.id }),
                  ))
                )
                  return;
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
