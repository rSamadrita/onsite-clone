import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addStaff,
  updateStaff,
  markAttendance,
} from "../../../redux/slices/attendanceSlice";
import {
  EMPTY_ATTENDANCE,
  dateKey,
  displayDate,
} from "../../../utils/domain.mjs";
import { downloadCsv } from "../../../utils/download";
const STATUS = {
  "": "Not marked",
  present: "Present",
  absent: "Absent",
  leave: "Leave",
  week_off: "Week off",
};
const CATEGORIES = ["Site Staff", "Labour Contractor"];
const INITIAL = { name: "", role: "", category: CATEGORIES[0] };
export default function AttendanceTab({ projectId }) {
  const dispatch = useDispatch();
  const { staff, records } = useSelector(
    (state) => state.attendance.byProject[projectId] || EMPTY_ATTENDANCE,
  );
  const [day, setDay] = useState(dateKey());
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState("");
  const people = staff.filter(
    (item) => filter === "All" || item.category === filter,
  );
  const current = records[day] || {};
  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.role.trim())
      return setError("Name and role are required.");
    const data = {
      ...form,
      name: form.name.trim(),
      role: form.role.trim(),
      projectId,
    };
    if (
      !(await dispatch(
        form.id ? updateStaff({ ...data, staffId: form.id }) : addStaff(data),
      ))
    )
      return;
    setForm(INITIAL);
    setError("");
  };
  return (
    <section className="ws-panel">
      <h2>Attendance</h2>
      <div className="ws-split">
        <div className="ws-panel">
          <h3>{form.id ? "Edit staff member" : "Add staff member"}</h3>
          {error && (
            <p className="ws-error" role="alert">
              {error}
            </p>
          )}
          <form className="ws-form" onSubmit={submit}>
            <label>
              Name
              <input
                name="name"
                value={form.name}
                required
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </label>
            <label>
              Role
              <input
                name="role"
                value={form.role}
                required
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, role: e.target.value }))
                }
              />
            </label>
            <label>
              Category
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
              >
                {CATEGORIES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <div className="ws-actions">
              <button className="ws-button" type="submit">
                Save staff
              </button>
              {form.id && (
                <button
                  className="ws-button ws-button--secondary"
                  type="button"
                  onClick={() => setForm(INITIAL)}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
        <div className="ws-panel">
          <div className="ws-heading">
            <h3>Daily register</h3>
            <button
              className="ws-button ws-button--secondary"
              disabled={!people.length || !day}
              onClick={() =>
                downloadCsv(`attendance-${day}.csv`, [
                  ["Date", "Name", "Role", "Category", "Status"],
                  ...people.map((item) => [
                    day,
                    item.name,
                    item.role,
                    item.category,
                    STATUS[current[item.id] || ""],
                  ]),
                ])
              }
            >
              CSV
            </button>
          </div>
          <div className="ws-toolbar">
            <label className="ws-field">
              Date
              <input
                type="date"
                max={dateKey()}
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </label>
            <label className="ws-field">
              Category
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["All", ...CATEGORIES].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="ws-grid">
            {Object.entries(STATUS).map(([value, label]) => (
              <div className="ws-stat" key={label}>
                <span>{label}</span>
                <strong>
                  {
                    people.filter((item) => (current[item.id] || "") === value)
                      .length
                  }
                </strong>
              </div>
            ))}
          </div>
          <p className="ws-muted">{displayDate(day)}</p>
          {people.length ? (
            <div className="ws-list">
              {people.map((item) => (
                <article className="ws-record" key={item.id}>
                  <strong>{item.name}</strong>
                  <p className="ws-muted">
                    {item.role} · {item.category}
                  </p>
                  <label className="ws-field">
                    Attendance for {item.name}
                    <select
                      disabled={!day || day > dateKey()}
                      value={current[item.id] || ""}
                      onChange={(e) =>
                        dispatch(
                          markAttendance({
                            projectId,
                            date: day,
                            staffId: item.id,
                            status: e.target.value || null,
                          }),
                        )
                      }
                    >
                      {Object.entries(STATUS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="ws-button ws-button--secondary"
                    onClick={() => setForm({ ...INITIAL, ...item })}
                  >
                    Edit staff
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <p className="ws-empty">No staff in this category.</p>
          )}
        </div>
      </div>
    </section>
  );
}
