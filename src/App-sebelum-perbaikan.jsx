
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import Auth from "./Auth";
import {
  LayoutDashboard, Wallet, ArrowLeftRight,
  ChartNoAxesCombined, Settings, Eye, EyeOff,
  Plus, ArrowUpRight, ArrowDownLeft,
  MoreHorizontal, Bell, Search, Menu, X,
  CreditCard, Trash2, ArrowRightLeft
} from "lucide-react";
import "./index.css";

const initialAccounts = [
  { name: "Cash", type: "Uang tunai", balance: 250000, icon: "💵" },
  { name: "DANA", type: "E-Wallet", balance: 175000, icon: "💙" },
  { name: "Tabungan", type: "Simpanan", balance: 500000, icon: "🏦" },
  { name: "Orang Tua", type: "Titipan", balance: 100000, icon: "👨‍👩‍👦" },
];

const initialTransactions = [];

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Dompet", icon: Wallet },
  { name: "Transaksi", icon: ArrowLeftRight },
  { name: "Laporan", icon: ChartNoAxesCombined },
];

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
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

export default function App() {
    const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error(error);
      setSession(data?.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);
  const [active, setActive] = useState("Dashboard");
  const [showBalance, setShowBalance] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [accounts, setAccounts] = useState([]);
const [transactions, setTransactions] = useState([]);
const [dataLoading, setDataLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    category: "",
    type: "income",
    account: "Cash",
    from: "Cash",
    to: "DANA",
  });
  useEffect(() => {
  if (!session?.user?.id) return;

  async function loadData() {
    setDataLoading(true);

    const { data: savedAccounts, error } = await supabase
      .from("accounts")
      .select("*")
      .eq("user_id", session.user.id);

    if (error) {
      console.error("Gagal mengambil akun:", error.message);
      setDataLoading(false);
      return;
    }

    if (!savedAccounts || savedAccounts.length === 0) {
      const newAccounts = [
        { name: "Cash", balance: 0 },
        { name: "DANA", balance: 0 },
        { name: "Tabungan", balance: 0 },
        { name: "Orang Tua", balance: 0 },
      ].map(account => ({
        ...account,
        user_id: session.user.id,
      }));

      const { data, error: insertError } = await supabase
        .from("accounts")
        .insert(newAccounts)
        .select();

      if (insertError) {
        console.error("Gagal membuat akun:", insertError.message);
        setDataLoading(false);
        return;
      }

      setAccounts(data);
    } else {
      setAccounts(savedAccounts);
    }

    const { data: savedTransactions, error: transactionError } =
      await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

    if (transactionError) {
      console.error("Gagal mengambil transaksi:", transactionError.message);
    } else {
      setTransactions(savedTransactions || []);
    }

    setDataLoading(false);
  }

  loadData();
}, [session]);

 

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  const totalIncome = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const displayMoney = value => showBalance ? rupiah(value) : "••••••••";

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

