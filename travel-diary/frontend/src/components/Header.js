import React, { useState, useEffect } from "react";
import "./Header.css";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Header() {
  const { user, logout } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (user && user.user) {
        try {
          const token = localStorage.getItem("token");
          const response = await fetch(
            "http://127.0.0.1:8000/api/admin/check/",
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          if (response.ok) {
            const data = await response.json();
            setIsAdmin(data.is_admin);
          }
        } catch (error) {
          console.error("Ошибка проверки прав админа:", error);
        }
      }
    };

    checkAdminStatus();
  }, [user]);

  return (
    <header className="header">
      <div className="logo">
        <Link to="/">TravelDiary</Link>
      </div>
      <nav className="nav">
        {user ? (
          <>
            <Link to="/create-posts">Выложить пост</Link>
            <Link to="/about">О нас</Link>

            {}
            {isAdmin && (
              <>
                {}
                <Link to="/admin-panel" className="admin-link">
                Админ-панель
                </Link>
              </>
            )}

            <Link to={`/users/${user.user?.username}`} className="profile-link">
              Профиль ({user.user?.username})
            </Link>
            <button onClick={logout} className="logout-button">
              Выход
            </button>
          </>
        ) : (
          <>
            <Link to="/about">О нас</Link>
            <Link to="/auth" className="login-link">
              Вход
            </Link>
            <Link to="/auth?register=true" className="register-link">
              Регистрация
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default Header;
