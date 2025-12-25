import React, { createContext, useState, useContext, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  const api = axios.create({
    baseURL: "http://127.0.0.1:8000/api",
  });

  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  }

  useEffect(() => {
    if (token) {
      verifyToken();
    } else {
      setLoading(false);
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      const response = await api.get("/profile/");
      setUser(response.data);
    } catch (error) {
      console.log("Токен невалиден, выходим");
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (identifier, password) => {
    try {
      console.log("Попытка входа с:", identifier);

      const isEmail = identifier.includes("@");

      let username = identifier;
      if (isEmail) {
        try {
          const findResponse = await api.get(`/find-user/?email=${identifier}`);
          username = findResponse.data.username;
        } catch (findError) {
          return {
            success: false,
            error: "Пользователь с таким email не найден",
          };
        }
      }

      const response = await api.post("/token/", {
        username: username,
        password,
      });

      console.log("Ответ от API:", response.data);

      const { access, refresh } = response.data;
      localStorage.setItem("token", access);
      localStorage.setItem("refresh_token", refresh);
      setToken(access);
      api.defaults.headers.common["Authorization"] = `Bearer ${access}`;

      const userResponse = await api.get("/profile/");
      console.log("Данные пользователя:", userResponse.data);
      setUser(userResponse.data);

      return { success: true };
    } catch (error) {
      console.error("Ошибка входа ДЕТАЛЬНО:", error.response?.data);

      let errorMessage = "Неверный логин или пароль";

      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.response?.data?.non_field_errors) {
        errorMessage = error.response.data.non_field_errors[0];
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const register = async (username, email, password) => {
    try {
      const response = await api.post("/register/", {
        username,
        email,
        password,
      });

      const { access, refresh } = response.data;

      localStorage.setItem("token", access);
      localStorage.setItem("refresh_token", refresh);
      setToken(access);
      api.defaults.headers.common["Authorization"] = `Bearer ${access}`;

      const userResponse = await api.get("/profile/");
      setUser(userResponse.data);

      return { success: true };
    } catch (error) {
      console.error("Register error:", error.response?.data);
      const errors = error.response?.data;
      let errorMsg = "Ошибка регистрации";

      if (errors?.username)
        errorMsg = `Имя пользователя: ${errors.username[0]}`;
      else if (errors?.email) errorMsg = `Email: ${errors.email[0]}`;
      else if (errors?.password) errorMsg = `Пароль: ${errors.password[0]}`;
      else if (errors?.detail) errorMsg = errors.detail;

      return { success: false, error: errorMsg };
    }
  };

  const logout = () => {

    if (localStorage.getItem("token")) {
      fetch("http://127.0.0.1:8000/api/profile/set-offline/", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }).catch((err) => console.error("Ошибка установки оффлайн:", err));
    }

    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");

    setToken(null);
    setUser(null);

    delete api.defaults.headers.common["Authorization"];

    window.location.href = "/auth";
  };

  const value = {
    user,
    token,
    login,
    register,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
