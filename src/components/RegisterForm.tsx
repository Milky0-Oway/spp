import React, { useState } from "react";

interface RegisterFormProps {
  onRegister: (credentials: { username: string; password: string }) => void;
  error?: string;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onRegister, error }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRegister({ username, password });
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        maxWidth: "300px",
        margin: "0 auto",
        padding: "20px",
        border: "1px solid #ddd",
      }}
    >
      <h2 style={{ textAlign: "center" }}>Регистрация</h2>
      <label>
        Логин:
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          style={{ marginBottom: "10px", padding: "8px" }}
        />
      </label>
      <label>
        Пароль:
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ marginBottom: "10px", padding: "8px" }}
        />
      </label>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <button
        type="submit"
        style={{ width: "100%", padding: "10px", fontSize: "16px" }}
      >
        Зарегистрироваться
      </button>
    </form>
  );
};

export default RegisterForm;
