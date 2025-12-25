import React, { useState } from 'react';
import './CreatePosts.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function CreatePosts() {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth(); 
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    description: '',
  });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImage(e.target.files[0]);

      const reader = new FileReader();
      reader.onload = (event) => {
        console.log('Файл выбран:', e.target.files[0].name);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const authToken = token || localStorage.getItem('token');
    if (!authToken) {
      setError('Вы не авторизованы. Пожалуйста, войдите снова.');
      setLoading(false);
      setTimeout(() => navigate('/auth'), 2000);
      return;
    }

    // Проверяем обязательные поля
    if (!formData.title.trim() || !formData.location.trim() || !formData.description.trim()) {
      setError('Заполните все обязательные поля');
      setLoading(false);
      return;
    }

    const formDataToSend = new FormData();
    formDataToSend.append('title', formData.title);
    formDataToSend.append('location', formData.location);
    formDataToSend.append('description', formData.description);
    
    if (image) {
      formDataToSend.append('image', image);
    }

    try {
      console.log('Отправка поста с токеном:', authToken ? 'Есть' : 'Нет');
      
      const response = await fetch('http://127.0.0.1:8000/api/posts/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
        body: formDataToSend
      });

      console.log('Статус ответа:', response.status);
      
      if (response.status === 201 || response.status === 200) {
        const data = await response.json();
        console.log('Пост создан:', data);
        alert('Пост успешно создан!');
        navigate('/');
      } else if (response.status === 401) {
        setError('Сессия истекла. Пожалуйста, войдите снова.');
        logout();
        setTimeout(() => navigate('/auth'), 2000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Ошибка сервера:', errorData);
        setError(errorData.detail || `Ошибка ${response.status}: Не удалось создать пост`);
      }
    } catch (error) {
      console.error('Ошибка сети:', error);
      setError('Ошибка сети или сервера. Проверьте подключение.');
    } finally {
      setLoading(false);
    }
  };

  if (!user && !localStorage.getItem('token')) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="create-posts-page">
      <Header />
      
      <div className="create-container">
        <h2 className="create-title">Создание поста</h2>
        
        {error && (
          <div className="error-message" style={{ 
            color: '#E76F51', 
            backgroundColor: '#FFEBEE',
            padding: '15px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '16px'
          }}>
            {error}
          </div>
        )}
        
        <form className="create-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Заголовок поста</label>
            <input
              type="text"
              id="title"
              name="title"
              placeholder="Введите заголовок"
              value={formData.title}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="location">Место</label>
            <input
              type="text"
              id="location"
              name="location"
              placeholder="Где вы побывали?"
              value={formData.location}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Описание поста</label>
            <textarea
              id="description"
              name="description"
              placeholder="Расскажите о вашем путешествии..."
              value={formData.description}
              onChange={handleChange}
              required
              disabled={loading}
              rows="5"
            />
          </div>

          <div className="form-group">
            <label htmlFor="image-upload">Фотография</label>
            <div style={{ marginTop: '10px' }}>
              <input
                type="file"
                id="image-upload"
                className="upload-input"
                accept="image/*"
                onChange={handleImageChange}
                disabled={loading}
                style={{ display: 'none' }}
              />
              <label 
                htmlFor="image-upload" 
                style={{
                  display: 'inline-block',
                  padding: '10px 20px',
                  backgroundColor: '#2A9D8D',
                  color: 'white',
                  borderRadius: '30px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1
                }}
              >
                {image ? 'Изменить фото' : 'Загрузить фотографию'}
              </label>
              
              {image && (
                <div style={{ marginTop: '15px' }}>
                  <p style={{ color: '#2A9D8D', marginBottom: '5px' }}>
                    Выбран файл: <strong>{image.name}</strong>
                  </p>
                </div>
              )}
            </div>
          </div>

          <button 
            type="submit" 
            className="submit-post"
            disabled={loading}
            style={{
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Создание...' : 'Выложить пост'}
          </button>
        </form>
      </div>

      <Footer />
    </div>
  );
}

export default CreatePosts;