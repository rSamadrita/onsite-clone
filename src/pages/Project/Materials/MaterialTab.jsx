import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addMaterial,
  recordMovement,
  MOVEMENT_TYPES,
} from "../../../redux/slices/materialSlice";
import {
  EMPTY_LIST,
  dateKey,
  displayDate,
  positiveAmount,
} from "../../../utils/domain.mjs";
import { downloadCsv } from "../../../utils/download";

export default function MaterialTab({ projectId }) {
  const dispatch = useDispatch();
  const materials = useSelector(
    (state) => state.materials.byProject[projectId] || EMPTY_LIST,
  );
  const movements = useSelector(
    (state) => state.materials.movements?.[projectId] || EMPTY_LIST,
  );
  const projects = useSelector((state) => state.projects.projects);
  const otherProjects = projects.filter(
    (project) => String(project.id) !== projectId,
  );
  const [newMaterial, setNewMaterial] = useState({
    name: "",
    unit: "",
    inStock: "0",
  });
  const [form, setForm] = useState({
    materialId: "",
    type: "Received",
    quantity: "",
    date: dateKey(),
    note: "",
    destinationId: "",
  });
  const [error, setError] = useState("");
  const [moveError, setMoveError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const selected = materials.find((item) => item.id === form.materialId);
  const outgoing = ["Used", "Subcontractor issue", "Transfer"].includes(
    form.type,
  );
  const change = (event) =>
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  const add = async (event) => {
    event.preventDefault();
    setError("");
    const { name, unit, inStock } = newMaterial;
    if (
      !name.trim() ||
      !unit.trim() ||
      !Number.isFinite(Number(inStock)) ||
      Number(inStock) < 0
    )
      return setError("Enter a name, unit and non-negative opening stock.");
    if (
      materials.some(
        (item) =>
          item.name.trim().toLowerCase() === name.trim().toLowerCase() &&
          String(item.unit || "")
            .trim()
            .toLowerCase() === unit.trim().toLowerCase(),
      )
    )
      return setError("That material and unit already exist.");
    if (
      !(await dispatch(
        addMaterial({
          projectId,
          name: name.trim(),
          unit: unit.trim(),
          inStock: Number(inStock),
        }),
      ))
    )
      return;
    setNewMaterial({ name: "", unit: "", inStock: "0" });
  };
  const saveMovement = async (event) => {
    event.preventDefault();
    setMoveError("");
    if (!selected || !positiveAmount(form.quantity) || !form.date)
      return setMoveError("Select a material, date and positive quantity.");
    if (outgoing && Number(form.quantity) > Number(selected.inStock))
      return setMoveError("Insufficient stock for this movement.");
    if (
      form.type === "Transfer" &&
      !otherProjects.some(
        (project) => String(project.id) === form.destinationId,
      )
    )
      return setMoveError("Select a receiving project.");
    if (
      !(await dispatch(
        recordMovement({
          ...form,
          projectId,
          quantity: Number(form.quantity),
          destinationId: form.type === "Transfer" ? form.destinationId : null,
        }),
      ))
    )
      return;
    setForm((prev) => ({ ...prev, quantity: "", note: "" }));
  };
  const visible = materials.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );
  const logs = movements.filter(
    (item) => filter === "All" || item.type === filter,
  );
  const getProject = (id) =>
    projects.find((project) => String(project.id) === String(id))?.name ||
    "Removed project";
  return (
    <section className="ws-panel">
      <h2>Inventory and material movements</h2>
      <div className="ws-split">
        <div className="ws-panel">
          <h3>Add material</h3>
          {error && (
            <p className="ws-error" role="alert">
              {error}
            </p>
          )}
          <form className="ws-form" onSubmit={add}>
            {[
              ["name", "Material name"],
              ["unit", "Unit"],
              ["inStock", "Opening quantity"],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  name={key}
                  required
                  type={key === "inStock" ? "number" : "text"}
                  min={key === "inStock" ? 0 : undefined}
                  step={key === "inStock" ? "any" : undefined}
                  value={newMaterial[key]}
                  onChange={(e) =>
                    setNewMaterial((prev) => ({
                      ...prev,
                      [key]: e.target.value,
                    }))
                  }
                />
              </label>
            ))}
            <button className="ws-button">Add material</button>
          </form>
        </div>
        <div className="ws-panel">
          <div className="ws-heading">
            <h3>Current stock</h3>
            <button
              className="ws-button ws-button--secondary"
              disabled={!visible.length}
              onClick={() =>
                downloadCsv("inventory.csv", [
                  ["Material", "Unit", "In stock"],
                  ...visible.map((item) => [
                    item.name,
                    item.unit,
                    item.inStock,
                  ]),
                ])
              }
            >
              CSV
            </button>
          </div>
          <label className="ws-field">
            Search inventory
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {visible.length ? (
            <div className="ws-table-wrap">
              <table className="ws-table">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Unit</th>
                    <th>In stock</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{item.unit || "—"}</td>
                      <td>
                        {Number(item.inStock || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="ws-empty">No matching materials.</p>
          )}
        </div>
      </div>
      <div className="ws-split">
        <div className="ws-panel">
          <h3>Record material movement</h3>
          <p className="ws-muted">
            Requests do not alter stock. Received and purchased increase stock;
            usage, issues and transfers reduce it.
          </p>
          {moveError && (
            <p role="alert" className="ws-error">
              {moveError}
            </p>
          )}
          <form className="ws-form" onSubmit={saveMovement}>
            <label>
              Material
              <select
                required
                name="materialId"
                value={form.materialId}
                onChange={change}
              >
                <option value="">Select material</option>
                {materials.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.unit})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Movement
              <select name="type" value={form.type} onChange={change}>
                {MOVEMENT_TYPES.map((item) => (
                  <option
                    key={item}
                    disabled={item === "Transfer" && !otherProjects.length}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantity
              <input
                required
                name="quantity"
                type="number"
                min="0.000001"
                step="any"
                value={form.quantity}
                onChange={change}
              />
            </label>
            <label>
              Date
              <input
                required
                name="date"
                type="date"
                value={form.date}
                onChange={change}
              />
            </label>
            {form.type === "Transfer" && (
              <label>
                Receiving project
                <select
                  required
                  name="destinationId"
                  value={form.destinationId}
                  onChange={change}
                >
                  <option value="">Select destination</option>
                  {otherProjects.map((project) => (
                    <option value={project.id} key={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Reference / note
              <input name="note" value={form.note} onChange={change} />
            </label>
            <button className="ws-button" disabled={!materials.length}>
              Save movement
            </button>
          </form>
        </div>
        <div className="ws-panel">
          <div className="ws-heading">
            <h3>Movement history</h3>
            <button
              className="ws-button ws-button--secondary"
              disabled={!logs.length}
              onClick={() =>
                downloadCsv("material-movements.csv", [
                  ["Date", "Material", "Type", "Quantity", "Unit", "Note"],
                  ...logs.map((item) => [
                    item.date,
                    item.materialName,
                    item.type,
                    item.quantity,
                    item.unit,
                    item.note,
                  ]),
                ])
              }
            >
              CSV
            </button>
          </div>
          <label className="ws-field">
            Filter
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {["All", ...MOVEMENT_TYPES, "Transfer received"].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          {logs.length ? (
            <div className="ws-list">
              {logs.map((item) => (
                <article className="ws-record" key={item.id}>
                  <strong>
                    {item.materialName} · {item.quantity} {item.unit}
                  </strong>
                  <span className="ws-chip">{item.type}</span>
                  <p className="ws-muted">
                    {displayDate(item.date)}
                    {item.destinationId
                      ? ` · To ${getProject(item.destinationId)}`
                      : item.sourceId
                        ? ` · From ${getProject(item.sourceId)}`
                        : ""}
                  </p>
                  {item.note && <p>{item.note}</p>}
                </article>
              ))}
            </div>
          ) : (
            <p className="ws-empty">No matching material movements.</p>
          )}
        </div>
      </div>
    </section>
  );
}
