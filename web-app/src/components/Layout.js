import React from 'react';
import Sidebar from './Sidebar';

const Layout = ({ children }) => {
  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <div style={{
        marginLeft: 250,
        flex: 1,
        minHeight: '100vh',
        backgroundColor: '#f5f5f5',
        padding: '30px',
      }}>
        {children}
      </div>
    </div>
  );
};

export default Layout;