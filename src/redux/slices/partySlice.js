import { createSlice } from "@reduxjs/toolkit";
import { deleteProject } from "./projectSlice";
import { newId } from "../../utils/domain.mjs";

const initialState = {
  parties: [],
};

const partySlice = createSlice({
  name: "parties",

  initialState,

  reducers: {
    addParty: (state, action) => {
      state.parties.push({ ...action.payload, id: newId() });
    },

    updateParty: (state, action) => {
      const index = state.parties.findIndex((p) => p.id === action.payload.id);

      if (index !== -1) {
        state.parties[index] = action.payload;
      }
    },

    deleteParty: (state, action) => {
      state.parties = state.parties.filter((p) => p.id !== action.payload);
    },
  },
  extraReducers: (builder) =>
    builder.addCase(deleteProject, (state, { payload }) => {
      state.parties = state.parties.filter(
        (party) => String(party.projectId) !== String(payload),
      );
    }),
});

export const {
  addParty,

  updateParty,

  deleteParty,
} = partySlice.actions;

export default partySlice.reducer;
