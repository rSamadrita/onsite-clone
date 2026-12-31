// A transparent, quantity-normalized scenario from recorded cash outflows.
// Not a market quote, engineering estimate, or a guarantee of savings.
const positive = value => value !== "" && value != null && Number.isFinite(Number(value)) && Number(value) > 0;
const nonnegative = value => value !== "" && value != null && Number.isFinite(Number(value)) && Number(value) >= 0;
const round = value => Math.round((value + Number.EPSILON) * 100) / 100;

export function forecastPhase(analysis, { completedQty, plannedQty, contingency, target = "", confirmed = false } = {}) {
  if (!confirmed || !analysis || !positive(analysis.totals?.outflow) ||
      !positive(completedQty) || !positive(plannedQty) || !nonnegative(contingency) ||
      Number(contingency) > 100 || (target !== "" && !nonnegative(target))) return null;
  const actual = analysis.totals.outflow;
  const ratio = Number(plannedQty) / Number(completedQty);
  const unitCost = actual / Number(completedQty);
  const base = actual * ratio;
  const reserve = base * Number(contingency) / 100;
  const estimate = base + reserve;
  const material = analysis.materialSpend * ratio;
  const targetGap = target === "" ? null : Number(target) - estimate;
  // Prevent extreme or corrupt inputs from producing infinity or misleading precision.
  if (![unitCost, base, reserve, estimate, material, ...(targetGap === null ? [] : [targetGap])].every(Number.isFinite) ||
      [unitCost, base, reserve, estimate, material, ...(targetGap === null ? [] : [targetGap])].some(n => Math.abs(n) > Number.MAX_SAFE_INTEGER / 100)) return null;
  return {
    unitCost: round(unitCost), base: round(base), reserve: round(reserve),
    estimate: round(estimate), material: round(material),
    targetGap: targetGap === null ? null : round(targetGap),
    drivers: analysis.byCategory.slice(0, 3).map(({label, amount}) => ({
      label, share: round(amount / actual * 100), projected: round(amount * ratio)
    }))
  };
}
