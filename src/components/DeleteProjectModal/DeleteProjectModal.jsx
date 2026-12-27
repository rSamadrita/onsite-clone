import Dialog from "../Workspace/Dialog";

export default function DeleteProjectModal({
  projectName,
  onCancel,
  onDelete,
}) {
  return (
    <Dialog title="Delete project?" onClose={onCancel}>
      <p>
        This permanently removes {projectName || "the project"} and its
        project-specific tasks, parties, attendance, materials, transactions and
        records from this local workspace.
      </p>
      <div className="ws-actions">
        <button className="ws-button ws-button--secondary" onClick={onCancel}>
          Cancel
        </button>
        <button className="ws-button ws-button--danger" onClick={onDelete}>
          Delete project
        </button>
      </div>
    </Dialog>
  );
}
