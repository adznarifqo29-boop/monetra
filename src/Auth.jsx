import { useState } from "react";
import { supabase } from "./supabase";
import { Wallet } from "lucide-react";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;

        if (!data.session) {
          setMessage("Pendaftaran berhasil! Silakan cek email untuk konfirmasi.");
        }
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={pageStyle}>
      <form onSubmit={handleSubmit} style={cardStyle}>
        <div style={logoStyle}>
          <Wallet size={25} />
        </div>

        <h1 style={{ marginBottom: 5 }}>
          Monetra<span style={{ color: "#aaa" }}>.</span>
        </h1>

        <p style={{ color: "#888", marginTop: 0 }}>
          {isLogin ? "Masuk ke akun keuanganmu" : "Buat akun Monetra baru"}
        </p>

        <label>Email</label>
        <input
          type="email"
          required
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
        />

        <label>Password</label>
        <input
          type="password"
          required
          minLength={6}
          placeholder="Minimal 6 karakter"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
        />

        {message && <p style={{ color: "#ccc", fontSize: 13 }}>{message}</p>}

        <button type="submit" disabled={loading} style={buttonStyle}>
          {loading ? "Memproses..." : isLogin ? "Masuk" : "Daftar"}
        </button>

        <p style={{ textAlign: "center", color: "#888", fontSize: 13 }}>
          {isLogin ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage("");
            }}
            style={switchStyle}
          >
            {isLogin ? "Daftar sekarang" : "Masuk"}
          </button>
        </p>
      </form>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#080808",
  color: "#fff",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: 20,
  boxSizing: "border-box",
};

const cardStyle = {
  width: "100%",
  maxWidth: 390,
  background: "#111",
  border: "1px solid #292929",
  borderRadius: 16,
  padding: 28,
  display: "grid",
  gap: 14,
  boxSizing: "border-box",
};

const logoStyle = {
  width: 48,
  height: 48,
  borderRadius: 12,
  background: "#252525",
  display: "grid",
  placeItems: "center",
};

const inputStyle = {
  width: "100%",
  padding: 13,
  borderRadius: 8,
  border: "1px solid #444",
  background: "#1a1a1a",
  color: "#fff",
  boxSizing: "border-box",
};

const buttonStyle = {
  padding: 14,
  border: "none",
  borderRadius: 8,
  background: "#fff",
  color: "#000",
  fontWeight: "bold",
  cursor: "pointer",
};

const switchStyle = {
  background: "transparent",
  border: "none",
  color: "#fff",
  cursor: "pointer",
  fontWeight: "bold",
};
