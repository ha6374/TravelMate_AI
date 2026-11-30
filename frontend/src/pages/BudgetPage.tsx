import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Wallet,
  Plus,
  Trash2,
  Edit2,
  PieChart,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Receipt,
  X,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';
import { BudgetSummary, Expense, Trip } from '../types';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';

export const BudgetPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTripId = searchParams.get('trip_id');
  const parsedUrlTripId = rawTripId ? Number(rawTripId) : NaN;
  const urlTripId = Number.isInteger(parsedUrlTripId) && parsedUrlTripId > 0 ? parsedUrlTripId : null;

  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<number | undefined>(urlTripId ?? undefined);
  const [tripsInitialized, setTripsInitialized] = useState(false);

  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);

  const [category, setCategory] = useState('food');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editCategory, setEditCategory] = useState('food');
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('upi');
  const [editDate, setEditDate] = useState('');

  useEffect(() => {
    let cancelled = false;
    setTripsInitialized(false);
    setBudgetError(null);

    const loadTrips = async () => {
      try {
        const list = typeof api.getTrips === 'function' ? await api.getTrips() : [];
        if (cancelled) return;
        const safeList = Array.isArray(list) ? list : [];
        setTrips(safeList);

        if (urlTripId !== null) {
          setSelectedTripId(urlTripId);
        } else if (safeList.length > 0) {
          setSelectedTripId(safeList[0].id);
        } else {
          setSelectedTripId(undefined);
        }
      } catch (e: any) {
        if (cancelled) return;
        setTrips([]);
        setSelectedTripId(urlTripId ?? undefined);
      } finally {
        if (!cancelled) {
          setTripsInitialized(true);
        }
      }
    };

    loadTrips();
    return () => {
      cancelled = true;
    };
  }, [user?.id, urlTripId]);

  useEffect(() => {
    if (!tripsInitialized) return;
    fetchBudgetData(selectedTripId);
  }, [selectedTripId, tripsInitialized]);

  const fetchBudgetData = async (tripId?: number) => {
    setIsLoading(true);
    setBudgetError(null);
    try {
      const [summary, expList] = await Promise.all([
        api.getBudgetSummary(tripId),
        api.getExpenses(tripId),
      ]);
      setBudgetSummary(summary);
      setExpenses(expList);
    } catch (e: any) {
      const status = e?.response?.status;
      let errMsg = e?.response?.data?.detail || 'Could not load budget data.';
      if (status === 403) {
        errMsg = 'Unauthorized (403): You do not have access to this trip budget.';
      } else if (status === 404) {
        errMsg = 'Trip not found (404): The selected trip could not be found.';
      } else if (status === 401) {
        errMsg = 'Authentication required (401). Please sign in again.';
      }
      setBudgetSummary(null);
      setExpenses([]);
      setBudgetError(errMsg);
      addToast({
        type: 'error',
        title: 'Budget Load Error',
        message: errMsg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTripSelectionChange = (value: string) => {
    if (!value) {
      setSelectedTripId(undefined);
      setSearchParams({});
    } else {
      const id = Number(value);
      setSelectedTripId(id);
      setSearchParams({ trip_id: String(id) });
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!description.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      addToast({
        type: 'warning',
        title: 'Invalid Expense',
        message: 'Please enter a valid description and an amount greater than 0.',
      });
      return;
    }

    try {
      const currency = budgetSummary?.currency || 'INR';
      const currencyLabel = currency === 'INR' ? '₹' : `${currency} `;
      const newExp = await api.createExpense({
        trip_id: selectedTripId,
        category,
        amount: parsedAmount,
        currency,
        description: description.trim(),
        payment_method: paymentMethod,
        date,
      });

      setExpenses((prev) => [newExp, ...prev]);
      setAmount('');
      setDescription('');
      addToast({
        type: 'success',
        title: 'Expense Recorded',
        message: `${currencyLabel}${parsedAmount.toLocaleString()} recorded under ${category}.`,
      });
      const updatedSummary = await api.getBudgetSummary(selectedTripId);
      setBudgetSummary(updatedSummary);
    } catch (e: any) {
      const status = e?.response?.status;
      const errMsg =
        status === 403
          ? 'You are not authorized to add expenses to this trip.'
          : e?.response?.data?.detail || 'Could not record expense. Please try again.';
      addToast({
        type: 'error',
        title: 'Failed to Record',
        message: errMsg,
      });
    }
  };

  const startEditExpense = (exp: Expense) => {
    setEditingExpense(exp);
    setEditCategory(exp.category);
    setEditAmount(exp.amount.toString());
    setEditDescription(exp.description);
    setEditPaymentMethod(exp.payment_method || 'upi');
    setEditDate(exp.date || new Date().toISOString().split('T')[0]);
  };

  const handleUpdateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense?.id || !editDescription.trim()) return;
    const parsedAmount = parseFloat(editAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      addToast({
        type: 'warning',
        title: 'Invalid Amount',
        message: 'Amount must be greater than zero.',
      });
      return;
    }

    try {
      const currency = editingExpense.currency || budgetSummary?.currency || 'INR';
      const currencyLabel = currency === 'INR' ? '₹' : `${currency} `;
      const updated = await api.updateExpense(editingExpense.id, {
        category: editCategory,
        amount: parsedAmount,
        description: editDescription.trim(),
        payment_method: editPaymentMethod,
        date: editDate,
      });

      setExpenses((prev) => prev.map((exp) => (exp.id === updated.id ? updated : exp)));
      setEditingExpense(null);
      addToast({
        type: 'success',
        title: 'Expense Updated',
        message: `Updated to ${currencyLabel}${parsedAmount.toLocaleString()} under ${editCategory}.`,
      });

      const updatedSummary = await api.getBudgetSummary(selectedTripId);
      setBudgetSummary(updatedSummary);
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: e?.response?.data?.detail || 'Could not update expense record.',
      });
    }
  };

  const handleDeleteExpense = async (id: number) => {
    try {
      await api.deleteExpense(id);
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      addToast({
        type: 'info',
        title: 'Expense Removed',
        message: 'Budget velocity recalibrated.',
      });
      const updatedSummary = await api.getBudgetSummary(selectedTripId);
      setBudgetSummary(updatedSummary);
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: e?.response?.data?.detail || 'Could not remove expense.',
      });
    }
  };

  const totalBudget = budgetSummary?.total_budget ?? 0;
  const totalSpent = budgetSummary?.total_spent ?? 0;
  const remaining = budgetSummary?.remaining_budget ?? Math.max(0, totalBudget - totalSpent);
  const percentUsed =
    totalBudget > 0
      ? Math.min(100, Math.round((totalSpent / totalBudget) * 100))
      : totalSpent > 0
      ? 100
      : 0;
  const percentRemaining = Math.max(0, 100 - percentUsed);
  const currencySymbol = !budgetSummary?.currency || budgetSummary.currency === 'INR' ? '₹' : `${budgetSummary.currency} `;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header & Trip Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 text-xs font-bold">
            <Wallet className="w-3.5 h-3.5" />
            <span>AI Budget Planner & Expense Analyzer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            Manage Travel Expenses & AI Savings
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Track expenses, review category-wise spending, monitor your remaining budget, and get practical savings tips.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto">
          <label htmlFor="budget-trip-select" className="text-xs font-bold text-brand-muted dark:text-dark-muted shrink-0">
            Trip Scope:
          </label>
          <select
            id="budget-trip-select"
            value={selectedTripId ?? ''}
            onChange={(e) => handleTripSelectionChange(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 min-h-[40px] text-xs font-bold tm-input cursor-pointer"
          >
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.destination})
              </option>
            ))}
            <option value="">Unassigned Expenses</option>
          </select>
        </div>
      </div>

      {budgetError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{budgetError}</span>
          </div>
          {trips.length > 0 && (
            <button
              type="button"
              onClick={() => handleTripSelectionChange(String(trips[0].id))}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shrink-0 cursor-pointer"
            >
              Switch to My Trip
            </button>
          )}
        </div>
      )}

      {/* Main Budget Progress Card */}
      <div className="p-5 sm:p-8 rounded-2xl bg-brand-navy text-white border border-dark-border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider font-extrabold text-brand-teal">
              Trip Budget Status
            </span>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold">
                {currencySymbol}{totalSpent.toLocaleString()}
              </span>
              <span className="text-slate-300 text-sm">
                / {currencySymbol}{totalBudget.toLocaleString()} Total
              </span>
            </div>
          </div>

          <div className="sm:text-right">
            <span className="text-xs text-slate-300 block">Remaining Headroom</span>
            <span
              data-testid="remaining-budget-value"
              className={`text-2xl font-extrabold ${
                remaining === 0 ? 'text-rose-400' : 'text-brand-teal'
              }`}
            >
              {currencySymbol}{remaining.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-3 rounded-full bg-white/15 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                percentUsed > 85
                  ? 'bg-rose-500'
                  : percentUsed > 60
                  ? 'bg-amber-400'
                  : 'bg-brand-teal'
              }`}
              style={{ width: `${percentUsed}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-300">
            <span>{percentUsed}% Utilized</span>
            <span>{percentRemaining}% Remaining</span>
          </div>
        </div>

        {budgetSummary?.status_alert && (
          <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 text-xs text-slate-100 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{budgetSummary.status_alert}</span>
          </div>
        )}
      </div>

      {/* Grid: Category Breakdown (Left) & Log Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="text-lg font-bold text-brand-text dark:text-dark-text flex items-center gap-2">
            <PieChart className="w-4 h-4 text-brand-blue dark:text-blue-400" />
            <span>Category Expenditure Velocity</span>
          </h2>

          {budgetSummary?.categories && budgetSummary.categories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {budgetSummary.categories.map((cat) => (
                <div
                  key={cat.category}
                  className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-brand-text dark:text-dark-text capitalize">
                      {cat.category}
                    </span>
                    <span className="text-xs font-bold text-brand-muted dark:text-dark-muted">
                      {cat.percentage_used}%
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-sm font-extrabold text-brand-text dark:text-dark-text">
                      {currencySymbol}{cat.spent.toLocaleString()}
                    </span>
                    <span className="text-brand-muted dark:text-dark-muted text-[11px]">
                      of {currencySymbol}{cat.allocated.toLocaleString()} alloc
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-brand-bg dark:bg-dark-subtle overflow-hidden">
                    <div
                      className="h-full bg-brand-blue rounded-full"
                      style={{ width: `${Math.min(100, cat.percentage_used)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-dashed border-brand-border dark:border-dark-border text-xs text-brand-muted dark:text-dark-muted text-center">
              Category expenditure breakdown will appear once expenses are logged for this scope.
            </div>
          )}

          {budgetSummary?.money_saving_suggestions && budgetSummary.money_saving_suggestions.length > 0 && (
            <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-3">
              <div className="flex items-center gap-2 text-teal-700 dark:text-brand-teal font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>Budget Insights</span>
              </div>
              <ul className="space-y-2 text-xs text-brand-muted dark:text-dark-muted">
                {budgetSummary.money_saving_suggestions.map((sug, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal shrink-0 mt-0.5" />
                    <span>{sug}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Add Expense Form */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-5">
          <h2 className="text-base font-bold text-brand-text dark:text-dark-text flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-teal" />
            <span>Record New Expense</span>
          </h2>

          <form onSubmit={handleAddExpense} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="exp-cat" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  Category
                </label>
                <select
                  id="exp-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs tm-input cursor-pointer"
                >
                  <option value="food">Dining & Food</option>
                  <option value="accommodation">Accommodation</option>
                  <option value="transportation">Transport / Cabs</option>
                  <option value="activity">Activities & Tickets</option>
                  <option value="shopping">Shopping & Souvenirs</option>
                  <option value="emergency">Emergency / Health</option>
                  <option value="other">Other Incidentals</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="exp-amount" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  Amount ({budgetSummary?.currency || 'INR'})
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="850"
                  className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exp-desc" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Description
              </label>
              <input
                id="exp-desc"
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Pure Veg Thali at Chokhi Dhani"
                className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="exp-method" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  Payment Method
                </label>
                <select
                  id="exp-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs tm-input cursor-pointer"
                >
                  <option value="upi">UPI / QR Code</option>
                  <option value="card">Card (Debit/Credit)</option>
                  <option value="cash">Cash</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="exp-date" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  Date
                </label>
                <input
                  id="exp-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !!budgetError}
              className="w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Receipt className="w-4 h-4" />
              <span>Log Expense</span>
            </button>
          </form>
        </div>
      </div>

      {/* Expense History */}
      <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-brand-text dark:text-dark-text">
            Expense Transaction History ({expenses.length})
          </h3>
          <span className="text-xs text-brand-muted dark:text-dark-muted">Chronological Audit Log</span>
        </div>

        {isLoading && expenses.length === 0 ? (
          <p className="text-xs text-brand-muted dark:text-dark-muted py-6 text-center">
            Loading expense records...
          </p>
        ) : expenses.length > 0 ? (
          <div className="divide-y divide-brand-border dark:divide-dark-border">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text flex items-center justify-center uppercase font-bold text-[10px] shrink-0">
                    {exp.payment_method === 'upi' ? 'UPI' : exp.payment_method === 'card' ? 'CC' : '₹'}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-brand-text dark:text-dark-text truncate">
                      {exp.description}
                    </h4>
                    <span className="text-[11px] text-brand-muted dark:text-dark-muted capitalize block">
                      {exp.category} • {exp.date}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-12 sm:pl-0">
                  <span className="font-extrabold text-sm text-brand-text dark:text-dark-text">
                    {currencySymbol}{exp.amount.toLocaleString()}
                  </span>
                  {exp.id && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditExpense(exp)}
                        aria-label={`Edit ${exp.description}`}
                        className="text-brand-muted dark:text-dark-muted hover:text-brand-blue p-2 rounded-lg hover:bg-brand-bg dark:hover:bg-dark-subtle transition-colors cursor-pointer"
                        title="Edit expense"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id!)}
                        aria-label={`Delete ${exp.description}`}
                        className="text-brand-muted dark:text-dark-muted hover:text-red-600 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-brand-muted dark:text-dark-muted py-6 text-center">
            No expenses logged yet. Record your daily food, transport, or hotel expenses above.
          </p>
        )}
      </div>

      {/* Edit Expense Modal */}
      {editingExpense && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-expense-title"
          className="fixed inset-0 z-50 bg-brand-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        >
          <div className="bg-brand-surface dark:bg-dark-card rounded-2xl p-5 sm:p-6 w-full max-w-md shadow-xl border border-brand-border dark:border-dark-border space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 id="edit-expense-title" className="font-bold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-brand-blue" />
                <span>Edit Expense Record</span>
              </h3>
              <button
                type="button"
                aria-label="Close edit expense modal"
                onClick={() => setEditingExpense(null)}
                className="text-brand-muted hover:text-brand-text dark:text-dark-muted dark:hover:text-dark-text p-1.5 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateExpense} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="edit-exp-cat" className="text-xs font-bold text-brand-text dark:text-dark-text">Category</label>
                  <select
                    id="edit-exp-cat"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                  >
                    <option value="food">Dining & Food</option>
                    <option value="accommodation">Accommodation</option>
                    <option value="transportation">Transport / Cabs</option>
                    <option value="activity">Activities & Tickets</option>
                    <option value="shopping">Shopping & Souvenirs</option>
                    <option value="emergency">Emergency / Health</option>
                    <option value="other">Other Incidentals</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="edit-exp-amount" className="text-xs font-bold text-brand-text dark:text-dark-text">Amount</label>
                  <input
                    id="edit-exp-amount"
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-exp-desc" className="text-xs font-bold text-brand-text dark:text-dark-text">Description</label>
                <input
                  id="edit-exp-desc"
                  type="text"
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="edit-exp-method" className="text-xs font-bold text-brand-text dark:text-dark-text">Payment Method</label>
                  <select
                    id="edit-exp-method"
                    value={editPaymentMethod}
                    onChange={(e) => setEditPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                  >
                    <option value="upi">UPI / QR Code</option>
                    <option value="card">Card (Debit/Credit)</option>
                    <option value="cash">Cash</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="edit-exp-date" className="text-xs font-bold text-brand-text dark:text-dark-text">Date</label>
                  <input
                    id="edit-exp-date"
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="flex-1 py-2.5 min-h-[42px] rounded-xl border border-brand-border dark:border-dark-border text-xs font-bold text-brand-text dark:text-dark-text hover:bg-brand-bg dark:hover:bg-dark-subtle cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
