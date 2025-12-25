import React, { useState, useEffect } from "react";
import "./Auth.css";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";

function Auth() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isRegisterParam = searchParams.get("register") === "true";
  const [isLogin, setIsLogin] = useState(!isRegisterParam);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    identifier: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    setIsLogin(!isRegisterParam);
  }, [isRegisterParam]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isLogin) {
      if (formData.password !== formData.confirmPassword) {
        setError("Пароли не совпадают");
        return;
      }
      if (!formData.username.trim()) {
        setError("Имя пользователя обязательно");
        return;
      }
    }

    if (isLogin) {
      const result = await login(formData.identifier, formData.password);
      if (result.success) {
        navigate("/");
      } else {
        setError(result.error);
      }
    } else {
      const result = await register(
        formData.username,
        formData.email,
        formData.password
      );
      if (result.success) {
        navigate("/");
      } else {
        setError(result.error);
      }
    }
  };

  const toggleMode = () => {
    const newMode = !isLogin;
    setIsLogin(newMode);

    setFormData({
      username: "",
      email: "",
      identifier: "",
      password: "",
      confirmPassword: "",
    });
    setError("");

    navigate(newMode ? "/auth" : "/auth?register=true");
  };

  return (
    <div className="auth-page">
      <header className="auth-header">
        <div className="logo">
          <a href="/">TravelDiary</a>
        </div>
      </header>

      <div className="auth-container">
        <h2 className="auth-title">{isLogin ? "Вход" : "Регистрация"}</h2>

        {error && <div className="error-message">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isLogin ? (
            <input
              type="text"
              name="identifier"
              placeholder="Имя пользователя или email"
              value={formData.identifier}
              onChange={handleChange}
              required
              autoComplete="username"
            />
          ) : (
            <>
              <input
                type="text"
                name="username"
                placeholder="Имя пользователя"
                value={formData.username}
                onChange={handleChange}
                required
                autoComplete="username"
              />
              <input
                type="email"
                name="email"
                placeholder="Ваш email"
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            </>
          )}

          <input
            type="password"
            name="password"
            placeholder="Пароль"
            value={formData.password}
            onChange={handleChange}
            required
            autoComplete={isLogin ? "current-password" : "new-password"}
          />

          {!isLogin && (
            <input
              type="password"
              name="confirmPassword"
              placeholder="Подтвердите пароль"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              autoComplete="new-password"
            />
          )}

          <button type="submit" className="auth-submit">
            {isLogin ? "Войти" : "Зарегистрироваться"}
          </button>
        </form>

        <p className="auth-toggle">
          {isLogin ? "Нет аккаунта?" : "Уже есть аккаунт?"}
          <button type="button" onClick={toggleMode} className="toggle-mode">
            {isLogin ? "Зарегистрироваться" : "Войти"}
          </button>
        </p>
      </div>

      <footer className="footer">
        <div className="footer-logo">TravelDiary</div>
        <div className="footer-contacts">
          <p>support@traveldiary.ru</p>
          <p>+7 (999) 123-45-67</p>
        </div>
      </footer>
    </div>
  );
}

export default Auth;
