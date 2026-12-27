import { toCsv } from "./domain.mjs";

export function downloadFile(
  filename,
  content,
  type = "text/plain;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const downloadCsv = (filename, rows) =>
  downloadFile(filename, "\uFEFF" + toCsv(rows), "text/csv;charset=utf-8");
