import "./ProjectStatusDonut.css";
import { projectStatus } from "../../utils/domain.mjs";

export const PROJECT_STATUSES = [
  "Active",
  "Upcoming",
  "Overdue",
  "On hold",
  "Completed",
];

const colors = [
  "var(--chart-active)",
  "var(--chart-upcoming)",
  "var(--chart-overdue)",
  "var(--chart-hold)",
  "var(--chart-completed)",
];

export default function ProjectStatusDonut({
  projects,
  today,
  selectedStatus = "All",
  onFilter,
}) {
  const total = projects.length;
  const counts = Object.fromEntries(PROJECT_STATUSES.map((status) => [status, 0]));
  projects.forEach((project) => {
    counts[projectStatus(project, today)] += 1;
  });
  const data = PROJECT_STATUSES.map((label, index) => ({
    label,
    count: counts[label],
    color: colors[index],
  }));

  let cumulative = 0;
  const stops = data
    .filter(({ count }) => count > 0)
    .map(({ count, color }) => {
      const start = (cumulative / total) * 100;
      cumulative += count;
      return `${color} ${start}% ${(cumulative / total) * 100}%`;
    });
  const chart = total
    ? `conic-gradient(${stops.join(", ")})`
    : "var(--workspace-line)";

  return (
    <section className="ws-panel project-donut" aria-label="Project status">
      <h2>Project status</h2>
      <figure className="project-donut__figure" aria-label="Project status donut chart">
        <div className="project-donut__ring" style={{ "--project-ring": chart }}>
          <div className="project-donut__center">
            <button
              type="button"
              className="project-donut__total"
              aria-label={`All projects: ${total}`}
              aria-pressed={selectedStatus === "All"}
              onClick={() => onFilter("All")}
            >
              <strong>{total.toLocaleString("en-IN")}</strong>
              <span>Total projects</span>
            </button>
            <ul className="project-donut__stats">
              {data.map(({ label, count, color }) => (
                <li key={label}>
                  <button
                    type="button"
                    aria-label={`Filter projects: ${label} (${count})`}
                    aria-pressed={selectedStatus === label}
                    onClick={() => onFilter(label)}
                  >
                    <span
                      className="project-donut__swatch"
                      style={{ "--status-color": color }}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                    <strong>{count.toLocaleString("en-IN")}</strong>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <figcaption className="ws-muted project-donut__caption">
          Select a status to filter your project list.
        </figcaption>
      </figure>
    </section>
  );
}
