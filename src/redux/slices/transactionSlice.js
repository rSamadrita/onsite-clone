import { createSlice } from "@reduxjs/toolkit";
import { deleteProject } from "./projectSlice";
import {
  newId,
  positiveAmount,
  TRANSACTION_TYPES,
} from "../../utils/domain.mjs";

const valid = (record) =>
  positiveAmount(record.amount) && TRANSACTION_TYPES.includes(record.type);
const transactionSlice = createSlice({
  name: "transactions",
  initialState: { byProject: {} },
  reducers: {
    addTransaction(state, { payload: { projectId, ...data } }) {
      if (!valid(data)) return;
      (state.byProject[projectId] ||= []).unshift({
        ...data,
        amount: Number(data.amount),
        id: newId(),
        createdAt: new Date().toISOString(),
      });
    },
    updateTransaction(state, { payload: { projectId, id, ...data } }) {
      const record = state.byProject[projectId]?.find((item) => item.id === id);
      if (record && valid({ ...record, ...data }))
        Object.assign(record, data, {
          amount: Number(data.amount ?? record.amount),
        });
    },
    deleteTransaction(state, { payload: { projectId, id } }) {
      if (state.byProject[projectId])
        state.byProject[projectId] = state.byProject[projectId].filter(
          (item) => item.id !== id,
        );
    },
  },
  extraReducers: (builder) =>
    builder.addCase(deleteProject, (state, { payload }) => {
      delete state.byProject[payload];
    }),
});
export const { addTransaction, updateTransaction, deleteTransaction } =
  transactionSlice.actions;
export default transactionSlice.reducer;
