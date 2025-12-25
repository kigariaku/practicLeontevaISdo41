import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';

import Home from './pages/Home';
import Auth from './pages/Auth';
import About from './pages/About';
import CreatePosts from './pages/CreatePosts';
import Profile from './pages/Profile';
import PostPage from './pages/PostPage';
import Admin from './pages/Admin'; // Добавьте импорт

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/about" element={<About />} />
          <Route path="/create-posts" element={<CreatePosts />} />
          <Route path="/users/:username" element={<Profile />} />
          <Route path="/post/:id" element={<PostPage />} />
          <Route path="/admin-panel" element={<Admin />} /> 
        </Routes>
      </div>
    </Router>
  );
}

export default App;