import React, { useState, useEffect } from 'react';
import './Admin.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Admin() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://127.0.0.1:8000/api/admin/check/', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.is_admin) {
            setIsAdmin(true);
          } else {
            navigate('/'); // Перенаправляем если не админ
          }
        } else {
          navigate('/');
        }
      } catch (error) {
        console.error('Ошибка проверки прав:', error);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [navigate]);

  if (loading) {
    return (
      <div className="admin-page">
        <Header />
        <div className="loading">Проверка прав доступа...</div>
        <Footer />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="admin-page">
      <Header />
      <div className="admin-container">
        <h1>Админ-панель TravelDiary</h1>
        <div className="admin-welcome">
          <p>Добро пожаловать в админ-панель!</p>
          <p>Здесь вы можете управлять статистикой и просматривать информацию о пользователях.</p>
        </div>
        
        <div className="admin-links">
          <div className="admin-card">
            <h3>Статистика</h3>
            <p>Просмотр статистики сайта</p>
            <button 
              className="admin-btn"
              onClick={() => alert('Функция в разработке')}
            >
              Открыть
            </button>
          </div>
          
          <div className="admin-card">
            <h3>Пользователи</h3>
            <p>Управление пользователями</p>
            <button 
              className="admin-btn"
              onClick={() => alert('Функция в разработке')}
            >
              Управление
            </button>
          </div>
          
          <div className="admin-card">
            <h3>Django-админка</h3>
            <p>Полное управление контентом</p>
            <a 
              href="http://127.0.0.1:8000/admin/" 
              className="admin-btn-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Перейти
            </a>
          </div>
        </div>
        
        <div className="admin-note">
          <p><strong>Важно:</strong> Для полного управления контентом используйте Django-админку.</p>
          <p>Доступ к Django-админке имеют только суперпользователи.</p>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default Admin;