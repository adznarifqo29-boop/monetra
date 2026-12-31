
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import Auth from "./Auth";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Settings,
  Eye,
  EyeOff,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  MoreHorizontal,
  Bell,
  Search,
  Menu,
  X,
  CreditCard,
  Trash2,
  ArrowRightLeft,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import "./index.css";

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Dompet", icon: Wallet },
  { name: "Transaksi", icon: ArrowLeftRight },
  { name: "Budget", icon: Wallet },
  { name: "Tabungan", icon: CreditCard },
  { name: "Laporan", icon: ChartNoAxesCombined },
];

const accountDetails = {
  Cash: { type: "Uang tunai", icon: "💵" },
  DANA: { type: "E-Wallet", icon: "💙" },
  Tabungan: { type: "Simpanan", icon: "🏦" },
  "Orang Tua": { type: "Titipan", icon: "👨‍👩‍👦" },
};

const expenseCategories = [
  "Makanan & Minuman",
  "Transportasi",
  "Belanja",
  "Pendidikan",
  "Hiburan",
  "Kesehatan",
  "Tagihan",
  "Lainnya",
];

const budgetMonths = [
  "Januari", "Februari", "Maret", "April",
  "Mei", "Juni", "Juli", "Agustus",
  "September", "Oktober", "November", "Desember",
];

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatAccount(account) {
  return {
    ...account,
    balance: Number(account.balance) || 0,
    type: accountDetails[account.name]?.type || "Akun",
    icon: accountDetails[account.name]?.icon || "💰",
  };
}

function formatTransactions(rows, accounts) {
  const accountById = Object.fromEntries(
    accounts.map((account) => [account.id, account.name])
  );

  return (rows || []).map((transaction) => ({
    ...transaction,
    amount: Number(transaction.amount) || 0,
    date: new Date(transaction.created_at).toLocaleDateString("id-ID"),
    account: accountById[transaction.account_id] || "-",
    from: accountById[transaction.from_account_id] || "-",
    to: accountById[transaction.to_account_id] || "-",
    icon:
      transaction.type === "income"
        ? "💰"
        : transaction.type === "expense"
          ? "🛒"
          : "💳",
  }));
}

function getMonthlySummary(transactions) {
  const now = new Date();

  const months = Array.from({ length: 6 }, (_, index) =>
    new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
  );

  const monthlyData = months.map((month) => {
    const income = transactions
      .filter((t) => {
        const date = new Date(t.created_at);
        return (
          t.type === "income" &&
          date.getMonth() === month.getMonth() &&
          date.getFullYear() === month.getFullYear()
        );
      })
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expense = transactions
      .filter((t) => {
        const date = new Date(t.created_at);
        return (
          t.type === "expense" &&
          date.getMonth() === month.getMonth() &&
          date.getFullYear() === month.getFullYear()
        );
      })
      .reduce((sum, t) => sum + Number(t.amount), 0);

    return {
      label: month.toLocaleDateString("id-ID", { month: "short" }),
      income,
      expense,
    };
  });

  const currentMonth = monthlyData[monthlyData.length - 1];

  return {
    monthlyData,
    currentIncome: currentMonth.income,
    currentExpense: currentMonth.expense,
    currentDifference: currentMonth.income - currentMonth.expense,
  };
}

const inputStyle = {
  width: "100%",
  padding: "13px",
  borderRadius: "8px",
  border: "1px solid #444",
  background: "#1a1a1a",
  color: "#fff",
  outline: "none",
  boxSizing: "border-box",
};

const formStyle = {
  background: "#111",
  border: "1px solid #333",
  borderRadius: "14px",
  padding: "22px",
  marginBottom: "22px",
  display: "grid",
  gap: "15px",
};

const typeButtonsStyle = {
  display: "flex",
  gap: "10px",
  flexWrap: "wrap",
};

const typeButtonStyle = {
  flex: 1,
  minWidth: "90px",
  padding: "12px",
  borderRadius: "8px",
  border: "1px solid #555",
  color: "white",
  cursor: "pointer",
};

const submitStyle = {
  ...inputStyle,
  background: "#333",
  fontWeight: "bold",
  cursor: "pointer",
};

const deleteButtonStyle = {
  background: "transparent",
  border: "none",
  color: "#aaa",
  cursor: "pointer",
};

function getBudgetSpent(budget, transactions) {
  return transactions
    .filter((t) => {
      const date = new Date(t.created_at);

      return (
        t.type === "expense" &&
        t.category === budget.category &&
        date.getMonth() + 1 === Number(budget.month) &&
        date.getFullYear() === Number(budget.year)
      );
    })
    .reduce((sum, t) => sum + Number(t.amount), 0);
}

function getBudgetStatus(spent, limit) {
  const percent = limit > 0 ? (spent / limit) * 100 : 0;

  if (spent >= limit) {
    return {
      label: "Budget terlampaui",
      color: "#ff6b6b",
      background: "rgba(255,107,107,0.12)",
      icon: AlertCircle,
    };
  }

  if (percent >= 80) {
    return {
      label: "Hampir mencapai batas",
      color: "#fbbf24",
      background: "rgba(251,191,36,0.12)",
      icon: AlertTriangle,
    };
  }

  return {
    label: "Masih aman",
    color: "#4ade80",
    background: "rgba(74,222,128,0.12)",
    icon: CheckCircle2,
  };
}

export default function App() {

const [session, setSession] = useState(null);

const [showPasswordForm, setShowPasswordForm] = useState(false);
const [otpSent, setOtpSent] = useState(false);
const [otpCode, setOtpCode] = useState("");
const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");
const [passwordLoading, setPasswordLoading] = useState(false);

const [authLoading, setAuthLoading] = useState(true);

async function sendPasswordOtp() {
  if (!session?.user?.email) {
    alert("Email akun tidak ditemukan.");
    return;
  }

  setPasswordLoading(true);

  const { error } = await supabase.auth.reauthenticate();

  setPasswordLoading(false);

  if (error) {
    alert("Gagal mengirim OTP: " + error.message);
    return;
  }

  setOtpSent(true);
  alert("Kode verifikasi telah dikirim ke email kamu.");
}

async function verifyAndChangePassword() {
  if (!otpCode || !newPassword || !confirmPassword) {
    alert("Semua kolom wajib diisi.");
    return;
  }

  if (newPassword.length < 8) {
    alert("Password minimal 8 karakter.");
    return;
  }

  if (newPassword !== confirmPassword) {
    alert("Konfirmasi password tidak cocok.");
    return;
  }

  setPasswordLoading(true);

  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
      nonce: otpCode,
    });

    if (error) throw error;

    setOtpCode("");
    setNewPassword("");
    setConfirmPassword("");
    setOtpSent(false);
    setShowPasswordForm(false);

    alert("Password berhasil diganti!");
  } catch (error) {
    alert("Gagal mengganti password: " + error.message);
  } finally {
    setPasswordLoading(false);
  }
}
  const [dataLoading, setDataLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTransaction, setSearchTransaction] = useState("");
const [filterType, setFilterType] = useState("all");
const [filterAccount, setFilterAccount] = useState("all");
const [filterMonth, setFilterMonth] = useState("all");
const [filterYear, setFilterYear] = useState("all");

  const [active, setActive] = useState("Dashboard");
  const [showBalance, setShowBalance] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);

  const [budgets, setBudgets] = useState([]);
  // SAVINGS GOALS
const [savingsGoals, setSavingsGoals] = useState([]);
const [savingsDeposits, setSavingsDeposits] = useState([]);