async function handleSubmit(e) {
  console.log("HANDLE SUBMIT TERPANGGIL");
  e.preventDefault();

  const amount = Number(formData.amount);

  if (!formData.title.trim() || !Number.isFinite(amount) || amount <= 0) {
    alert("Masukkan nama dan nominal dengan benar.");
    return;
  }

  const isTransfer = formData.type === "transfer";

  const account = accounts.find(a => a.name === formData.account);
  const source = accounts.find(a => a.name === formData.from);
  const destination = accounts.find(a => a.name === formData.to);

  if (isTransfer) {
    if (!source || !destination) {
      alert("Akun tidak ditemukan.");
      return;
    }

    if (source.id === destination.id) {
      alert("Akun asal dan tujuan tidak boleh sama.");
      return;
    }

    if (Number(source.balance) < amount) {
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
      Number(account.balance) < amount
    ) {
      alert("Saldo akun tidak mencukupi.");
      return;
    }
  }

  const { data: transactionId, error } = await supabase.rpc(
    "create_transaction",
    {
      p_title: formData.title.trim(),
      p_category: isTransfer
        ? "Transfer"
        : formData.category.trim() || "Lainnya",
      p_type: formData.type,
      p_amount: amount,
      p_account_id: isTransfer ? null : account.id,
      p_from_account_id: isTransfer ? source.id : null,
      p_to_account_id: isTransfer ? destination.id : null,
    }
  );

  if (error) {
    alert("Gagal menyimpan transaksi: " + error.message);
    return;
  }

  const { data: savedAccounts, error: accountError } = await supabase
    .from("accounts")
    .select("*")
    .eq("user_id", session.user.id);

  if (accountError) {
    alert("Transaksi tersimpan, tetapi saldo gagal dimuat ulang.");
    return;
  }

  const { data: savedTransactions, error: transactionError } =
    await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

  setAccounts(savedAccounts);
  
  if (!transactionError) {
    setTransactions(savedTransactions || []);
  }

  resetForm();
  setShowForm(false);
  alert("Transaksi berhasil disimpan!");
}

  async function deleteTransaction(index) {
  const transaction = transactions[index];

  if (!window.confirm("Hapus transaksi ini dan kembalikan perubahan saldonya?")) {
    return;
  }

  const { error } = await supabase.rpc("delete_transaction", {
    p_transaction_id: transaction.id,
  });

  if (error) {
    alert("Gagal menghapus transaksi: " + error.message);
    return;
  }

  setTransactions(prev =>
    prev.filter(t => t.id !== transaction.id)
  );

  const { data, error: accountError } = await supabase
    .from("accounts")
    .select("*")
    .eq("user_id", session.user.id);

  if (accountError) {
    alert("Transaksi terhapus, tetapi saldo gagal dimuat ulang.");
    return;
  }

  setAccounts(data);

  alert("Transaksi berhasil dihapus!");
}

    if (transaction.type === "income" || transaction.type === "expense") {
      const adjustment = transaction.type === "income"
        ? -transaction.amount
        : transaction.amount;

      setAccounts(prev => prev.map(a =>
        a.name === transaction.account
          ? { ...a, balance: a.balance + adjustment }
          : a
      ));
    }

    if (transaction.type === "transfer") {
      setAccounts(prev => prev.map(a => {
        if (a.name === transaction.from) {
          return { ...a, balance: a.balance + transaction.amount };
        }
        if (a.name === transaction.to) {
          return { ...a, balance: a.balance - transaction.amount };
        }
        return a;
      }));
    }

    setTransactions(prev => prev.filter((_, i) => i !== index));
  }

  function openForm(type) {
    resetForm();
    setFormData(prev => ({ ...prev, type }));
    setActive("Transaksi");
    setShowForm(true);
  }
  
if (authLoading) {
  return (
    <div style={{
      background: "#080808",
      color: "white",
      minHeight: "100vh",
      display: "grid",
      placeItems: "center"
    }}>
      Memuat Monetra...
    </div>
  );
}

if (!session) {
  return <Auth />;
}

