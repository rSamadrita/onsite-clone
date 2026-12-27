import { useState } from "react";
import { dateKey, positiveAmount } from "../../utils/domain.mjs";

export default function ProjectForm({ project, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: project?.name || "",
    address: project?.address || "",
    startDate: project?.startDate ? dateKey(project.startDate) : dateKey(),
    endDate: project?.endDate ? dateKey(project.endDate) : "",
    value: project?.value ?? "",
    status: project?.status || "active",
    latitude: project?.latitude ?? null,
    longitude: project?.longitude ?? null,
  });
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  function captureLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("Geolocation is not supported by this browser.");
      return;
    }
    setLocating(true);
    setLocationMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setForm((prev) => ({
          ...prev,
          latitude: coords.latitude,
          longitude: coords.longitude,
        }));
        setLocationMessage(
          "Coordinates captured locally. Enter the site address above.",
        );
        setLocating(false);
      },
      () => {
        setLocationMessage("Location unavailable. Enter the address manually.");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }
  const change = (event) =>
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  function submit(event) {
    event.preventDefault();
    if (!form.name.trim() || !form.address.trim() || !form.startDate)
      return setError("Name, address and start date are required.");
    if (form.endDate && form.endDate < form.startDate)
      return setError("End date cannot be before start date.");
    if (
      form.value !== "" &&
      Number(form.value) !== 0 &&
      !positiveAmount(form.value)
    )
      return setError("Enter a valid non-negative budget.");
    onSave({
      ...form,
      name: form.name.trim(),
      address: form.address.trim(),
      value: Number(form.value) || 0,
    });
  }
  return (
    <form className="ws-form" onSubmit={submit}>
      {error && (
        <p role="alert" className="ws-error">
          {error}
        </p>
      )}
      <label>
        Project name
        <input required name="name" value={form.name} onChange={change} />
      </label>
      <label>
        Site address
        <textarea
          required
          name="address"
          rows={2}
          value={form.address}
          onChange={change}
        />
      </label>
      <div className="ws-actions">
        <button
          type="button"
          className="ws-button ws-button--secondary"
          disabled={locating}
          onClick={captureLocation}
        >
          {locating ? "Capturing…" : "Capture current coordinates"}
        </button>
        {form.latitude != null && form.longitude != null && (
          <button
            type="button"
            className="ws-button ws-button--secondary"
            onClick={() => {
              setForm((prev) => ({ ...prev, latitude: null, longitude: null }));
              setLocationMessage("Coordinates cleared.");
            }}
          >
            Clear coordinates
          </button>
        )}
      </div>
      {form.latitude != null && form.longitude != null && (
        <p className="ws-muted">
          Stored coordinates: {Number(form.latitude).toFixed(5)},{" "}
          {Number(form.longitude).toFixed(5)}
        </p>
      )}
      {locationMessage && (
        <p role="status" className="ws-muted">
          {locationMessage}
        </p>
      )}
      <div className="ws-grid">
        <label>
          Start date
          <input
            name="startDate"
            type="date"
            required
            value={form.startDate}
            onChange={change}
          />
        </label>
        <label>
          Target completion
          <input
            name="endDate"
            type="date"
            min={form.startDate}
            value={form.endDate}
            onChange={change}
          />
        </label>
      </div>
      <label>
        Project budget (₹)
        <input
          name="value"
          type="number"
          min="0"
          step="0.01"
          value={form.value}
          onChange={change}
        />
      </label>
      {project && (
        <label>
          Project status
          <select name="status" value={form.status} onChange={change}>
            <option value="active">Active / scheduled</option>
            <option value="on_hold">On hold</option>
            <option value="completed">Completed</option>
          </select>
        </label>
      )}
      <div className="ws-actions">
        <button type="submit" className="ws-button">
          {project ? "Save changes" : "Create project"}
        </button>
        {onCancel && (
          <button
            type="button"
            className="ws-button ws-button--secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
