import React, { useState, useEffect } from 'react';
import './Home.css';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';

function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const placeholderImage = 'https://via.placeholder.com/452/274554/ffffff?text=No+Image';

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/posts/');
      if (!response.ok) throw new Error('Failed to fetch posts');
      const data = await response.json();
      setPosts(data);
    } catch (error) {
      console.error('Ошибка загрузки постов:', error);
      setError('Не удалось загрузить посты');
    } finally {
      setLoading(false);
    }
  };

  const handlePostClick = (postId) => {
    navigate(`/post/${postId}`);
  };

  const handleStartDiaryClick = () => {
    if (!user) {
      navigate('/auth?register=true');
    } else {
      navigate('/create-posts');
    }
  };

  if (loading) {
    return (
      <div className="home">
        <Header />
        <div className="loading-container">
          <div className="loading">Загрузка постов...</div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="home">
      <Header />

      <section className="banner">
        <div className="banner-content">
          <h1>Делитесь своими путешествиями</h1>
          <button 
            className="banner-button"
            onClick={handleStartDiaryClick}
          >
            Начать вести дневник
          </button>
        </div>
      </section>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <section className="latest">
        <h2>Последние путешествия</h2>
        <div className="posts-grid">
          {posts.length > 0 ? (
            posts.map(post => (
              <div 
                key={post.id} 
                className="post-card"
                onClick={() => handlePostClick(post.id)}
              >
                <img 
                  src={post.image_url || placeholderImage} 
                  alt={post.title} 
                  onError={(e) => {
                    e.target.src = placeholderImage;
                  }}
                />
                <div className="post-overlay">
                  <span className="view-icon"></span>
                  <div className="post-preview">
                    <h3>{post.title}</h3>
                    <p>{post.location}</p>
                    <small>Автор: {post.user?.username || 'Неизвестно'}</small>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="no-posts">
              <p>Пока нет постов. Будьте первым!</p>
              <button 
                className="banner-button"
                onClick={() => navigate('/create-posts')}
              >
                Создать первый пост
              </button>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default Home;