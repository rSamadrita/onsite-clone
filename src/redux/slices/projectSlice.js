import { createSlice } from "@reduxjs/toolkit";
import { newId } from "../../utils/domain.mjs";

// Legacy project migration is handled in the account-scoped storage module.
const initialState = {
  currentProject: null,
  projects: [],
};

const projectSlice = createSlice({
  name: "projects",

  initialState,

  reducers: {
    addProject(state, action) {
      if (
        !action.payload.name?.trim() ||
        !action.payload.address?.trim() ||
        !action.payload.startDate ||
        (action.payload.endDate &&
          action.payload.endDate < action.payload.startDate)
      )
        return;
      const project = {
        id: newId(),
        name: action.payload.name.trim(),
        address: action.payload.address.trim(),
        latitude: action.payload.latitude ?? null,
        longitude: action.payload.longitude ?? null,
        startDate: action.payload.startDate,
        endDate: action.payload.endDate,
        value: Math.max(0, Number(action.payload.value) || 0),
        status: "active",
        createdAt: new Date().toISOString(),
      };

      state.projects.unshift(project);
    },

    deleteProject(state, action) {
      if (
        state.currentProject?.id === action.payload ||
        state.currentProject === action.payload
      )
        state.currentProject = null;
      state.projects = state.projects.filter(
        (project) => project.id !== action.payload,
      );
    },

    updateProject(state, action) {
      const index = state.projects.findIndex(
        (project) => project.id === action.payload.id,
      );

      if (index !== -1) {
        state.projects[index] = {
          ...state.projects[index],
          ...action.payload,
        };
      }
    },

    selectProject(state, action) {
      state.currentProject = action.payload;
    },

    clearCurrentProject(state) {
      state.currentProject = null;
    },
  },
});

export const {
  addProject,
  deleteProject,
  updateProject,
  selectProject,
  clearCurrentProject,
} = projectSlice.actions;

export default projectSlice.reducer;
