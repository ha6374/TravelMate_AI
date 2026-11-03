import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  PieChart,
  TrendingDown,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Receipt,
  DollarSign,
  CreditCard,
  QrCode
} from 'lucide-react';
import { api } from '../services/api';
import { BudgetSummary, Expense } from '../types';
import { useUIStore } from '../store/uiStore';

export const BudgetPage: React.FC = () => {
  const { addToast } = useUIStore();
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Form State for Adding Expense
  const [category, setCategory] = useState('food');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchBudgetData();
  }, []);

  const fetchBudgetData = async () => {
    setIsLoading(true);
    try {
      const [summary, expList] = await Promise.all([
        api.getBudgetSummary(),
        api.getExpenses(),
      ]);
      setBudgetSummary(summary);
      setExpenses(expList);
    } catch (e) {
      console.warn('Could not fetch budget data', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) return;

    try {
      const newExp = await api.createExpense({
        category,
        amount: parseFloat(amount),
        currency: 'INR',
        description,
        payment_method: paymentMethod,
        date,
      });

      setExpenses((prev) => [newExp, ...prev]);
      setAmount('');
      setDescription('');
      addToast({
        type: 'success',
        title: 'Expense Recorded',
        message: `₹${parseFloat(amount)} recorded under ${category}.`,
      });
      // Refresh summary
      const updatedSummary = await api.getBudgetSummary();
      setBudgetSummary(updatedSummary);
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Failed to Record',
        message: 'Please try again.',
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
      const updatedSummary = await api.getBudgetSummary();
      setBudgetSummary(updatedSummary);
    } catch (e) {
      console.warn('Delete error', e);
    }
  };

  const totalBudget = budgetSummary?.total_budget || 35000;
  const totalSpent = budgetSummary?.total_spent || 0;
  const remaining = budgetSummary?.remaining_budget || totalBudget;
  const percentUsed = Math.min(100, Math.round((totalSpent / totalBudget) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-xs font-bold mb-2">
          <Wallet className="w-3.5 h-3.5" />
          <span>Module 7 — AI Budget Planner & Expense Analyzer</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
          Manage Travel Expenses & AI Savings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Real-time expense logging, category velocity breakdowns, remaining budget projections, and cost-reduction suggestions.
        </p>
      </div>

      {/* Main Budget Progress Card */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-navy-900 via-blue-950 to-navy-900 text-white shadow-xl border border-navy-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider font-extrabold text-teal-400">
              Trip Budget Status
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold">
                ₹{totalSpent.toLocaleString()}
              </span>
              <span className="text-slate-400 text-sm">
                / ₹{totalBudget.toLocaleString()} Total
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 block">Remaining Headroom</span>
            <span className="text-2xl font-extrabold text-teal-400">
              ₹{remaining.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-3 rounded-full bg-navy-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                percentUsed > 85
                  ? 'bg-rose-500'
                  : percentUsed > 60
                  ? 'bg-amber-400'
                  : 'bg-teal-400'
              }`}
              style={{ width: `${percentUsed}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-400">
            <span>{percentUsed}% Utilized</span>
            <span>{100 - percentUsed}% Remaining</span>
          </div>
        </div>

        {/* Budget Status Alert Callout */}
        {budgetSummary?.status_alert && (
          <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur border border-white/15 text-xs text-slate-200 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{budgetSummary.status_alert}</span>
          </div>
        )}
      </div>

      {/* Grid: Category Breakdown (Left) & Log Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Category Breakdown Cards */}
        <div className="lg:col-span-7 space-y-6">
          <h2 className="text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <PieChart className="w-4 h-4 text-blue-600" />
            <span>Category Expenditure Velocity</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {budgetSummary?.categories?.map((cat) => (
              <div
                key={cat.category}
                className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-navy-900 dark:text-white">
                    {cat.category}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {cat.percentage_used}%
                  </span>
                </div>

                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-extrabold text-sm text-navy-900 dark:text-white">
                    ₹{cat.spent.toLocaleString()}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Allocated: ₹{cat.allocated.toLocaleString()}
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      cat.percentage_used > 90 ? 'bg-rose-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.min(100, cat.percentage_used)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* AI Money-Saving Suggestions (Feature 72) */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-teal-50/70 to-blue-50/70 dark:from-navy-900 dark:to-navy-900 border border-teal-200 dark:border-teal-900 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>AI Money-Saving Recommendations</span>
            </div>
            <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-2">
              {budgetSummary?.money_saving_suggestions?.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-teal-600 dark:text-teal-400 font-bold shrink-0">💡</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Add Expense Form (Right) */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-600" />
            <span>Record New Expense</span>
          </h2>

          <form onSubmit={handleAddExpense} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Amount (INR)
              </label>
              <div className="relative">
                <span className="text-xs font-bold text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2">
                  ₹
                </span>
                <input
                  type="number"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="850"
                  className="w-full pl-8 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold text-navy-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white font-semibold outline-none cursor-pointer"
              >
                <option value="accommodation">Accommodation</option>
                <option value="food">Food & Dining</option>
                <option value="transportation">Transportation & Cabs</option>
                <option value="activity">Activities & Monument Entry</option>
                <option value="shopping">Shopping & Souvenirs</option>
                <option value="other">Other Incidentals</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Description / Merchant
              </label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Pure Veg Thali at Chokhi Dhani"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none cursor-pointer"
                >
                  <option value="upi">UPI / QR Code</option>
                  <option value="card">Card (Debit/Credit)</option>
                  <option value="cash">Cash</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/25 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Receipt className="w-4 h-4" />
              <span>Log Expense</span>
            </button>
          </form>
        </div>
      </div>

      {/* Expense History Table (Feature 71) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            Expense Transaction History ({expenses.length})
          </h3>
          <span className="text-xs text-slate-400">Chronological Audit Log</span>
        </div>

        {expenses.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="py-3.5 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center uppercase font-bold text-[10px]">
                    {exp.payment_method === 'upi' ? 'UPI' : exp.payment_method === 'card' ? 'CC' : '₹'}
                  </div>
                  <div>
                    <h5 className="font-bold text-navy-900 dark:text-white">
                      {exp.description}
                    </h5>
                    <span className="text-[11px] text-slate-400 capitalize">
                      {exp.category} • {exp.date}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-extrabold text-sm text-navy-900 dark:text-white">
                    ₹{exp.amount.toLocaleString()}
                  </span>
                  {exp.id && (
                    <button
                      onClick={() => handleDeleteExpense(exp.id!)}
                      className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors"
                      title="Delete record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            No expenses logged yet. Record your daily food, transport, or hotel expenses above!
          </p>
        )}
      </div>
    </div>
  );
};
