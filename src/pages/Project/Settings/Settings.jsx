import { useState } from "react";
import { useDispatch } from "react-redux";
import { updateProject } from "../../../redux/slices/projectSlice";
import ProjectForm from "../../../components/Workspace/ProjectForm";
export default function Settings({ project }) {
  const dispatch = useDispatch();
  const [saved, setSaved] = useState(false);
  return (
    <section className="ws-panel">
      <h2>Project settings</h2>
      {saved && (
        <p className="ws-notice" role="status">
          Project updated.
        </p>
      )}
      <ProjectForm
        key={project.id}
        project={project}
        onSave={(data) => {
          dispatch(updateProject({ id: project.id, ...data }));
          setSaved(true);
        }}
      />
    </section>
  );
}