const [showSavingsForm, setShowSavingsForm] = useState(false);
const [depositGoalId, setDepositGoalId] = useState("");
const [depositAmount, setDepositAmount] = useState("");
const [depositNote, setDepositNote] = useState("");
const [savingGoalName, setSavingGoalName] = useState("");
const [savingTargetAmount, setSavingTargetAmount] = useState("");
const [savingPlannedAmount, setSavingPlannedAmount] = useState("");
const [savingSchedule, setSavingSchedule] = useState("weekly");
const [savingStartDate, setSavingStartDate] = useState(
  new Date().toISOString().slice(0, 10)
);
  const [budgetCategory, setBudgetCategory] = useState("Makanan & Minuman");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetMonth, setBudgetMonth] = useState(new Date().getMonth() + 1);
  const [budgetYear, setBudgetYear] = useState(new Date().getFullYear());

  const [categoryMonth, setCategoryMonth] = useState(new Date().getMonth());
  const [categoryYear, setCategoryYear] = useState(new Date().getFullYear());

  const [menuOpen, setMenuOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    category: "",
    type: "income",
    account: "Cash",
    from: "Cash",
    to: "DANA",
  });

  const [reportMonth, setReportMonth] = useState(new Date().getMonth());
  const [reportYear, setReportYear] = useState(new Date().getFullYear());

  // AUTHENTICATION
  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (error) console.error(error);

      if (mounted) {
        setSession(data?.session ?? null);
        setAuthLoading(false);
      }
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // MEMUAT DATA SUPABASE
  useEffect(() => {
    if (!session?.user?.id) {
      setAccounts([]);
      setBudgets([]);
      setSavingsGoals([]);
setSavingsDeposits([]);
      setTransactions([]);
      setDataLoading(false);
      return;
    }

    let cancelled = false;

    async function loadData() {
      setDataLoading(true);

      try {
        let { data: savedAccounts, error } = await supabase
          .from("accounts")
          .select("*")
          .eq("user_id", session.user.id);

        if (error) throw error;

        if (!savedAccounts || savedAccounts.length === 0) {
          const newAccounts = [
            "Cash",
            "DANA",
            "Tabungan",
            "Orang Tua",
          ].map((name) => ({
            name,
            balance: 0,
            user_id: session.user.id,
          }));

          const result = await supabase
            .from("accounts")
            .insert(newAccounts)
            .select();

          if (result.error) throw result.error;

          savedAccounts = result.data;
        }

        const formattedAccounts = savedAccounts.map(formatAccount);

        const {
          data: savedTransactions,
          error: transactionError,
        } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });

        if (transactionError) throw transactionError;

        const {
          data: savedBudgets,
          error: budgetError,
        } = await supabase
          .from("budgets")
          .select("*")
          .eq("user_id", session.user.id)
          .order("year", { ascending: false })
          .order("month", { ascending: false });

        if (budgetError) throw budgetError;
        // MEMUAT TARGET TABUNGAN
const {
  data: savedSavingsGoals,
  error: savingsGoalsError,
} = await supabase
  .from("savings_goals")
  .select("*")
  .eq("user_id", session.user.id)
  .order("created_at", { ascending: false });

if (savingsGoalsError) throw savingsGoalsError;

// MEMUAT RIWAYAT SETORAN
const {
  data: savedSavingsDeposits,
  error: savingsDepositsError,
} = await supabase
  .from("savings_deposits")
  .select("*")
  .eq("user_id", session.user.id)
  .order("deposit_date", { ascending: false });

if (savingsDepositsError) throw savingsDepositsError;

        const formattedTransactions = formatTransactions(
          savedTransactions,
          formattedAccounts
        );

    if (!cancelled) {
  setAccounts(formattedAccounts);
  setTransactions(formattedTransactions);
  setBudgets(savedBudgets || []);
  setSavingsGoals(savedSavingsGoals || []);
  setSavingsDeposits(savedSavingsDeposits || []);
}
      } catch (error) {
        console.error("Gagal memuat data:", error);

        if (!cancelled) {
          alert("Gagal memuat data: " + error.message);
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [session]);

  // RINGKASAN KEUANGAN
  const totalBalance = accounts.reduce(
    (sum, account) => sum + Number(account.balance),
    0
  );

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const monthlySummary = getMonthlySummary(transactions);
  // PENCARIAN DAN FILTER TRANSAKSI
const filteredTransactions = transactions.filter((t) => {
  const query = searchTransaction.trim().toLowerCase();
  const date = new Date(t.created_at);

  const searchableText = [
    t.title,
    t.category,
    t.account,
    t.from,
    t.to,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const matchesSearch = searchableText.includes(query);

  const matchesType =
    filterType === "all" || t.type === filterType;

  const matchesAccount =
    filterAccount === "all" ||
    (t.type === "transfer"
      ? t.from === filterAccount || t.to === filterAccount
      : t.account === filterAccount);

  const matchesMonth =
    filterMonth === "all" ||
    date.getMonth() + 1 === Number(filterMonth);

  const matchesYear =
    filterYear === "all" ||
    date.getFullYear() === Number(filterYear);

  return (
    matchesSearch &&
    matchesType &&
    matchesAccount &&
    matchesMonth &&
    matchesYear
  );
});

  const expenseByCategory = expenseCategories
    .map((category) => ({
      category,
      total: transactions
        .filter((t) => {
          const date = new Date(t.created_at);

          return (
            t.type === "expense" &&
            t.category === category &&
            date.getMonth() === Number(categoryMonth) &&
            date.getFullYear() === Number(categoryYear)
          );
        })
        .reduce((sum, t) => sum + Number(t.amount), 0),
    }))
    .filter((item) => item.total > 0);

  const maxCategoryExpense = Math.max(
    1,
    ...expenseByCategory.map((item) => item.total)
  );

  const maxMonthlyValue = Math.max(
    1,
    ...monthlySummary.monthlyData.flatMap((item) => [
      item.income,
      item.expense,
    ])
  );

  const displayMoney = (value) =>
    showBalance ? rupiah(value) : "••••••••";

  // NOTIFIKASI BUDGET BULAN INI
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  const budgetNotifications = budgets
    .filter(
      (budget) =>
        Number(budget.month) === currentMonth &&
        Number(budget.year) === currentYear
    )
    .map((budget) => {
      const spent = getBudgetSpent(budget, transactions);
      const limit = Number(budget.amount);
      const status = getBudgetStatus(spent, limit);

      return {
        ...budget,
        spent,
        limit,
        percent: limit > 0 ? (spent / limit) * 100 : 0,
        status,
      };
    })
    .filter((budget) => budget.percent >= 80);

  const notificationCount = budgetNotifications.length;

  // FORM TRANSAKSI
  function resetForm() {
    setFormData({
      title: "",
      amount: "",
      category: "",
      type: "income",
      account: "Cash",
      from: "Cash",
      to: "DANA",
    });
  }

  // MUAT ULANG DATA
  async function refreshData() {
    const userId = session.user.id;

    const {
      data: savedAccounts,
      error: accountError,
    } = await supabase
      .from("accounts")
      .select("*")
      .eq("user_id", userId);

    if (accountError) throw accountError;

    const formattedAccounts = (savedAccounts || []).map(formatAccount);

    const {
      data: savedTransactions,
      error: transactionError,
    } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (transactionError) throw transactionError;

    const formattedTransactions = formatTransactions(
      savedTransactions,
      formattedAccounts
    );

    setAccounts(formattedAccounts);
    setTransactions(formattedTransactions);
  }

  // SIMPAN BUDGET
  async function saveBudget(e) {
    e.preventDefault();

    if (saving) return;

    const amount = Number(budgetAmount);

    if (!amount || amount <= 0) {
      alert("Masukkan nominal budget yang valid.");
      return;
    }

    setSaving(true);

    try {
      const { data, error } = await supabase
        .from("budgets")
        .upsert(
          {
            user_id: session.user.id,
            category: budgetCategory,
            amount,
            month: Number(budgetMonth),
            year: Number(budgetYear),
          },
          {
            onConflict: "user_id,category,month,year",
          }
        )
        .select()
        .single();

      if (error) throw error;

      setBudgets((current) => {
        const exists = current.some(
          (b) =>
            b.category === data.category &&
            Number(b.month) === Number(data.month) &&
            Number(b.year) === Number(data.year)
        );

        if (exists) {
          return current.map((b) =>
            b.category === data.category &&
            Number(b.month) === Number(data.month) &&
            Number(b.year) === Number(data.year)
              ? data
              : b
          );
        }

        return [data, ...current];
      });

      setBudgetAmount("");
      alert("Budget berhasil disimpan!");
    } catch (error) {
      console.error("Gagal menyimpan budget:", error);
      alert("Gagal menyimpan budget: " + error.message);
    } finally {
      setSaving(false);
    }
  }

  // SIMPAN TARGET TABUNGAN
async function saveSavingsGoal(e) {
  e.preventDefault();

  if (saving) return;

  const targetAmount = Number(savingTargetAmount);
  const plannedAmount = Number(savingPlannedAmount);

  if (!savingGoalName.trim() || targetAmount <= 0 || plannedAmount <= 0) {
    alert("Lengkapi nama dan nominal tabungan dengan benar.");
    return;
  }

  setSaving(true);

  try {
    const { data, error } = await supabase
      .from("savings_goals")
      .insert({
        user_id: session.user.id,
        name: savingGoalName.trim(),
        target_amount: targetAmount,
        planned_amount: plannedAmount,
        schedule_type: savingSchedule,
        start_date: savingStartDate,
      })
      .select()
      .single();

    if (error) throw error;

    setSavingsGoals((current) => [data, ...current]);

    setSavingGoalName("");
    setSavingTargetAmount("");
    setSavingPlannedAmount("");
    setSavingSchedule("weekly");
    setShowSavingsForm(false);

    alert("Target tabungan berhasil dibuat!");
  } catch (error) {
    console.error(error);
    alert("Gagal membuat target: " + error.message);
  } finally {
    setSaving(false);
  }
}
// TAMBAH SETORAN TABUNGAN
async function addSavingsDeposit(goalId, amount, note = "") {
  const depositAmount = Number(amount);

  if (!depositAmount || depositAmount <= 0) {
    alert("Masukkan nominal setoran yang valid.");
    return;
  }

  setSaving(true);

  try {
    const { data, error } = await supabase
      .from("savings_deposits")
      .insert({
        goal_id: goalId,
        user_id: session.user.id,
        amount: depositAmount,
        note: note.trim() || null,
        deposit_date: new Date().toISOString().slice(0, 10),
      })
      .select()
      .single();

    if (error) throw error;

    setSavingsDeposits((current) => [data, ...current]);

    alert("Setoran berhasil ditambahkan!");
  } catch (error) {
    console.error(error);
    alert("Gagal menambahkan setoran: " + error.message);
  } finally {
    setSaving(false);
  }
}
// HAPUS TARGET TABUNGAN
async function deleteSavingsGoal(goal) {
  if (!window.confirm(`Hapus target "${goal.name}" beserta riwayat setorannya?`)) {
    return;
  }

  try {
    const { error } = await supabase
      .from("savings_goals")
      .delete()
      .eq("id", goal.id)
      .eq("user_id", session.user.id);

    if (error) throw error;

    setSavingsGoals((current) =>
      current.filter((item) => item.id !== goal.id)
    );

    setSavingsDeposits((current) =>
      current.filter((item) => item.goal_id !== goal.id)
    );

    alert("Target tabungan berhasil dihapus!");
  } catch (error) {
    console.error(error);
    alert("Gagal menghapus target: " + error.message);
  }
}
  // HAPUS BUDGET
  async function deleteBudget(budget) {
    if (!window.confirm(`Hapus budget ${budget.category}?`)) return;

    try {
      const { error } = await supabase
        .from("budgets")
        .delete()
        .eq("id", budget.id)
        .eq("user_id", session.user.id);

      if (error) throw error;

      setBudgets((current) =>
        current.filter((b) => b.id !== budget.id)
      );

      alert("Budget berhasil dihapus!");
    } catch (error) {
      console.error("Gagal menghapus budget:", error);
      alert("Gagal menghapus budget: " + error.message);
    }
  }

  // SIMPAN TRANSAKSI
  async function handleSubmit(e) {
    e.preventDefault();

    if (saving) return;

    const amount = Number(formData.amount);

    if (
      !formData.title.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      alert("Masukkan nama dan nominal dengan benar.");
      return;
    }

    const isTransfer = formData.type === "transfer";

    const account = accounts.find(
      (item) => item.name === formData.account
    );

    const source = accounts.find(
      (item) => item.name === formData.from
    );

    const destination = accounts.find(
      (item) => item.name === formData.to
    );

    if (isTransfer) {
      if (!source || !destination) {
        alert("Akun tidak ditemukan.");
        return;
      }

      if (source.id === destination.id) {
        alert("Akun asal dan tujuan tidak boleh sama.");
        return;
      }

      if (source.balance < amount) {
        alert("Saldo akun asal tidak mencukupi.");
        return;
      }
    } else {
      if (!account) {
        alert("Akun tidak ditemukan.");
        return;
      }

      if (
        formData.type === "expense" &&
        account.balance < amount
      ) {
        alert("Saldo akun tidak mencukupi.");
        return;
      }
    }

    setSaving(true);

    try {
      const { error } = await supabase.rpc("create_transaction", {
        p_title: formData.title.trim(),
        p_category: isTransfer
          ? "Transfer"
          : formData.category.trim() || "Lainnya",
        p_type: formData.type,
        p_amount: amount,
        p_account_id: isTransfer ? null : account.id,
        p_from_account_id: isTransfer ? source.id : null,
        p_to_account_id: isTransfer ? destination.id : null,
      });

      if (error) throw error;

      await refreshData();

      resetForm();
      setShowForm(false);

      alert("Transaksi berhasil disimpan!");
    } catch (error) {
      console.error("Gagal menyimpan transaksi:", error);
      alert("Gagal menyimpan transaksi: " + error.message);
    } finally {
      setSaving(false);
    }
  }

  // HAPUS TRANSAKSI
  async function deleteTransaction(transaction) {
    if (!transaction?.id) {
      alert("ID transaksi tidak ditemukan.");
      return;
    }

    if (
      !window.confirm(
        "Hapus transaksi ini dan kembalikan perubahan saldonya?"
      )
    ) {
      return;
    }

    try {
      const { error } = await supabase.rpc("delete_transaction", {
        p_transaction_id: transaction.id,
      });

      if (error) throw error;

      await refreshData();

      alert("Transaksi berhasil dihapus!");
    } catch (error) {
      console.error("Gagal menghapus transaksi:", error);
      alert("Gagal menghapus transaksi: " + error.message);
    }
  }

  function openForm(type) {
    resetForm();
    setFormData((prev) => ({ ...prev, type }));
    setActive("Transaksi");
    setShowForm(true);
  }

  // LAPORAN KEUANGAN
  const reportTransactions = transactions.filter((t) => {
    const date = new Date(t.created_at);

    return (
      date.getMonth() === Number(reportMonth) &&
      date.getFullYear() === Number(reportYear)
    );
  });

  const reportIncome = reportTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const reportExpense = reportTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const reportDifference = reportIncome - reportExpense;

  // LOADING
  if (authLoading) {
    return (
      <div style={{
        background: "#080808",
        color: "white",
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
      }}>
        Memuat Monetra...
      </div>
    );
  }

  if (!session) return <Auth />;

  if (dataLoading) {
    return (
      <div style={{
        background: "#080808",
        color: "white",
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
      }}>
        Memuat data keuangan...
      </div>
    );
  }

  // DASHBOARD UTAMA
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Wallet size={22} />
          </div>

          <div>
            <h2>Monetra<span>.</span></h2>
            <p>Personal Finance</p>
          </div>

          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="nav-label">MENU UTAMA</div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${active === item.name ? "active" : ""}`}
                onClick={() => {
                  setActive(item.name);
                  setMenuOpen(false);
                  setShowForm(false);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>
            <h3>Kelola uang lebih baik</h3>
            <p>Bangun kebiasaan finansial yang sehat.</p>
          </div>

          <button
            className={`nav-item ${active === "Pengaturan" ? "active" : ""}`}
            onClick={() => {
              setActive("Pengaturan");
              setMenuOpen(false);
              setShowForm(false);
            }}
          >
            <Settings size={19} />
            <span>Pengaturan</span>
          </button>

          <div className="profile">
            <div className="avatar">U</div>
            <div className="profile-info">
             <strong>{session?.user?.email || "Pengguna"}</strong>
              <span>Akun Monetra</span>
            </div>
            <button
  type="button"
  onClick={async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Gagal logout: " + error.message);
    }
  }}
  style={{
    background: "#292929",
    color: "white",
    border: "none",
    padding: "8px 12px",
    borderRadius: "8px",
    cursor: "pointer",
  }}
>
  Logout
</button>
          </div>
        </div>
      </aside>

      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-button"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="breadcrumb">Workspace / Personal</p>
              <h1>{active}</h1>
            </div>
          </div>

          <div className="topbar-right">
            <button className="icon-button">
              <Search size={19} />
            </button>

            <div style={{ position: "relative" }}>
              <button
                className="icon-button notification"
                onClick={() => setShowNotifications((value) => !value)}
                title="Notifikasi anggaran"
              >
                <Bell size={19} />
                {notificationCount > 0 && (
                  <i />
                )}
                {notificationCount > 0 && (
                  <span style={{
                    position: "absolute",
                    top: "-7px",
                    right: "-7px",
                    minWidth: "17px",
                    height: "17px",
                    borderRadius: "20px",
                    background: "#ff6b6b",
                    color: "white",
                    fontSize: "10px",
                    display: "grid",
                    placeItems: "center",
                    padding: "0 3px",
                    fontWeight: "bold",
                  }}>
                    {notificationCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div style={{
                  position: "absolute",
                  top: "48px",
                  right: 0,
                  width: "min(340px, 85vw)",
                  maxHeight: "420px",
                  overflowY: "auto",
                  zIndex: 100,
                  background: "#171717",
                  border: "1px solid #444",
                  borderRadius: "12px",
                  padding: "16px",
                  boxShadow: "0 12px 35px rgba(0,0,0,0.45)",
                }}>
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "14px",
                  }}>
                    <strong>Notifikasi Budget</strong>
                    <button
                      onClick={() => setShowNotifications(false)}
                      style={deleteButtonStyle}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {budgetNotifications.length === 0 ? (
                    <div style={{
                      textAlign: "center",
                      padding: "22px 8px",
                      color: "#aaa",
                    }}>
                      <CheckCircle2
                        size={28}
                        color="#4ade80"
                        style={{ marginBottom: "8px" }}
                      />
                      <p style={{ margin: 0 }}>
                        Semua anggaran bulan ini masih aman.
                      </p>
                    </div>
                  ) : (
                    budgetNotifications.map((item) => {
                      const StatusIcon = item.status.icon;

                      return (
                        <div
                          key={item.id}
                          style={{
                            padding: "12px",
                            borderRadius: "9px",
                            background: item.status.background,
                            marginBottom: "10px",
                          }}
                        >
                          <div style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "center",
                            color: item.status.color,
                          }}>
                            <StatusIcon size={17} />
                            <strong style={{ fontSize: "13px" }}>
                              {item.status.label}
                            </strong>
                          </div>

                          <strong style={{
                            display: "block",
                            marginTop: "8px",
                          }}>
                            {item.category}
                          </strong>

                          <p style={{
                            margin: "5px 0",
                            fontSize: "12px",
                            color: "#ccc",
                          }}>
                            Terpakai {rupiah(item.spent)} dari {rupiah(item.limit)}
                          </p>

                          <div style={{
                            height: "7px",
                            background: "#333",
                            borderRadius: "10px",
                            overflow: "hidden",
                          }}>
                            <div style={{
                              width: `${Math.min(item.percent, 100)}%`,
                              height: "100%",
                              background: item.status.color,
                            }} />
                          </div>

                          <p style={{
                            margin: "5px 0 0",
                            fontSize: "11px",
                            color: "#aaa",
                          }}>
                            {Math.round(item.percent)}% digunakan
                          </p>
                        </div>
                      );
                    })
                  )}

                  <button
                    onClick={() => {
                      setActive("Budget");
                      setShowNotifications(false);
                    }}
                    style={{
                      ...submitStyle,
                      marginTop: "8px",
                    }}
                  >
                    Buka halaman Budget
                  </button>
                </div>
              )}
            </div>

            <div className="top-avatar">U</div>
          </div>
        </header>

        {/* DASHBOARD */}
        {active === "Dashboard" && (
          <>
            <section className="welcome-row">
              <div>
                <h2>Selamat datang! 👋</h2>
                <p>Ini ringkasan kondisi keuanganmu.</p>
              </div>

              <span className="date-label">
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </section>

            {/* RINGKASAN SALDO */}
            <section className="overview-grid">
              <div className="balance-card">
                <div className="balance-top">
                  <span>Total seluruh uang</span>
                  <button onClick={() => setShowBalance(!showBalance)}>
                    {showBalance ? <Eye size={19} /> : <EyeOff size={19} />}
                  </button>
                </div>

                <h2>{displayMoney(totalBalance)}</h2>

                <div className="balance-footer">
                  <span>
                    <Wallet size={15} /> {accounts.length} akun penyimpanan
                  </span>
                  <span className="balance-tag">Keuangan pribadi</span>
                </div>

                <div className="balance-decoration" />
              </div>

              <div className="summary-card">
                <div className="summary-icon income-icon">
                  <ArrowDownLeft size={20} />
                </div>
                <span>Total pemasukan</span>
                <h3>{displayMoney(totalIncome)}</h3>
                <small>Seluruh riwayat</small>
              </div>

              <div className="summary-card">
                <div className="summary-icon expense-icon">
                  <ArrowUpRight size={20} />
                </div>
                <span>Total pengeluaran</span>
                <h3>{displayMoney(totalExpense)}</h3>
                <small>Seluruh riwayat</small>
              </div>
            </section>

            {/* NOTIFIKASI BUDGET DASHBOARD */}
            {budgetNotifications.length > 0 && (
              <section className="section-block">
                <div style={{
                  padding: "16px",
                  border: "1px solid rgba(251,191,36,0.35)",
                  background: "rgba(251,191,36,0.08)",
                  borderRadius: "12px",
                }}>
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginBottom: "10px",
                  }}>
                    <AlertTriangle color="#fbbf24" size={20} />
                    <strong>
                      Perhatian! Ada {budgetNotifications.length} anggaran yang perlu diperiksa.
                    </strong>
                  </div>

                  {budgetNotifications.slice(0, 3).map((item) => (
                    <p key={item.id} style={{
                      margin: "7px 0",
                      color: "#ddd",
                      fontSize: "13px",
                    }}>
                      • {item.category}: {Math.round(item.percent)}% terpakai
                    </p>
                  ))}

                  <button
                    className="text-button"
                    onClick={() => setActive("Budget")}
                  >
                    Periksa anggaran →
                  </button>
                </div>
              </section>
            )}

            {/* STATISTIK BULANAN */}
            <section className="section-block">
              <div className="section-heading">
                <div>
                  <h2>Statistik keuangan</h2>
                  <p>Perbandingan pemasukan dan pengeluaran 6 bulan terakhir.</p>
                </div>
              </div>

              <div className="overview-grid">
                <div className="summary-card">
                  <div className="summary-icon income-icon">
                    <ArrowDownLeft size={20} />
                  </div>
                  <span>Pemasukan bulan ini</span>
                  <h3>{displayMoney(monthlySummary.currentIncome)}</h3>
                  <small>Bulan berjalan</small>
                </div>

                <div className="summary-card">
                  <div className="summary-icon expense-icon">
                    <ArrowUpRight size={20} />
                  </div>
                  <span>Pengeluaran bulan ini</span>
                  <h3>{displayMoney(monthlySummary.currentExpense)}</h3>
                  <small>Bulan berjalan</small>
                </div>

                <div className="summary-card">
                  <div className="summary-icon">
                    <Wallet size={20} />
                  </div>
                  <span>Selisih bulan ini</span>
                  <h3>{displayMoney(monthlySummary.currentDifference)}</h3>
                  <small>
                    {monthlySummary.currentDifference >= 0
                      ? "Pemasukan lebih besar"
                      : "Pengeluaran lebih besar"}
                  </small>
                </div>
              </div>

              <div className="transaction-card" style={{ padding: "22px" }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "24px",
                }}>
                  <strong>Grafik 6 bulan terakhir</strong>
                  <span style={{ color: "#aaa", fontSize: "13px" }}>Rupiah</span>
                </div>

                <div style={{
                  display: "flex",
                  alignItems: "end",
                  justifyContent: "space-around",
                  gap: "12px",
                  height: "210px",
                  borderBottom: "1px solid #444",
                  paddingBottom: "12px",
                }}>
                  {monthlySummary.monthlyData.map((item, index) => (
                    <div key={index} style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "end",
                      height: "100%",
                      gap: "8px",
                    }}>
                      <div style={{
                        display: "flex",
                        alignItems: "end",
                        justifyContent: "center",
                        gap: "4px",
                        height: "170px",
                        width: "100%",
                      }}>
                        <div
                          title={`Pemasukan: ${rupiah(item.income)}`}
                          style={{
                            width: "35%",
                            maxWidth: "28px",
                            height: `${(item.income / maxMonthlyValue) * 100}%`,
                            minHeight: item.income > 0 ? "3px" : "0",
                            background: "#39b982",
                            borderRadius: "5px 5px 0 0",
                          }}
                        />
                        <div
                          title={`Pengeluaran: ${rupiah(item.expense)}`}
                          style={{
                            width: "35%",
                            maxWidth: "28px",
                            height: `${(item.expense / maxMonthlyValue) * 100}%`,
                            minHeight: item.expense > 0 ? "3px" : "0",
                            background: "#e87979",
                            borderRadius: "5px 5px 0 0",
                          }}
                        />
                      </div>
                      <small style={{ color: "#aaa" }}>{item.label}</small>
                    </div>
                  ))}
                </div>

                <div style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "22px",
                  flexWrap: "wrap",
                  marginTop: "18px",
                  fontSize: "13px",
                }}>
                  <span><span style={{ color: "#39b982" }}>●</span> Pemasukan</span>
                  <span><span style={{ color: "#e87979" }}>●</span> Pengeluaran</span>
                </div>
              </div>
            </section>

            {/* PENGELUARAN PER KATEGORI */}
            <section className="section-block">
              <div className="section-heading">
                <div>
                  <h2>Pengeluaran per kategori</h2>
                  <p>Rincian pengeluaran berdasarkan bulan dan tahun.</p>
                </div>
              </div>

              <div className="transaction-card" style={{ padding: "22px" }}>
                <div style={{
                  display: "flex",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "22px",
                }}>
                  <select
                    value={categoryMonth}
                    onChange={(e) => setCategoryMonth(Number(e.target.value))}
                    style={inputStyle}
                  >
                    {budgetMonths.map((month, index) => (
                      <option key={index} value={index}>{month}</option>
                    ))}
                  </select>

                  <select
                    value={categoryYear}
                    onChange={(e) => setCategoryYear(Number(e.target.value))}
                    style={inputStyle}
                  >
                    {Array.from(
                      { length: 5 },
                      (_, i) => new Date().getFullYear() - 2 + i
                    ).map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                {expenseByCategory.length === 0 ? (
                  <p style={{ color: "#aaa" }}>Belum ada pengeluaran bulan ini.</p>
                ) : (
                  expenseByCategory.map((item) => (
                    <div key={item.category} style={{ marginBottom: "20px" }}>
                      <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "10px",
                        marginBottom: "8px",
                      }}>
                        <strong>{item.category}</strong>
                        <span>{rupiah(item.total)}</span>
                      </div>

                      <div style={{
                        height: "9px",
                        background: "#333",
                        borderRadius: "10px",
                        overflow: "hidden",
                      }}>
                        <div style={{
                          width: `${(item.total / maxCategoryExpense) * 100}%`,
                          height: "100%",
                          background: "#e87979",
                          borderRadius: "10px",
                        }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* AKUN PENYIMPANAN */}
            <section className="section-block">
              <div className="section-heading">
                <div>
                  <h2>Akun penyimpanan</h2>
                  <p>Uangmu tersebar di beberapa tempat.</p>
                </div>
                <button className="text-button" onClick={() => setActive("Dompet")}>
                  Lihat semua →
                </button>
              </div>

              <div className="account-grid">
                {accounts.map((account) => (
                  <div className="account-card" key={account.id}>
                    <div className="account-card-top">
                      <div className="account-emoji">{account.icon}</div>
                      <MoreHorizontal size={20} />
                    </div>
                    <span>{account.name}</span>
                    <h3>{displayMoney(account.balance)}</h3>
                    <small>{account.type}</small>
                  </div>
                ))}
              </div>
            </section>

            {/* TRANSAKSI TERBARU */}
            <section className="section-block">
              <div className="section-heading">
                <div>
                  <h2>Transaksi terbaru</h2>
                  <p>Aktivitas keuangan terakhir.</p>
                </div>
                <button className="text-button" onClick={() => setActive("Transaksi")}>
                  Lihat semua →
                </button>
              </div>

              <div className="transaction-card">
                {transactions.length === 0 ? (
                  <p style={{ padding: "20px" }}>Belum ada transaksi.</p>
                ) : (
                  transactions.slice(0, 5).map((t) => (
                    <div className="transaction-row" key={t.id}>
                      <div className="transaction-left">
                        <div className="transaction-emoji">{t.icon}</div>
                        <div>
                          <strong>{t.title}</strong>
                          <span>
                            {t.type === "transfer"
                              ? `${t.from} → ${t.to} · ${t.date}`
                              : `${t.category} · ${t.date}`}
                          </span>
                        </div>
                      </div>
                      <strong className={`transaction-amount ${t.type}`}>
                        {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
                        {displayMoney(t.amount)}
                      </strong>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="quick-action">
              <div>
                <h3>Mulai catat keuanganmu</h3>
                <p>Catat pemasukan, pengeluaran, dan transfer.</p>
              </div>
              <button onClick={() => openForm("income")}>
                <Plus size={18} /> Tambah transaksi
              </button>
            </section>
          </>
        )}

        {/* BUDGET */}
        {active === "Budget" && (
          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Anggaran Bulanan</h2>
                <p>Atur batas pengeluaran setiap kategori.</p>
              </div>
            </div>

            <form onSubmit={saveBudget} style={formStyle}>
              <h3>Tambah / Ubah Budget</h3>

              <label>Kategori</label>
              <select
                value={budgetCategory}
                onChange={(e) => setBudgetCategory(e.target.value)}
                style={inputStyle}
              >
                {expenseCategories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>

              <label>Nominal Budget (Rp)</label>
              <input
                type="number"
                min="1"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                placeholder="Contoh: 500000"
                required
                style={inputStyle}
              />

              <label>Bulan</label>
              <select
                value={budgetMonth}
                onChange={(e) => setBudgetMonth(Number(e.target.value))}
                style={inputStyle}
              >
                {budgetMonths.map((month, index) => (
                  <option key={month} value={index + 1}>{month}</option>
                ))}
              </select>

              <label>Tahun</label>
              <input
                type="number"
                value={budgetYear}
                onChange={(e) => setBudgetYear(Number(e.target.value))}
                required
                style={inputStyle}
              />

              <button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Budget"}
              </button>
            </form>

            <div className="transaction-card" style={{ padding: "22px" }}>
              <h3>Daftar Anggaran</h3>

              {budgets.filter(
                (b) =>
                  Number(b.month) === Number(budgetMonth) &&
                  Number(b.year) === Number(budgetYear)
              ).length === 0 ? (
                <p>Belum ada budget untuk bulan ini.</p>
              ) : (
                budgets
                  .filter(
                    (b) =>
                      Number(b.month) === Number(budgetMonth) &&
                      Number(b.year) === Number(budgetYear)
                  )
                  .map((budget) => {
                    const spent = getBudgetSpent(budget, transactions);
                    const limit = Number(budget.amount);
                    const remaining = limit - spent;
                    const percent = limit > 0 ? (spent / limit) * 100 : 0;
                    const status = getBudgetStatus(spent, limit);
                    const StatusIcon = status.icon;

                    return (
                      <div
                        key={budget.id}
                        style={{
                          padding: "16px 0",
                          borderBottom: "1px solid #444",
                        }}
                      >
                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: "12px",
                        }}>
                          <strong>{budget.category}</strong>

                          <button
                            type="button"
                            onClick={() => deleteBudget(budget)}
                            style={{
                              color: "#ff6b6b",
                              background: "transparent",
                              border: "none",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <div style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "7px",
                          marginTop: "12px",
                          color: status.color,
                          fontSize: "13px",
                        }}>
                          <StatusIcon size={17} />
                          <strong>{status.label}</strong>
                        </div>

                        <p>Terpakai: {rupiah(spent)}</p>
                        <p>Anggaran: {rupiah(limit)}</p>

                        <p style={{
                          color: remaining < 0 ? "#ff6b6b" : "#4ade80",
                        }}>
                          {remaining < 0 ? "Melebihi budget: " : "Sisa budget: "}
                          {rupiah(Math.abs(remaining))}
                        </p>

                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "12px",
                          color: "#aaa",
                          marginBottom: "7px",
                        }}>
                          <span>Penggunaan anggaran</span>
                          <strong>{Math.round(percent)}%</strong>
                        </div>

                        <div style={{
                          height: "9px",
                          background: "#333",
                          borderRadius: "20px",
                          overflow: "hidden",
                          marginTop: "10px",
                        }}>
                          <div style={{
                            width: `${Math.min(percent, 100)}%`,
                            height: "100%",
                            background: status.color,
                            borderRadius: "20px",
                            transition: "width 0.3s ease",
                          }} />
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </section>
        )}

{/* HALAMAN TABUNGAN */}
{active === "Tabungan" && (
  <section className="section-block">
    <div className="section-heading">
      <div>
        <h2>Target Tabungan</h2>
        <p>Wujudkan tujuan finansialmu satu per satu.</p>
      </div>

      <button
        className="primary-btn"
        onClick={() => setShowSavingsForm(!showSavingsForm)}
      >
        <Plus size={18} />
        Tambah Target
      </button>
    </div>

    {/* FORM TARGET */}
    {showSavingsForm && (
      <form
        onSubmit={saveSavingsGoal}
        className="transaction-card"
        style={{ padding: 20, marginBottom: 20 }}
      >
        <h3>Buat Target Baru</h3>

        <label>Nama Target</label>
        <input
          value={savingGoalName}
          onChange={(e) => setSavingGoalName(e.target.value)}
          placeholder="Contoh: Beli Laptop"
          required
        />

        <label>Nominal Target</label>
        <input
          type="number"
          min="1"
          value={savingTargetAmount}
          onChange={(e) => setSavingTargetAmount(e.target.value)}
          placeholder="Contoh: 5000000"
          required
        />

        <label>Rencana Setoran</label>
        <input
          type="number"
          min="1"
          value={savingPlannedAmount}
          onChange={(e) => setSavingPlannedAmount(e.target.value)}
          placeholder="Nominal setoran"
          required
        />

        <label>Frekuensi</label>
        <select
          value={savingSchedule}
          onChange={(e) => setSavingSchedule(e.target.value)}
        >
          <option value="daily">Harian</option>
          <option value="weekly">Mingguan</option>
          <option value="monthly">Bulanan</option>
        </select>

        <label>Tanggal Mulai</label>
        <input
          type="date"
          value={savingStartDate}
          onChange={(e) => setSavingStartDate(e.target.value)}
          required
        />

      

        <button type="submit" disabled={saving}>
          {saving ? "Menyimpan..." : "Simpan Target"}
        </button>
      </form>
    )}

    {/* DAFTAR TARGET */}
    <div className="transaction-card" style={{ padding: 20 }}>
      {savingsGoals.length === 0 ? (
        <p>Belum ada target tabungan. Yuk, buat target pertamamu!</p>
      ) : (
        savingsGoals.map((goal) => {
          const totalSaved = savingsDeposits
            .filter((deposit) => deposit.goal_id === goal.id)
            .reduce((sum, deposit) => sum + Number(deposit.amount), 0);

          const target = Number(goal.target_amount);
          const remaining = Math.max(0, target - totalSaved);
          const percent = Math.min((totalSaved / target) * 100, 100);
          const remainingAmount = Math.max(0, target - totalSaved);

// Rencana setoran per hari
const dailyPlan =
  goal.schedule_type === "daily"
    ? Number(goal.planned_amount)
    : goal.schedule_type === "weekly"
    ? Number(goal.planned_amount) / 7
    : Number(goal.planned_amount) / 30.4375;

// Gunakan rata-rata setoran aktual jika riwayat sudah cukup
const goalDeposits = savingsDeposits.filter(
  (deposit) => deposit.goal_id === goal.id
);

const sortedDeposits = [...goalDeposits].sort(
  (a, b) => new Date(a.deposit_date) - new Date(b.deposit_date)
);

let dailyAverage = dailyPlan;

if (sortedDeposits.length >= 2) {
  const firstDate = new Date(
    sortedDeposits[0].deposit_date + "T00:00:00"
  );

  const lastDate = new Date(
    sortedDeposits[sortedDeposits.length - 1].deposit_date + "T00:00:00"
  );

  const days = Math.round(
    (lastDate - firstDate) / 86400000
  );

  if (days >= 7) {
    const actualTotal = sortedDeposits.reduce(
      (sum, deposit) => sum + Number(deposit.amount),
      0
    );

    dailyAverage = actualTotal / days;
  }
}

// Hitung estimasi tanggal tercapai
const estimatedDays =
  dailyAverage > 0
    ? Math.ceil(remainingAmount / dailyAverage)
    : null;

const estimatedDate = estimatedDays !== null
  ? new Date(Date.now() + estimatedDays * 86400000)
  : null;

          return (
            <div
              key={goal.id}
              style={{
                padding: 18,
                marginBottom: 16,
                border: "1px solid #333",
                borderRadius: 14,
              }}
            >
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
              }}>
                <h3>{goal.name}</h3>

                <button
                  type="button"
                  onClick={() => deleteSavingsGoal(goal)}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <h2>{rupiah(totalSaved)}</h2>
              <p>Target: {rupiah(target)}</p>
              <p>Sisa: {rupiah(remaining)}</p>

              <div style={{
                height: 9,
                background: "#333",
                borderRadius: 20,
                overflow: "hidden",
                margin: "14px 0",
              }}>
                <div style={{
                  width: `${percent}%`,
                  height: "100%",
                  background: "#8557ff",
                  borderRadius: 20,
                }} />
              </div>

              <p>{percent.toFixed(1)}% tercapai</p>
              {totalSaved >= target ? (
  <p style={{ color: "#4ade80" }}>
    🎉 Target berhasil tercapai!
  </p>
) : (
  <p>
    Estimasi tercapai:{" "}
    <strong>
      {estimatedDate
        ? estimatedDate.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "Belum bisa dihitung"}
    </strong>
  </p>
)}

              {totalSaved >= target ? (
                <p>🎉 Target berhasil tercapai!</p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDepositGoalId(goal.id);
                    setDepositAmount("");
                    setDepositNote("");
                  }}
                >
                  <Plus size={16} /> Tambah Setoran
                </button>
              )}

              {/* FORM SETORAN */}
              {depositGoalId === goal.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addSavingsDeposit(
                      goal.id,
                      depositAmount,
                      depositNote
                    );
                    setDepositAmount("");
                    setDepositNote("");
                    setDepositGoalId("");
                  }}
                  style={{ marginTop: 15 }}
                >
                  <label>Nominal Setoran</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="Masukkan nominal"
                  />

                  <label>Catatan (Opsional)</label>
                  <input
                    value={depositNote}
                    onChange={(e) => setDepositNote(e.target.value)}
                    placeholder="Contoh: Uang saku"
                  />

                  <button type="submit" disabled={saving}>
                    Simpan Setoran
                  </button>

                  <button
                    type="button"
                    onClick={() => setDepositGoalId("")}
                  >
                    Batal
                  </button>
                </form>
              )}

              {/* RIWAYAT SETORAN */}
              <details style={{ marginTop: 15 }}>
                <summary>Riwayat Setoran</summary>

                {savingsDeposits
                  .filter((deposit) => deposit.goal_id === goal.id)
                  .map((deposit) => (
                    <div
                      key={deposit.id}
                      style={{
                        padding: 10,
                        borderBottom: "1px solid #333",
                      }}
                    >
                      <strong>{rupiah(Number(deposit.amount))}</strong>
                      <p>{deposit.deposit_date}</p>
                      {deposit.note && <p>{deposit.note}</p>}
                    </div>
                  ))}
              </details>
            </div>
          );
        })
      )}
    </div>
  </section>
)}

        {/* TRANSAKSI */}
        {active === "Transaksi" && (
          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Catatan transaksi</h2>
                <p>Kelola pemasukan, pengeluaran, dan transfer.</p>
              </div>

              <button
                className="text-button"
                onClick={() => setShowForm(!showForm)}
              >
                <Plus size={17} />
                {showForm ? "Tutup" : "Tambah transaksi"}
              </button>
            </div>

            {showForm && (
              <form onSubmit={handleSubmit} style={formStyle}>
                <h2>Tambah transaksi baru</h2>

                <div style={typeButtonsStyle}>
                  {[
                    ["income", "Pemasukan"],
                    ["expense", "Pengeluaran"],
                    ["transfer", "Transfer"],
                  ].map(([type, label]) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => setFormData((prev) => ({ ...prev, type }))}
                      style={{
                        ...typeButtonStyle,
                        background: formData.type === type ? "#444" : "#171717",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <label>Nama transaksi</label>
                <input
                  required
                  placeholder="Contoh: Uang saku"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  style={inputStyle}
                />

                <label>Nominal (Rp)</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Contoh: 50000"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, amount: e.target.value }))
                  }
                  style={inputStyle}
                />

                {formData.type === "transfer" ? (
                  <>
                    <label>Dari akun</label>
                    <select
                      value={formData.from}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, from: e.target.value }))
                      }
                      style={inputStyle}
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.name}>{a.name}</option>
                      ))}
                    </select>

                    <label>Ke akun</label>
                    <select
                      value={formData.to}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, to: e.target.value }))
                      }
                      style={inputStyle}
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.name}>{a.name}</option>
                      ))}
                    </select>
                  </>
                ) : (
                  <>
                    <label>Kategori</label>

                    {formData.type === "expense" ? (
                      <select
                        value={formData.category}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            category: e.target.value,
                          }))
                        }
                        style={inputStyle}
                      >
                        <option value="">Pilih kategori</option>
                        {expenseCategories.map((category) => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        placeholder="Contoh: Uang saku"
                        value={formData.category}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            category: e.target.value,
                          }))
                        }
                        style={inputStyle}
                      />
                    )}

                    <label>Akun penyimpanan</label>
                    <select
                      value={formData.account}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, account: e.target.value }))
                      }
                      style={inputStyle}
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.name}>{a.name}</option>
                      ))}
                    </select>
                  </>
                )}

                <button
                  type="submit"
                  style={{ ...submitStyle, opacity: saving ? 0.6 : 1 }}
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan transaksi"}
                </button>
              </form>
            )}

            <div
  className="transaction-card"
  style={{ padding: "18px", marginBottom: "18px" }}
>
  <div style={{ position: "relative", marginBottom: "14px" }}>
    <Search
      size={18}
      style={{
        position: "absolute",
        left: "13px",
        top: "50%",
        transform: "translateY(-50%)",
        color: "#aaa",
      }}
    />

    <input
      type="text"
      placeholder="Cari nama, kategori, atau akun transaksi..."
      value={searchTransaction}
      onChange={(e) => setSearchTransaction(e.target.value)}
      style={{ ...inputStyle, paddingLeft: "42px" }}
    />
  </div>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
      gap: "12px",
    }}
  >
    <select
      value={filterType}
      onChange={(e) => setFilterType(e.target.value)}
      style={inputStyle}
    >
      <option value="all">Semua jenis</option>
      <option value="income">Pemasukan</option>
      <option value="expense">Pengeluaran</option>
      <option value="transfer">Transfer</option>
    </select>

    <select
      value={filterAccount}
      onChange={(e) => setFilterAccount(e.target.value)}
      style={inputStyle}
    >
      <option value="all">Semua dompet</option>
      {accounts.map((account) => (
        <option key={account.id} value={account.name}>
          {account.name}
        </option>
      ))}
    </select>

    <select
      value={filterMonth}
      onChange={(e) => setFilterMonth(e.target.value)}
      style={inputStyle}
    >
      <option value="all">Semua bulan</option>
      {budgetMonths.map((month, index) => (
        <option key={index} value={index + 1}>
          {month}
        </option>
      ))}
    </select>

    <select
      value={filterYear}
      onChange={(e) => setFilterYear(e.target.value)}
      style={inputStyle}
    >
      <option value="all">Semua tahun</option>
      {Array.from(
        { length: 5 },
        (_, i) => new Date().getFullYear() - 2 + i
      ).map((year) => (
        <option key={year} value={year}>
          {year}
        </option>
      ))}
    </select>
  </div>

  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "10px",
      flexWrap: "wrap",
      marginTop: "15px",
    }}
  >
    <span style={{ color: "#aaa", fontSize: "13px" }}>
      Menampilkan {filteredTransactions.length} dari {transactions.length} transaksi
    </span>

    <button
      type="button"
      onClick={() => {
        setSearchTransaction("");
        setFilterType("all");
        setFilterAccount("all");
        setFilterMonth("all");
        setFilterYear("all");
      }}
      style={{
        background: "#292929",
        color: "white",
        border: "1px solid #444",
        borderRadius: "8px",
        padding: "9px 13px",
        cursor: "pointer",
      }}
    >
      Reset filter
    </button>
  </div>
</div><div className="transaction-card">
             {transactions.length === 0 ? (
  <p style={{ padding: "20px" }}>Belum ada transaksi.</p>
) : filteredTransactions.length === 0 ? (
  <p style={{ padding: "20px", color: "#aaa" }}>
    Tidak ada transaksi yang cocok dengan pencarian atau filter.
  </p>
) : (
                filteredTransactions.map((t) => (
                  <div className="transaction-row" key={t.id}>
                    <div className="transaction-left">
                      <div className="transaction-emoji">{t.icon}</div>
                      <div>
                        <strong>{t.title}</strong>
                        <span>
                          {t.type === "transfer"
                            ? `${t.from} → ${t.to} · ${t.date}`
                            : `${t.category} · ${t.account} · ${t.date}`}
                        </span>
                      </div>
                    </div>

                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                    }}>
                      <strong className={`transaction-amount ${t.type}`}>
                        {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
                        {displayMoney(t.amount)}
                      </strong>

                      <button
                        onClick={() => deleteTransaction(t)}
                        title="Hapus transaksi"
                        style={deleteButtonStyle}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* DOMPET */}
        {active === "Dompet" && (
          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Semua akun</h2>
                <p>Ringkasan saldo setiap tempat penyimpanan.</p>
              </div>
            </div>

            <div className="account-grid">
              {accounts.map((a) => (
                <div className="account-card" key={a.id}>
                  <div className="account-card-top">
                    <div className="account-emoji">{a.icon}</div>
                    <MoreHorizontal size={20} />
                  </div>
                  <span>{a.name}</span>
                  <h3>{displayMoney(a.balance)}</h3>
                  <small>{a.type}</small>
                </div>
              ))}
            </div>

            <button
              className="text-button"
              onClick={() => openForm("transfer")}
            >
              <ArrowRightLeft size={17} />
              Transfer antar-akun
            </button>
          </section>
        )}

        {/* LAPORAN KEUANGAN */}
        {active === "Laporan" && (
          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Laporan Keuangan</h2>
                <p>Ringkasan pemasukan dan pengeluaranmu.</p>
              </div>

              <button
                className="text-button"
                onClick={() => window.print()}
              >
                ↓ Download PDF
              </button>
            </div>

            <div className="overview-grid">
              <div className="summary-card">
                <span>Total Pemasukan</span>
                <h3>{displayMoney(reportIncome)}</h3>
              </div>
              <div className="summary-card">
                <span>Total Pengeluaran</span>
                <h3>{displayMoney(reportExpense)}</h3>
              </div>
              <div className="summary-card">
                <span>Selisih</span>
                <h3>{displayMoney(reportDifference)}</h3>
              </div>
            </div>

            <div className="transaction-card" style={{ padding: "22px" }}>
              <div style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                marginBottom: "22px",
              }}>
                <select
                  value={reportMonth}
                  onChange={(e) => setReportMonth(Number(e.target.value))}
                  style={inputStyle}
                >
                  {budgetMonths.map((month, index) => (
                    <option key={index} value={index}>{month}</option>
                  ))}
                </select>

                <select
                  value={reportYear}
                  onChange={(e) => setReportYear(Number(e.target.value))}
                  style={inputStyle}
                >
                  {Array.from(
                    { length: 5 },
                    (_, i) => new Date().getFullYear() - 2 + i
                  ).map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>

              <h3>Riwayat Transaksi</h3>

              {reportTransactions.length === 0 ? (
                <p style={{ padding: "20px 0", color: "#aaa" }}>
                  Tidak ada transaksi pada bulan ini.
                </p>
              ) : (
                reportTransactions.map((t) => (
                  <div className="transaction-row" key={t.id}>
                    <div className="transaction-left">
                      <div className="transaction-emoji">{t.icon}</div>
                      <div>
                        <strong>{t.title}</strong>
                        <span>
                          {t.type === "transfer"
                            ? `${t.from} → ${t.to} · ${t.date}`
                            : `${t.category} · ${t.account} · ${t.date}`}
                        </span>
                      </div>
                    </div>

                    <strong className={`transaction-amount ${t.type}`}>
                      {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
                      {displayMoney(t.amount)}
                    </strong>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        
{/* HALAMAN PENGATURAN */}
{active === "Pengaturan" && (
  <section className="coming-soon">
    <div className="coming-icon">
      <Settings size={32} />
    </div>

    <h2>Pengaturan Akun</h2>
    <p>Kelola keamanan akun Monetra kamu.</p>

    <div className="transaction-card" style={{ padding: "20px", marginTop: "20px" }}>
      <h3>Ganti Password</h3>

      <p>Email akun:</p>
      <strong>{session?.user?.email || "Tidak tersedia"}</strong>

      {!showPasswordForm && (
        <button
          onClick={() => setShowPasswordForm(true)}
          style={{ marginTop: "15px" }}
        >
          Ganti Password
        </button>
      )}

      {showPasswordForm && (
        <div style={{ marginTop: "20px" }}>
          {!otpSent ? (
            <button
              onClick={sendPasswordOtp}
              disabled={passwordLoading}
            >
              {passwordLoading ? "Mengirim..." : "Kirim Kode OTP ke Gmail"}
            </button>
          ) : (
            <>
              <p>Kode OTP sudah dikirim ke email kamu.</p>

              <input
                type="text"
                placeholder="Masukkan kode OTP"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                maxLength={6}
              />

              <input
                type="password"
                placeholder="Password baru"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              <input
                type="password"
                placeholder="Konfirmasi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <button
                onClick={verifyAndChangePassword}
                disabled={passwordLoading}
                style={{ marginTop: "12px" }}
              >
                {passwordLoading ? "Memproses..." : "Verifikasi dan Ganti Password"}
              </button>
            </>
          )}

          <button
            onClick={() => {
              setShowPasswordForm(false);
              setOtpSent(false);
              setOtpCode("");
              setNewPassword("");
              setConfirmPassword("");
            }}
            style={{ marginTop: "12px" }}
          >
            Batal
          </button>
        </div>
      )}
    </div>

    <button onClick={() => setActive("Dashboard")}>
      Kembali ke Dashboard
    </button>
  </section>
)}



        <footer className="footer">
          Monetra Finance <span>•</span> Personal finance made simple.
        </footer>
      </main>
    </div>
  );
}
