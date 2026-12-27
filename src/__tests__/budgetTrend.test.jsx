import { render, screen, fireEvent } from "@testing-library/react";
import BudgetTrend from "../pages/Dashboard/BudgetTrend";

test("chart uses dated budgets and recorded expenses, not mock values", () => {
  render(<BudgetTrend today="2026-03-05" projects={[{id:"p",value:1000,startDate:"2026-01-02"},{id:"q",value:2000,startDate:"2025-02-01"}]} transactions={{p:[{type:"Material Purchase",amount:100,date:"2026-02-12"},{type:"Payment In",amount:500,date:"2026-02-13"}]}}/>);
  expect(screen.getByRole("img")).toHaveAccessibleName(/2026 budget ₹1,000.00, expenses ₹100.00/);
  fireEvent.change(screen.getByLabelText("Year"),{target:{value:"2025"}});
  expect(screen.getByRole("img")).toHaveAccessibleName(/2025 budget ₹2,000.00, expenses ₹0.00/);
});
