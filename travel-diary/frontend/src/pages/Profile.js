import React, { useState, useEffect, useCallback } from "react";
import "./Profile.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Profile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, logout } = useAuth();
  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewAvatar, setPreviewAvatar] = useState(null);
  const [bio, setBio] = useState("");
  const [stats, setStats] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const fetchUserProfile = useCallback(async () => {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/profile/${username}/`
      );
      if (response.ok) {
        const data = await response.json();
        console.log("Профиль загружен:", data);
        setProfileUser(data);
        setBio(data.bio || "");

        if (data.avatar_url) {
          setPreviewAvatar(data.avatar_url);
        }
      } else {
        console.error("Профиль не найден");
      }
    } catch (error) {
      console.error("Ошибка загрузки профиля:", error);
    }
  }, [username]);

  const fetchUserPosts = useCallback(async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/posts/");
      if (response.ok) {
        const allPosts = await response.json();
        const userPosts = allPosts.filter(
          (post) => post.user?.username === username
        );
        setPosts(userPosts);
      }
    } catch (error) {
      console.error("Ошибка загрузки постов:", error);
    }
  }, [username]);

  const fetchUserStats = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://127.0.0.1:8000/api/stats/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Ошибка загрузки статистики:", error);
    }
  }, []);

  useEffect(() => {
    if (username) {
      setLoading(true);
      
      const loadData = async () => {
        await fetchUserProfile();
        await fetchUserPosts();
        
        if (currentUser && currentUser.user?.username === username) {
          await fetchUserStats();
        }
        
        setLoading(false);
      };
      
      loadData();
    }
  }, [username, currentUser, fetchUserProfile, fetchUserPosts, fetchUserStats]);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewAvatar(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveChanges = async () => {
    setUploading(true);
    setError("");

    const token = localStorage.getItem("token");
    if (!token) {
      setError("Вы не авторизованы");
      alert("Ошибка: вы не авторизованы. Пожалуйста, войдите снова.");
      setUploading(false);
      navigate("/auth");
      return;
    }

    console.log();
    const formData = new FormData();

    formData.append("bio", bio || "");

    if (avatarFile) {
      formData.append("avatar", avatarFile);
      console.log("Файл добавлен в FormData:", avatarFile.name);
    }

    try {
      const url = "http://127.0.0.1:8000/api/profile-update/1/";

      console.log("Отправка запроса на:", url);
      console.log("Метод: PATCH");

      const response = await fetch(url, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      console.log("Статус ответа:", response.status);

      let data;
      try {
        data = await response.json();
        console.log("Ответ сервера:", data);
      } catch (jsonError) {
        console.error("Ошибка парсинга JSON:", jsonError);
        throw new Error("Сервер вернул невалидный JSON");
      }

      if (response.ok) {
        console.log("Профиль успешно обновлен!");
        if (data.success !== false) {
          alert("✅ Профиль успешно обновлен!");
          await fetchUserProfile();

          setIsEditing(false);
          setAvatarFile(null);
          setPreviewAvatar(null);
          setTimeout(() => {
            console.log("Перезагрузка страницы...");
            window.location.reload();
          }, 1500);
        } else {
          const errorMsg = data.error || data.message || "Неизвестная ошибка";
          setError(errorMsg);
          alert(`❌ Ошибка: ${errorMsg}`);
        }
      } else {
        const errorMsg =
          data.error || data.detail || `Ошибка ${response.status}`;
        console.error("Ошибка сервера:", errorMsg);
        setError(errorMsg);
        alert(`❌ Ошибка: ${errorMsg}`);
      }
    } catch (error) {
      console.error("Сетевая ошибка:", error);

      let errorMessage = "Ошибка сети при отправке запроса";

      if (error.message.includes("Failed to fetch")) {
        errorMessage =
          "Не удалось подключиться к серверу. Проверьте, запущен ли Django сервер.";
      } else {
        errorMessage = `Ошибка: ${error.message}`;
      }

      setError(errorMessage);
      alert(`❌ ${errorMessage}`);
    } finally {
      setUploading(false);
      console.log();
    }
  };
  const handleSaveChangesSimple = async () => {
    setUploading(true);
    setError("");

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Ошибка авторизации");
      setUploading(false);
      return;
    }
    const formData = new FormData();
    formData.append("bio", bio || "");

    if (avatarFile) {
      formData.append("avatar", avatarFile);
    }

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/update-my-profile/",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const result = await response.json();
      console.log("Результат:", result);

      if (result.success) {
        alert( result.message);
        window.location.reload();
      } else {
        alert("Ошибка: " + (result.error || "Неизвестная ошибка"));
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("🌐 Ошибка сети. Проверьте подключение.");
    } finally {
      setUploading(false);
    }
  };

  const handleCancelEdit = () => {
    if (profileUser) {
      setBio(profileUser.bio || "");
      setPreviewAvatar(profileUser.avatar_url || null);
    }
    setAvatarFile(null);
    setIsEditing(false);
    setError("");
  };

  const isOwnProfile = currentUser && currentUser.user?.username === username;

  const getAvatarUrl = () => {
    if (previewAvatar) return previewAvatar;
    if (profileUser?.avatar_url) return profileUser.avatar_url;
    return "";
  };

  if (loading) {
    return (
      <div className="profile-page">
        <Header />
        <div className="loading-container">
          <div className="loading">Загрузка профиля...</div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="profile-page">
        <Header />
        <div className="error-container">
          <h2>Пользователь не найден</h2>
          <p>Пользователь с именем "{username}" не существует.</p>
          <button onClick={() => navigate("/")} className="back-button">
            На главную
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="profile-page">
      <Header />

      <div className="profile-container">
        {}
        <div className="profile-header">
          <div className="avatar-container">
            <img src={getAvatarUrl()} className="profile-avatar" />

            {isOwnProfile && isEditing && (
              <div className="avatar-edit-overlay">
                <label htmlFor="avatar-upload" className="change-avatar-btn">
                  <span>Изменить фото</span>
                  <input
                    type="file"
                    id="avatar-upload"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    style={{ display: "none" }}
                    disabled={uploading}
                  />
                </label>
                {avatarFile && (
                  <p className="avatar-file-info">
                    Выбран файл: {avatarFile.name}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="profile-info">
            <h1 className="profile-username">
              {profileUser.user?.username || username}
            </h1>

            {profileUser && profileUser.status_display && (
              <p
                className={`profile-status ${
                  profileUser.is_online ? "status-online" : "status-offline"
                }`}
              >
                {profileUser.status_display}
              </p>
            )}

            <p className="profile-meta">Постов: {posts.length}</p>

            {error && (
              <div
                className="error-message"
                style={{
                  color: "#E76F51",
                  backgroundColor: "#FFEBEE",
                  padding: "10px",
                  borderRadius: "5px",
                  margin: "10px 0",
                  fontSize: "14px",
                }}
              >
                {error}
              </div>
            )}

            {isOwnProfile && (
              <div className="profile-actions">
                {isEditing ? (
                  <>
                    {}
                    <button
                      onClick={handleSaveChanges}
                      className="save-bio-btn"
                      disabled={uploading}
                      style={{
                        backgroundColor: "#2A9D8D",
                        color: "white",
                        padding: "10px 20px",
                        borderRadius: "30px",
                        border: "none",
                        cursor: uploading ? "not-allowed" : "pointer",
                        fontSize: "16px",
                        fontFamily: "'Open Sans', sans-serif",
                        marginRight: "10px",
                      }}
                    >
                      {uploading ? "Сохранение..." : "Сохранить изменения"}
                    </button>

                    <button
                      onClick={handleCancelEdit}
                      className="cancel-btn"
                      disabled={uploading}
                      style={{
                        backgroundColor: "#E76F51",
                        color: "white",
                        padding: "10px 20px",
                        borderRadius: "30px",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "16px",
                        fontFamily: "'Open Sans', sans-serif",
                      }}
                    >
                      Отмена
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="edit-profile-btn"
                      onClick={() => setIsEditing(true)}
                      style={{
                        backgroundColor: "#2A9D8D",
                        color: "white",
                        padding: "10px 20px",
                        borderRadius: "30px",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "16px",
                        fontFamily: "'Open Sans', sans-serif",
                        marginRight: "10px",
                      }}
                    >
                      Редактировать
                    </button>
                    <button
                      className="logout-btn"
                      onClick={logout}
                      style={{
                        backgroundColor: "#E76F51",
                        color: "white",
                        padding: "10px 20px",
                        borderRadius: "30px",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "16px",
                        fontFamily: "'Open Sans', sans-serif",
                      }}
                    >
                      Выйти
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {}
        {stats && isOwnProfile && (
          <div className="profile-stats">
            <h3>Статистика:</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Лайков получено:</span>
                <span className="stat-value">{stats.like_count || 0}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Дизлайков получено:</span>
                <span className="stat-value">{stats.dislike_count || 0}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Комментариев написано:</span>
                <span className="stat-value">{stats.comment_count || 0}</span>
              </div>
              {stats.registration_date && (
                <div className="stat-item">
                  <span className="stat-label">Дата регистрации:</span>
                  <span className="stat-value">
                    {new Date(stats.registration_date).toLocaleDateString(
                      "ru-RU"
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {}
        <div className="profile-about">
          <h2 className="about-title">О себе</h2>
          {isOwnProfile && isEditing ? (
            <div className="bio-edit">
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Расскажите о себе..."
                rows={4}
                className="bio-textarea"
                disabled={uploading}
              />
            </div>
          ) : (
            <p className="about-text">
              {profileUser.bio ||
                (isOwnProfile
                  ? "Расскажите о себе..."
                  : "Пользователь пока ничего о себе не рассказал.")}
            </p>
          )}
        </div>

        {}
        <div className="profile-posts">
          <h2 className="posts-title">
            {isOwnProfile ? "Мои путешествия" : "Путешествия пользователя"}
            <span className="posts-count"> ({posts.length})</span>
          </h2>

          {posts.length > 0 ? (
            <div className="posts-grid">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="post-card"
                  onClick={() => navigate(`/post/${post.id}`)}
                >
                  <img
                    src={
                      post.image_url ||
                      "https://via.placeholder.com/400/274554/ffffff?text=No+Image"
                    }
                    alt={post.title}
                    onError={(e) => {
                      e.target.src =
                        "https://via.placeholder.com/400/274554/ffffff?text=No+Image";
                    }}
                  />
                  <div className="post-overlay">
                    <span className="view-icon"></span>
                  </div>
                  <div className="post-stats">
                    <div className="stat">🤍 {post.like_count || 0}</div>
                    <div className="stat">👎 {post.dislike_count || 0}</div>
                    <div className="stat">💬 {post.comments?.length || 0}</div>
                  </div>
                  <div className="post-title-overlay">
                    <h4>{post.title}</h4>
                    <p>{post.location}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-posts">
              <p>
                {isOwnProfile
                  ? "У вас пока нет постов"
                  : "У пользователя пока нет постов"}
              </p>
              {isOwnProfile && (
                <button
                  onClick={() => navigate("/create-posts")}
                  className="create-first-post-btn"
                >
                  Создать первый пост
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default Profile;
