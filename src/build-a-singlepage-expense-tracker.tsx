// bloom-deps: react@^18 react-dom@^18 uuid@^9 @types/uuid@^9 @types/react@^18 @types/react-dom@^18

import React, { useState, useEffect, useMemo } from "react";
import { v4 as uuidv4 } from "uuid";
import { createRoot } from "react-dom/client";

type Category = "Food" | "Transport" | "Housing" | "Entertainment" | "Other";

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: Category;
  date: string;
}

const CATEGORIES: Category[] = ["Food", "Transport", "Housing", "Entertainment", "Other"];
const STORAGE_KEY = "expenses";

function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Expense[];
    return [];
  } catch {
    return [];
  }
}

function saveExpenses(expenses: Expense[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatAmount(n: number): string {
  return (Math.round(n * 100) / 100).toFixed(2);
}

function SummaryBar({ expenses }: { expenses: Expense[] }) {
  const currentMonthKey = getCurrentMonthKey();

  const currentMonthExpenses = useMemo(
    () => expenses.filter((e) => e.date.startsWith(currentMonthKey)),
    [expenses, currentMonthKey]
  );

  const totalThisMonth = useMemo(
    () => currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [currentMonthExpenses]
  );

  const categoryBreakdown = useMemo(() => {
    const breakdown: Record<Category, number> = {
      Food: 0,
      Transport: 0,
      Housing: 0,
      Entertainment: 0,
      Other: 0,
    };
    for (const e of currentMonthExpenses) {
      breakdown[e.category] += e.amount;
    }
    return breakdown;
  }, [currentMonthExpenses]);

  return (
    React.createElement("div", { "data-testid": "summary-bar", style: { background: "#1a1a2e", color: "#eee", padding: "16px 24px", borderRadius: "8px", marginBottom: "24px" } },
      React.createElement("h2", { style: { margin: "0 0 12px 0", fontSize: "1.1rem" } }, "\ud83d\udcca Current Month Summary"),
      React.createElement("div", { style: { fontSize: "1.3rem", fontWeight: "bold", marginBottom: "12px" } },
        "Total: ",
        React.createElement("span", { "data-testid": "summary-total" }, "$" + formatAmount(totalThisMonth))
      ),
      React.createElement("ul", { "data-testid": "category-breakdown", style: { listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: "12px" } },
        CATEGORIES.map(function(cat) {
          return React.createElement("li", { key: cat, "data-testid": "category-breakdown-" + cat, style: { background: "#16213e", padding: "6px 12px", borderRadius: "6px", fontSize: "0.9rem" } },
            React.createElement("strong", null, cat + ":"), " $" + formatAmount(categoryBreakdown[cat])
          );
        })
      )
    )
  );
}

interface FormState {
  description: string;
  amount: string;
  category: Category;
  date: string;
}

function AddExpenseForm({ onAdd }: { onAdd: (expense: Expense) => void }) {
  const [form, setForm] = useState<FormState>({
    description: "",
    amount: "",
    category: "Food",
    date: getTodayISO(),
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  function validate(): boolean {
    const newErrors: Partial<Record<keyof FormState, string>> = {};
    if (!form.description.trim()) {
      newErrors.description = "Description is required.";
    }
    if (!form.amount.trim()) {
      newErrors.amount = "Amount is required.";
    } else {
      const parsed = parseFloat(form.amount);
      if (isNaN(parsed) || parsed <= 0) {
        newErrors.amount = "Amount must be a positive number.";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    const rawAmount = parseFloat(form.amount);
    const roundedAmount = Math.round(rawAmount * 100) / 100;

    const newExpense: Expense = {
      id: uuidv4(),
      description: form.description.trim(),
      amount: roundedAmount,
      category: form.category,
      date: form.date || getTodayISO(),
    };

    onAdd(newExpense);
    setForm({
      description: "",
      amount: "",
      category: "Food",
      date: getTodayISO(),
    });
    setErrors({});
  }

  return (
    React.createElement("form", { "data-testid": "add-expense-form", onSubmit: handleSubmit, style: { background: "#f9f9f9", padding: "20px", borderRadius: "8px", marginBottom: "24px", display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-end" } },
      React.createElement("div", { style: { display: "flex", flexDirection: "column", flex: "2 1 200px" } },
        React.createElement("label", { htmlFor: "description", style: { marginBottom: "4px", fontWeight: 500 } }, "Description *"),
        React.createElement("input", { id: "description", "data-testid": "input-description", type: "text", value: form.description, onChange: function(e) { setForm(Object.assign({}, form, { description: e.target.value })); }, placeholder: "Description", style: { padding: "8px", borderRadius: "4px", border: errors.description ? "1px solid red" : "1px solid #ccc" } }),
        errors.description ? React.createElement("span", { "data-testid": "error-description", style: { color: "red", fontSize: "0.8rem" } }, errors.description) : null
      ),
      React.createElement("div", { style: { display: "flex", flexDirection: "column", flex: "1 1 120px" } },
        React.createElement("label", { htmlFor: "amount", style: { marginBottom: "4px", fontWeight: 500 } }, "Amount (USD) *"),
        React.createElement("input", { id: "amount", "data-testid": "input-amount", type: "number", min: "0.01", step: "any", value: form.amount, onChange: function(e) { setForm(Object.assign({}, form, { amount: e.target.value })); }, placeholder: "Amount", style: { padding: "8px", borderRadius: "4px", border: errors.amount ? "1px solid red" : "1px solid #ccc" } }),
        errors.amount ? React.createElement("span", { "data-testid": "error-amount", style: { color: "red", fontSize: "0.8rem" } }, errors.amount) : null
      ),
      React.createElement("div", { style: { display: "flex", flexDirection: "column", flex: "1 1 140px" } },
        React.createElement("label", { htmlFor: "category", style: { marginBottom: "4px", fontWeight: 500 } }, "Category"),
        React.createElement("select", { id: "category", "data-testid": "input-category", value: form.category, onChange: function(e) { setForm(Object.assign({}, form, { category: e.target.value as Category })); }, style: { padding: "8px", borderRadius: "4px", border: "1px solid #ccc" } },
          CATEGORIES.map(function(cat) { return React.createElement("option", { key: cat, value: cat }, cat); })
        )
      ),
      React.createElement("div", { style: { display: "flex", flexDirection: "column", flex: "1 1 140px" } },
        React.createElement("label", { htmlFor: "date", style: { marginBottom: "4px", fontWeight: 500 } }, "Date"),
        React.createElement("input", { id: "date", "data-testid": "input-date", type: "date", value: form.date, onChange: function(e) { setForm(Object.assign({}, form, { date: e.target.value })); }, style: { padding: "8px", borderRadius: "4px", border: "1px solid #ccc" } })
      ),
      React.createElement("div", { style: { flex: "0 0 auto" } },
        React.createElement("button", { type: "submit", "data-testid": "btn-add-expense", style: { padding: "8px 20px", background: "#1a1a2e", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: 600, fontSize: "1rem" } }, "Add Expense")
      )
    )
  );
}

function ExpenseTable({
  expenses,
  onDelete,
  filterCategory,
  onFilterChange,
}: {
  expenses: Expense[];
  onDelete: (id: string) => void;
  filterCategory: "All" | Category;
  onFilterChange: (val: "All" | Category) => void;
}) {
  const filtered = useMemo(() => {
    if (filterCategory === "All") return expenses;
    return expenses.filter((e) => e.category === filterCategory);
  }, [expenses, filterCategory]);

  return (
    React.createElement("div", null,
      React.createElement("div", { style: { marginBottom: "12px", display: "flex", alignItems: "center", gap: "12px" } },
        React.createElement("label", { htmlFor: "filter-category", style: { fontWeight: 500 } }, "Filter:"),
        React.createElement("select", { id: "filter-category", "data-testid": "filter-category", value: filterCategory, onChange: function(e) { onFilterChange(e.target.value as "All" | Category); }, style: { padding: "6px 10px", borderRadius: "4px", border: "1px solid #ccc" } },
          React.createElement("option", { value: "All" }, "All"),
          CATEGORIES.map(function(cat) { return React.createElement("option", { key: cat, value: cat }, cat); })
        )
      ),
      filtered.length === 0
        ? React.createElement("div", { style: { padding: "24px", textAlign: "center", color: "#888" } }, "No expenses found.")
        : React.createElement("table", { "data-testid": "expense-table", style: { width: "100%", borderCollapse: "collapse", background: "#fff", borderRadius: "8px", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.1)" } },
            React.createElement("thead", { style: { background: "#1a1a2e", color: "#eee" } },
              React.createElement("tr", null,
                React.createElement("th", { style: { padding: "12px 16px", textAlign: "left" } }, "Description"),
                React.createElement("th", { style: { padding: "12px 16px", textAlign: "right" } }, "Amount (USD)"),
                React.createElement("th", { style: { padding: "12px 16px", textAlign: "left" } }, "Category"),
                React.createElement("th", { style: { padding: "12px 16px", textAlign: "left" } }, "Date"),
                React.createElement("th", { style: { padding: "12px 16px", textAlign: "center" } }, "Actions")
              )
            ),
            React.createElement("tbody", null,
              filtered.map(function(expense) {
                  return React.createElement("tr", { key: expense.id, "data-testid": "expense-row-" + expense.id, style: { borderBottom: "1px solid #eee" } },
                    React.createElement("td", { style: { padding: "12px 16px" }, "data-testid": "expense-description-" + expense.id }, expense.description),
                    React.createElement("td", { style: { padding: "12px 16px", textAlign: "right" }, "data-testid": "expense-amount-" + expense.id },
                      "$" + formatAmount(expense.amount)
                    ),
                    React.createElement("td", { style: { padding: "12px 16px" }, "data-testid": "expense-category-" + expense.id }, expense.category),
                    React.createElement("td", { style: { padding: "12px 16px" }, "data-testid": "expense-date-" + expense.id }, expense.date),
                    React.createElement("td", { style: { padding: "12px 16px", textAlign: "center" } },
                      React.createElement("button", { "data-testid": "btn-delete-" + expense.id, onClick: function() { onDelete(expense.id); }, style: { padding: "4px 12px", background: "#c0392b", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: 500 } }, "Delete")
                    )
                  );
                })
            )
          )
    )
  );
}

function App() {
  const [expenses, setExpenses] = useState<Expense[]>(() => loadExpenses());
  const [filterCategory, setFilterCategory] = useState<"All" | Category>("All");

  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  const sortedExpenses = useMemo(
    () => [...expenses].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [expenses]
  );

  function handleAdd(expense: Expense) {
    setExpenses((prev) => [...prev, expense]);
  }

  function handleDelete(id: string) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    React.createElement("div", { style: { maxWidth: "900px", margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" } },
      React.createElement("h1", { style: { textAlign: "center", marginBottom: "24px", color: "#1a1a2e" } }, "\ud83d\udcb0 Expense Tracker"),
      React.createElement(SummaryBar, { expenses: expenses }),
      React.createElement(AddExpenseForm, { onAdd: handleAdd }),
      React.createElement(ExpenseTable, { expenses: sortedExpenses, onDelete: handleDelete, filterCategory: filterCategory, onFilterChange: setFilterCategory })
    )
  );
}

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(React.createElement(App, null));
}

export { App, getTodayISO, loadExpenses, saveExpenses, CATEGORIES, STORAGE_KEY };
export type { Expense, Category };
export default App;