import { createSlice } from "@reduxjs/toolkit";
import { newId } from "../../utils/domain.mjs";
import { deleteProject } from "./projectSlice";
const statuses = ["not_started", "ongoing", "completed"];
const taskSlice = createSlice({
  name: "tasks",
  initialState: { byProject: {} },
  reducers: {
    addTask(state, { payload: { projectId, ...data } }) {
      if (!data.title?.trim()) return;
      (state.byProject[projectId] ||= []).push({
        ...data,
        id: newId(),
        status: statuses.includes(data.status) ? data.status : "not_started",
        createdAt: new Date().toISOString(),
      });
    },
    updateTask(state, { payload: { projectId, taskId, ...data } }) {
      const task = state.byProject[projectId]?.find(
        (item) => item.id === taskId,
      );
      if (task && data.title?.trim() && statuses.includes(data.status))
        Object.assign(task, data);
    },
    updateTaskStatus(state, { payload: { projectId, taskId, status } }) {
      const task = state.byProject[projectId]?.find(
        (item) => item.id === taskId,
      );
      if (task && statuses.includes(status)) {
        task.status = status;
        task.completedAt =
          status === "completed" ? new Date().toISOString() : null;
      }
    },
    deleteTask(state, { payload: { projectId, taskId } }) {
      if (state.byProject[projectId])
        state.byProject[projectId] = state.byProject[projectId].filter(
          (task) => task.id !== taskId,
        );
    },
  },
  extraReducers: (builder) =>
    builder.addCase(deleteProject, (state, { payload }) => {
      delete state.byProject[payload];
    }),
});
export const { addTask, updateTask, updateTaskStatus, deleteTask } =
  taskSlice.actions;
export default taskSlice.reducer;
