import { useDispatch } from "react-redux";
import { addProject } from "../../redux/slices/projectSlice";
import Dialog from "../Workspace/Dialog";
import ProjectForm from "../Workspace/ProjectForm";

export default function CreateProjectModal({ onClose }) {
  const dispatch = useDispatch();
  return (
    <Dialog title="Create project" onClose={onClose}>
      <ProjectForm
        onCancel={onClose}
        onSave={async (data) => {
          if (await dispatch(addProject(data))) onClose();
        }}
      />
    </Dialog>
  );
}
