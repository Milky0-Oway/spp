import React from "react";

interface RegisterFormProps {
  onRegister: (credentials: { username: string; password: string }) => void;
  error?: string;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onRegister, error }) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const credentials = {
      username: formData.get("username") as string,
      password: formData.get("password") as string,
    };
    onRegister(credentials);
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
          name="username"
          required
          style={{ marginBottom: "10px", padding: "8px" }}
        />
      </label>
      <label>
        Пароль:
        <input
          type="password"
          name="password"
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
