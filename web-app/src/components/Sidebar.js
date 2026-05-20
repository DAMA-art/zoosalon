import React from 'react';
import { NavLink } from 'react-router-dom';

const Sidebar = () => {
  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_data');
    window.location.href = '/login';
  };

  const menuItems = [
    { path: '/', label: 'Панель управления' },
    { path: '/appointments', label: 'Записи' },
    { path: '/services', label: 'Услуги' },
    { path: '/clients', label: 'Клиенты' },
    { path: '/masters', label: 'Мастера' },
    { path: '/reports', label: 'Отчёты' },
  ];

  return (
    <div style={{
      width: 250,
      height: '100vh',
      backgroundColor: '#263238',
      color: '#fff',
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      left: 0,
      top: 0,
    }}>
      <div style={{
        padding: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        borderBottom: '1px solid #37474f',
      }}>
        <span style={{ fontSize: 28 }}>🐾</span>
        <span style={{ fontSize: 20, fontWeight: 'bold' }}>Зоосалон</span>
      </div>

      <div style={{
        padding: '20px',
        textAlign: 'center',
        borderBottom: '1px solid #37474f',
      }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>👤</div>
        <div style={{ fontSize: 16, fontWeight: 'bold' }}>Администратор</div>
        <div style={{ fontSize: 12, color: '#90a4ae', marginTop: 4 }}>Зоосалон</div>
      </div>

      <nav style={{ flex: 1, padding: '10px 0', overflowY: 'auto' }}>
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 20px',
              color: isActive ? '#fff' : '#b0bec5',
              backgroundColor: isActive ? '#00897b' : 'transparent',
              textDecoration: 'none',
              fontSize: 15,
            })}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <button
        onClick={handleLogout}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 20px',
          backgroundColor: 'transparent',
          color: '#ef5350',
          border: 'none',
          borderTop: '1px solid #37474f',
          cursor: 'pointer',
          fontSize: 15,
          width: '100%',
        }}
      >
        <span></span> Выйти
      </button>
    </div>
  );
};

export default Sidebar;