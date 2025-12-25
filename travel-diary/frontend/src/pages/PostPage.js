import React, { useState, useEffect } from "react";
import "./PostPage.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function PostPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [userReaction, setUserReaction] = useState(null);

  const placeholderImage =
    "https://via.placeholder.com/800/274554/ffffff?text=No+Image";
  const avatarPlaceholder =
    "https://via.placeholder.com/50/2A9D8D/ffffff?text=";

  useEffect(() => {
    fetchPost();
  }, [id]);

  const fetchPost = async () => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/posts/${id}/`);
      if (!response.ok) throw new Error("Post not found");
      const data = await response.json();
      console.log("Данные поста:", data);
      setPost(data);

      if (data.user_liked === "like") {
        setUserReaction("like");
      } else if (data.user_liked === "dislike") {
        setUserReaction("dislike");
      } else {
        setUserReaction(null);
      }
    } catch (error) {
      console.error("Ошибка загрузки поста:", error);
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const getAvatarUrl = (user) => {
    if (!user) return `${avatarPlaceholder}U`;

    if (user.avatar_url) {
      return user.avatar_url;
    }

    if (user.profile?.avatar_url) {
      return user.profile.avatar_url;
    }

    if (user.avatar) {
      return `http://127.0.0.1:8000${user.avatar}`;
    }

    const initial = user.username ? user.username.charAt(0).toUpperCase() : "U";
    return `${avatarPlaceholder}${initial}`;
  };

  const getAvatarInitial = (username) => {
    return username ? username.charAt(0).toUpperCase() : "U";
  };

  const handleLike = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://127.0.0.1:8000/api/posts/${id}/like/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const result = await response.json();
        console.log("Результат лайка:", result);
        await fetchPost();
      }
    } catch (error) {
      console.error("Ошибка лайка:", error);
    }
  };

  const handleDislike = async () => {
    if (!currentUser) {
      navigate("/auth");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://127.0.0.1:8000/api/posts/${id}/dislike/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const result = await response.json();
        console.log("Результат дизлайка:", result);

        if (result.status === "dislike_removed") {
          setUserReaction(null);
        } else if (result.status === "disliked") {
          setUserReaction("dislike");
        }

        await fetchPost();
      }
    } catch (error) {
      console.error("Ошибка дизлайка:", error);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !currentUser) return;

    try {
      const token = localStorage.getItem("token");
      await fetch(`http://127.0.0.1:8000/api/posts/${id}/comments/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: newComment }),
      });
      setNewComment("");
      fetchPost();
    } catch (error) {
      console.error("Ошибка комментария:", error);
    }
  };

  const isLiked = userReaction === "like";
  const isDisliked = userReaction === "dislike";

  if (loading) {
    return (
      <div className="post-page">
        <Header />
        <div className="loading-container">
          <div className="loading">Загрузка поста...</div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="post-page">
        <Header />
        <div className="error-container">
          <h2>Пост не найден</h2>
          <p>Запрошенный пост не существует или был удален.</p>
          <button onClick={() => navigate("/")} className="back-button">
            На главную
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="post-page">
      <Header />

      <div className="post-container">
        {}
        <div className="post-image-section">
          <img src={post.image_url || placeholderImage} alt={post.title} />
        </div>

        {}
        <div className="post-info">
          {}
          <div className="post-header">
            <div className="author-info">
              <img
                src={getAvatarUrl(post.user)}
                alt={post.user?.username}
                className="author-avatar"
                onError={(e) => {
                  const initial = getAvatarInitial(post.user?.username);
                  e.target.src = `${avatarPlaceholder}${initial}`;
                }}
              />
              <div className="author-details">
                <a
                  href={`/users/${post.user?.username}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/users/${post.user?.username}`);
                  }}
                  className="author-name"
                >
                  {post.user?.username}
                </a>
                <p className="post-date">
                  {new Date(post.created_at).toLocaleDateString("ru-RU", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          </div>

          {}
          <div className="post-content">
            <h2 className="post-title">{post.title}</h2>
            <div className="post-location">
              <span className="location-icon">Место:</span>
              <span className="location-text">{post.location}</span>
            </div>
            <p className="post-description">{post.description}</p>
          </div>

          {}
          <div className="post-actions">
            <button
              className={`action-button ${isLiked ? "active" : ""}`}
              onClick={handleLike}
            >
              <span className="icon">{isLiked ? "" : "🤍"}</span>
              <span className="count">{post.like_count || 0}</span>
              <span className="action-text">
                {isLiked ? "Убрать лайк" : "Лайк"}
              </span>
            </button>
            <button
              className={`action-button ${isDisliked ? "active" : ""}`}
              onClick={handleDislike}
            >
              <span className="icon">{isDisliked ? "" : "👎"}</span>
              <span className="count">{post.dislike_count || 0}</span>
              <span className="action-text">
                {isDisliked ? "Убрать дизлайк" : "Дизлайк"}
              </span>
            </button>
          </div>

          {}
          <div className="comments-section">
            <h3 className="comments-title">
              Комментарии ({post.comments?.length || 0})
            </h3>

            {currentUser ? (
              <form className="comment-form" onSubmit={handleCommentSubmit}>
                <div className="comment-input-container">
                  <input
                    type="text"
                    className="comment-input"
                    placeholder="Оставьте комментарий..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <button type="submit" className="comment-submit">
                    Отправить
                  </button>
                </div>
              </form>
            ) : (
              <p className="login-prompt">
                <a href="/auth" className="login-link">
                  Войдите
                </a>
                , чтобы оставлять комментарии
              </p>
            )}

            <div className="comments-list">
              {post.comments && post.comments.length > 0 ? (
                post.comments.map((comment) => (
                  <div key={comment.id} className="comment">
                    <div className="comment-header">
                      <div className="comment-author-info">
                        <span className="comment-author">
                          {comment.user?.username}
                        </span>
                        <span className="comment-date">
                          {new Date(comment.created_at).toLocaleDateString(
                            "ru-RU"
                          )}
                        </span>
                      </div>
                    </div>
                    <p className="comment-text">{comment.text}</p>
                  </div>
                ))
              ) : (
                <p className="no-comments">Пока нет комментариев</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default PostPage;
