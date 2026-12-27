import { createSlice } from "@reduxjs/toolkit";
import { newId } from "../../utils/domain.mjs";
import { GROUPS } from "../../utils/operations.mjs";
import { deleteProject } from "./projectSlice";

const initialState = { byProject: {}, team: [], feedback: [], card: null };
const workspaceSlice = createSlice({
  name: "workspace",
  initialState,
  reducers: {
    saveRecord(state, { payload: { projectId, group, record } }) {
      if (!["site", "mom", "design", "documents", ...GROUPS].includes(group)) return;
      const project = (state.byProject[projectId] ||= {});
      const list = (project[group] ||= []);
      const index = list.findIndex((item) => item.id === record.id);
      if (index >= 0) list[index] = { ...list[index], ...record };
      else
        list.unshift({
          ...record,
          id: newId(),
          createdAt: new Date().toISOString(),
        });
    },
    deleteRecord(state, { payload: { projectId, group, id } }) {
      const project = state.byProject[projectId];
      if (project?.[group])
        project[group] = project[group].filter((record) => record.id !== id);
    },
    saveMember(state, { payload: member }) {
      const index = state.team.findIndex((item) => item.id === member.id);
      if (index >= 0) state.team[index] = { ...state.team[index], ...member };
      else state.team.push({ ...member, id: newId() });
    },
    deleteMember(state, { payload: id }) {
      state.team = state.team.filter((item) => item.id !== id);
    },
    saveCard(state, { payload }) {
      state.card = payload;
    },
    addFeedback(state, { payload }) {
      state.feedback.unshift({
        ...payload,
        id: newId(),
        date: new Date().toISOString(),
      });
    },
    deleteFeedback(state, { payload }) {
      state.feedback = state.feedback.filter((record) => record.id !== payload);
    },
  },
  extraReducers: (builder) =>
    builder.addCase(deleteProject, (state, { payload }) => {
      delete state.byProject[payload];
    }),
});
export const {
  saveRecord,
  deleteRecord,
  saveMember,
  deleteMember,
  saveCard,
  addFeedback,
  deleteFeedback,
} = workspaceSlice.actions;
export default workspaceSlice.reducer;
