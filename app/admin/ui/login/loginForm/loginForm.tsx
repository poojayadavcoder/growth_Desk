"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import styles from "./loginForm.module.css";
import { Loader2 } from "lucide-react";

const LoginForm = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid username or password");
        setLoading(false);
      } else {
        router.push("/admin/dashboard");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className={styles.form}>
      <h1>Login</h1>
      <input 
        type="text" 
        placeholder="username or email" 
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required 
      />
      <input 
        type="password" 
        placeholder="password" 
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required 
      />
      <button type="submit" disabled={loading} className="cursor-pointer">
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Verifying...</span>
          </span>
        ) : "Login"}
      </button>
      {error && (
        <p className="text-red-500 text-xs font-bold uppercase tracking-wider mt-2 text-center animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      )}
    </form>
  );
};

export default LoginForm;
