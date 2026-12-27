import { createSlice } from "@reduxjs/toolkit";
import { deleteProject } from "./projectSlice";
import { newId, positiveAmount } from "../../utils/domain.mjs";

export const MOVEMENT_TYPES = [
  "Request",
  "Received",
  "Purchased",
  "Used",
  "Subcontractor issue",
  "Transfer",
];
const OUT = ["Used", "Subcontractor issue", "Transfer"];
const IN = ["Received", "Purchased"];
const identity = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const materialSlice = createSlice({
  name: "materials",
  initialState: { byProject: {}, movements: {} },
  reducers: {
    addMaterial(state, { payload: { projectId, ...data } }) {
      if (
        !data.name?.trim() ||
        !data.unit?.trim() ||
        !Number.isFinite(Number(data.inStock)) ||
        Number(data.inStock) < 0
      )
        return;
      const list = (state.byProject[projectId] ||= []);
      if (
        list.some(
          (item) =>
            identity(item.name) === identity(data.name) &&
            identity(item.unit) === identity(data.unit),
        )
      )
        return;
      list.push({
        ...data,
        id: newId(),
        inStock: Number(data.inStock),
        createdAt: new Date().toISOString(),
      });
    },
    recordMovement(
      state,
      {
        payload: {
          projectId,
          materialId,
          type,
          quantity,
          destinationId,
          date,
          note,
        },
      },
    ) {
      const material = state.byProject[projectId]?.find(
        (item) => item.id === materialId,
      );
      const amount = Number(quantity);
      if (
        !material ||
        !MOVEMENT_TYPES.includes(type) ||
        !positiveAmount(amount) ||
        !date
      )
        return;
      if (OUT.includes(type) && amount > Number(material.inStock || 0)) return;
      if (
        type === "Transfer" &&
        (!destinationId || destinationId === projectId)
      )
        return;
      if (IN.includes(type))
        material.inStock = Number(material.inStock || 0) + amount;
      if (OUT.includes(type))
        material.inStock = Number(material.inStock || 0) - amount;
      const record = {
        id: newId(),
        materialId,
        materialName: material.name,
        unit: material.unit,
        type,
        quantity: amount,
        date,
        note: note || "",
        destinationId: destinationId || null,
      };
      (state.movements[projectId] ||= []).unshift(record);
      if (type === "Transfer") {
        const destination = (state.byProject[destinationId] ||= []);
        let target = destination.find(
          (item) =>
            identity(item.name) === identity(material.name) &&
            identity(item.unit) === identity(material.unit),
        );
        if (!target) {
          target = {
            id: newId(),
            name: material.name,
            unit: material.unit,
            inStock: 0,
            createdAt: new Date().toISOString(),
          };
          destination.push(target);
        }
        target.inStock = Number(target.inStock || 0) + amount;
        (state.movements[destinationId] ||= []).unshift({
          ...record,
          id: newId(),
          materialId: target.id,
          type: "Transfer received",
          sourceId: projectId,
          destinationId: null,
        });
      }
    },
    updateStock(state, { payload: { projectId, materialId, delta } }) {
      const item = state.byProject[projectId]?.find(
        (record) => record.id === materialId,
      );
      if (
        item &&
        Number.isFinite(Number(delta)) &&
        Number(item.inStock) + Number(delta) >= 0
      )
        item.inStock = Number(item.inStock) + Number(delta);
    },
    deleteMaterial(state, { payload: { projectId, materialId } }) {
      if (state.byProject[projectId])
        state.byProject[projectId] = state.byProject[projectId].filter(
          (item) => item.id !== materialId,
        );
    },
  },
  extraReducers: (builder) =>
    builder.addCase(deleteProject, (state, { payload }) => {
      delete state.byProject[payload];
      delete state.movements[payload];
    }),
});
export const { addMaterial, recordMovement, updateStock, deleteMaterial } =
  materialSlice.actions;
export default materialSlice.reducer;
