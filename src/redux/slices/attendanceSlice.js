import { createSlice } from "@reduxjs/toolkit";
import { newId } from "../../utils/domain.mjs";
import { deleteProject } from "./projectSlice";
const attendanceSlice = createSlice({
  name: "attendance",
  initialState: { byProject: {} },
  reducers: {
    addStaff(state, { payload: { projectId, ...data } }) {
      if (!data.name?.trim()) return;
      const project = (state.byProject[projectId] ||= {
        staff: [],
        records: {},
      });
      project.staff.push({ ...data, id: newId() });
    },
    updateStaff(state, { payload: { projectId, staffId, ...data } }) {
      const staff = state.byProject[projectId]?.staff.find(
        (item) => item.id === staffId,
      );
      if (staff && data.name?.trim()) Object.assign(staff, data);
    },
    markAttendance(state, { payload: { projectId, date, staffId, status } }) {
      const project = state.byProject[projectId];
      if (
        !project?.staff.some((staff) => staff.id === staffId) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        ![null, "present", "absent", "leave", "week_off"].includes(status)
      )
        return;
      const day = (project.records[date] ||= {});
      if (status === null) delete day[staffId];
      else day[staffId] = status;
    },
  },
  extraReducers: (builder) =>
    builder.addCase(deleteProject, (state, { payload }) => {
      delete state.byProject[payload];
    }),
});
export const { addStaff, updateStaff, markAttendance } =
  attendanceSlice.actions;
export default attendanceSlice.reducer;
