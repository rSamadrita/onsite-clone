import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from "../../../redux/slices/taskSlice";
import {
  EMPTY_LIST,
  dateKey,
  displayDate,
  taskProgress,
} from "../../../utils/domain.mjs";
import Dialog from "../../../components/Workspace/Dialog";

const STATUS = {
  not_started: "Not started",
  ongoing: "In progress",
  completed: "Completed",
};
const blank = {
  title: "",
  member: "",
  dueDate: "",
  status: "not_started",
  notes: "",
};
const order = Object.keys(STATUS);
export default function TaskTab({ projectId }) {
  const dispatch = useDispatch();
  const tasks = useSelector(
    (state) => state.tasks.byProject[projectId] || EMPTY_LIST,
  );
  const [form, setForm] = useState(blank);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [member, setMember] = useState("all");
  const [sort, setSort] = useState("dueDate");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const members = [
    ...new Set(tasks.map((task) => task.member).filter(Boolean)),
  ].sort();
  const filtered = tasks
    .filter(
      (task) =>
        (status === "all" || task.status === status) &&
        (member === "all" || task.member === member) &&
        [task.title, task.member, task.notes].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query.toLowerCase()),
        ),
    )
    .sort((a, b) =>
      sort === "status"
        ? order.indexOf(a.status) - order.indexOf(b.status)
        : (a.dueDate || "9999").localeCompare(b.dueDate || "9999"),
    );
  const change = (event) =>
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) return setError("Task title is required.");
    const data = {
      ...form,
      title: form.title.trim(),
      member: form.member.trim(),
      projectId,
    };
    if (
      !(await dispatch(
        form.id ? updateTask({ ...data, taskId: form.id }) : addTask(data),
      ))
    )
      return;
    setForm(blank);
    setError("");
  };
  return (
    <section className="ws-panel">
      <h2>Tasks</h2>
      <div className="ws-grid">
        {order.map((key) => (
          <div className="ws-stat" key={key}>
            <span>{STATUS[key]}</span>
            <strong>
              {tasks.filter((task) => task.status === key).length}
            </strong>
          </div>
        ))}
        <div className="ws-stat">
          <span>Completion</span>
          <strong>{taskProgress(tasks)}%</strong>
          <progress
            className="ws-progress"
            aria-label="Task completion"
            max="100"
            value={taskProgress(tasks)}
          />
        </div>
      </div>
      <div className="ws-split">
        <div className="ws-panel">
          <h3>{form.id ? "Edit task" : "New task"}</h3>
          {error && (
            <p className="ws-error" role="alert">
              {error}
            </p>
          )}
          <form className="ws-form" onSubmit={submit}>
            <label>
              Task title
              <input
                name="title"
                required
                value={form.title}
                onChange={change}
              />
            </label>
            <label>
              Assigned member
              <input name="member" value={form.member} onChange={change} />
            </label>
            <label>
              Due date
              <input
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={change}
              />
            </label>
            <label>
              Status
              <select name="status" value={form.status} onChange={change}>
                {order.map((value) => (
                  <option key={value} value={value}>
                    {STATUS[value]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Notes
              <textarea
                rows={2}
                name="notes"
                value={form.notes}
                onChange={change}
              />
            </label>
            <div className="ws-actions">
              <button className="ws-button" type="submit">
                Save task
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
          <h3>Task list</h3>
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
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="all">All</option>
                {order.map((value) => (
                  <option key={value} value={value}>
                    {STATUS[value]}
                  </option>
                ))}
              </select>
            </label>
            <label className="ws-field">
              Member
              <select
                value={member}
                onChange={(e) => setMember(e.target.value)}
              >
                <option value="all">All</option>
                {members.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="ws-field">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="dueDate">Due date</option>
                <option value="status">Status</option>
              </select>
            </label>
          </div>
          {filtered.length ? (
            <div className="ws-list">
              {filtered.map((task) => (
                <article className="ws-record" key={task.id}>
                  <div className="ws-heading">
                    <h3>{task.title}</h3>
                    {task.status !== "completed" &&
                      task.dueDate &&
                      task.dueDate < dateKey() && (
                        <span className="ws-chip ws-chip--warning">
                          Overdue
                        </span>
                      )}
                  </div>
                  <p className="ws-muted">
                    {task.member || "Unassigned"} · {displayDate(task.dueDate)}
                  </p>
                  {task.notes && <p>{task.notes}</p>}
                  <label className="ws-field">
                    Status
                    <select
                      value={task.status}
                      onChange={(e) =>
                        dispatch(
                          updateTaskStatus({
                            projectId,
                            taskId: task.id,
                            status: e.target.value,
                          }),
                        )
                      }
                    >
                      {order.map((value) => (
                        <option key={value} value={value}>
                          {STATUS[value]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="ws-actions">
                    <button
                      className="ws-button ws-button--secondary"
                      onClick={() => setForm({ ...blank, ...task })}
                    >
                      Edit
                    </button>
                    <button
                      className="ws-button ws-button--danger"
                      onClick={() => setDeleting(task)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="ws-empty">No matching tasks.</p>
          )}
        </div>
      </div>
      {deleting && (
        <Dialog title="Delete task?" onClose={() => setDeleting(null)}>
          <p>Remove {deleting.title}?</p>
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
                if (
                  !(await dispatch(
                    deleteTask({ projectId, taskId: deleting.id }),
                  ))
                )
                  return;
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