if (dataLoading) {
  return (
    <div style={{
      background: "#080808",
      color: "white",
      minHeight: "100vh",
      display: "grid",
      placeItems: "center"
    }}>
      Memuat data keuangan...
    </div>
  );
}

    return (
      <div style={{
        background: "#080808",
        color: "white",
        minHeight: "100vh",
        display: "grid",
        placeItems: "center"
      }}>
        Memuat Monetra...
      </div>
    );
  

  if (!session) {
    return <Auth />;
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Wallet size={22} /></div>
          <div>
            <h2>Monetra<span>.</span></h2>
            <p>Personal Finance</p>
          </div>
          <button className="close-menu" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="nav-label">MENU UTAMA</div>
        <nav className="nav-list">
          {navItems.map(item => {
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
          <button className={`nav-item ${active === "Pengaturan" ? "active" : ""}`}
            onClick={() => setActive("Pengaturan")}>
            <Settings size={19} />
            <span>Pengaturan</span>
          </button>
          <div className="profile">
            <div className="avatar">U</div>
            <div className="profile-info">
              <strong>Pengguna</strong>
              <span>Personal Account</span>
            </div>
            <MoreHorizontal size={20} />
          </div>
        </div>
      </aside>

      {menuOpen && (
        <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-button" onClick={() => setMenuOpen(true)}>
              <Menu size={22} />
            </button>
            <div>
              <p className="breadcrumb">Workspace / Personal</p>
              <h1>{active}</h1>
            </div>
          </div>
          <div className="topbar-right">
            <button className="icon-button"><Search size={19} /></button>
            <button className="icon-button notification">
              <Bell size={19} /><i />
            </button>
            <div className="top-avatar">U</div>
          </div>
        </header>

        {active === "Dashboard" && (
          <>
            <section className="welcome-row">
              <div>
                <h2>Selamat malam! 👋</h2>
                <p>Ini ringkasan kondisi keuanganmu.</p>
              </div>
              <span className="date-label">
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric", month: "long", year: "numeric"
                })}
              </span>
            </section>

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
                  <span><Wallet size={15} /> 4 akun penyimpanan</span>
                  <span className="balance-tag">Keuangan pribadi</span>
                </div>
                <div className="balance-decoration" />
              </div>

              <div className="summary-card">
                <div className="summary-icon income-icon"><ArrowDownLeft size={20} /></div>
                <span>Total pemasukan</span>
                <h3>{displayMoney(totalIncome)}</h3>
                <small>Seluruh riwayat</small>
              </div>

              <div className="summary-card">
                <div className="summary-icon expense-icon"><ArrowUpRight size={20} /></div>
                <span>Total pengeluaran</span>
                <h3>{displayMoney(totalExpense)}</h3>
                <small>Seluruh riwayat</small>
              </div>
            </section>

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
                {accounts.map(account => (
                  <div className="account-card" key={account.name}>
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
                {transactions.slice(0, 5).map((t, index) => (
                  <div className="transaction-row" key={index}>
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
                ))}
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

        {active === "Transaksi" && (
          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Catatan transaksi</h2>
                <p>Kelola pemasukan, pengeluaran, dan transfer.</p>
              </div>
              <button className="text-button" onClick={() => setShowForm(!showForm)}>
                <Plus size={17} /> {showForm ? "Tutup" : "Tambah transaksi"}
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
                      onClick={() => setFormData({ ...formData, type })}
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
                  placeholder={formData.type === "transfer" ? "Contoh: Pindah uang" : "Contoh: Uang saku"}
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  style={inputStyle}
                />

                <label>Nominal (Rp)</label>
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="Contoh: 50000"
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: e.target.value })}
                  style={inputStyle}
                />

                {formData.type === "transfer" ? (
                  <>
                    <label>Dari akun</label>
                    <select
                      value={formData.from}
                      onChange={e => setFormData({ ...formData, from: e.target.value })}
                      style={inputStyle}
                    >
                      {accounts.map(a => <option key={a.name}>{a.name}</option>)}
                    </select>

                    <label>Ke akun</label>
                    <select
                      value={formData.to}
                      onChange={e => setFormData({ ...formData, to: e.target.value })}
                      style={inputStyle}
                    >
                      {accounts.map(a => <option key={a.name}>{a.name}</option>)}
                    </select>
                  </>
                ) : (
                  <>
                    <label>Kategori</label>
                    <input
                      placeholder="Contoh: Makanan, Transportasi"
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                      style={inputStyle}
                    />

                    <label>Akun penyimpanan</label>
                    <select
                      value={formData.account}
                      onChange={e => setFormData({ ...formData, account: e.target.value })}
                      style={inputStyle}
                    >
                      {accounts.map(a => <option key={a.name}>{a.name}</option>)}
                    </select>
                  </>
                )}

                <button type="submit" style={submitStyle}>
                  Simpan transaksi
                </button>
              </form>
            )}

            <div className="transaction-card">
              {transactions.length === 0 ? (
                <p style={{ padding: "20px" }}>Belum ada transaksi.</p>
              ) : transactions.map((t, index) => (
                <div className="transaction-row" key={index}>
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
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <strong className={`transaction-amount ${t.type}`}>
                      {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
                      {displayMoney(t.amount)}
                    </strong>
                    <button
                      onClick={() => deleteTransaction(index)}
                      title="Hapus transaksi"
                      style={deleteButtonStyle}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {active === "Dompet" && (
          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Semua akun</h2>
                <p>Ringkasan saldo setiap tempat penyimpanan.</p>
              </div>
            </div>
            <div className="account-grid">
              {accounts.map(a => (
                <div className="account-card" key={a.name}>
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
            <button className="text-button" onClick={() => openForm("transfer")}>
              <ArrowRightLeft size={17} /> Transfer antar-akun
            </button>
          </section>
        )}

        {active !== "Dashboard" &&
          active !== "Transaksi" &&
          active !== "Dompet" && (
            <section className="coming-soon">
              <div className="coming-icon"><CreditCard size={32} /></div>
              <h2>{active}</h2>
              <p>Halaman ini akan kita bangun pada tahap berikutnya.</p>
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
