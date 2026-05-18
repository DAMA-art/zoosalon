import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import appointmentsService from '../services/appointments.service';
import servicesService from '../services/services.service';
import api from '../services/api';

const DashboardPage = () => {
  const [stats, setStats] = useState({
    totalAppointments: 0,
    totalServices: 0,
    totalRevenue: 0,
    todayAppointments: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [appointments, services] = await Promise.all([
        appointmentsService.getAll(),
        servicesService.getAll(),
      ]);

      const today = new Date().toISOString().split('T')[0];
      const todayApps = appointments.filter(
        (app) => app.appointment_date?.startsWith(today)
      );

      setStats({
        totalAppointments: appointments.length,
        totalServices: services.length,
        totalRevenue: appointments.reduce(
          (sum, app) => sum + (Number(app.total_amount) || 0),
          0
        ),
        todayAppointments: todayApps.length,
      });
    } catch (err) {
      console.error('Ошибка загрузки данных:', err);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Записей сегодня', value: stats.todayAppointments, icon: '📅', color: '#00897b' },
    { label: 'Всего записей', value: stats.totalAppointments, icon: '📋', color: '#1565c0' },
    { label: 'Услуг в каталоге', value: stats.totalServices, icon: '✂️', color: '#e65100' },
    { label: 'Общая выручка', value: `${stats.totalRevenue.toLocaleString()} ₽`, icon: '💰', color: '#2e7d32' },
  ];

  return (
    <Layout>
      <div>
        <h1 style={styles.pageTitle}>Панель управления</h1>
        <p style={styles.subtitle}>Обзор работы зоосалона</p>

        {loading ? (
          <div style={styles.loading}>Загрузка данных...</div>
        ) : (
          <>
            <div style={styles.statsGrid}>
              {statCards.map((card, index) => (
                <div key={index} style={styles.statCard}>
                  <div style={styles.statIcon}>{card.icon}</div>
                  <div style={styles.statValue}>{card.value}</div>
                  <div style={styles.statLabel}>{card.label}</div>
                </div>
              ))}
            </div>

            <div style={styles.quickActions}>
              <h2 style={styles.sectionTitle}>Быстрые действия</h2>
              <div style={styles.actionsGrid}>
                <a href="/appointments" style={{ ...styles.actionCard, backgroundColor: '#e0f2f1' }}>
                  <span style={styles.actionIcon}>➕</span>
                  <span style={styles.actionText}>Новая запись</span>
                </a>
                <a href="/services" style={{ ...styles.actionCard, backgroundColor: '#e3f2fd' }}>
                  <span style={styles.actionIcon}>✂️</span>
                  <span style={styles.actionText}>Управление услугами</span>
                </a>
                <a href="/clients" style={{ ...styles.actionCard, backgroundColor: '#fff3e0' }}>
                  <span style={styles.actionIcon}>👥</span>
                  <span style={styles.actionText}>Клиенты</span>
                </a>
                <a href="/reports" style={{ ...styles.actionCard, backgroundColor: '#e8f5e9' }}>
                  <span style={styles.actionIcon}>📊</span>
                  <span style={styles.actionText}>Отчёты</span>
                </a>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
};

const styles = {
  pageTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#263238',
    marginBottom: 5,
  },
  subtitle: {
    color: '#78909c',
    marginBottom: 30,
    fontSize: 16,
  },
  loading: {
    textAlign: 'center',
    padding: 40,
    color: '#78909c',
    fontSize: 16,
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 20,
    marginBottom: 30,
  },
  statCard: {
    backgroundColor: '#fff',
    padding: '24px',
    borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    textAlign: 'center',
  },
  statIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#263238',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#78909c',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#263238',
    marginBottom: 16,
  },
  actionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: 16,
  },
  actionCard: {
    padding: '24px',
    borderRadius: 12,
    textDecoration: 'none',
    textAlign: 'center',
    transition: 'transform 0.2s',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 10,
  },
  actionIcon: {
    fontSize: 36,
  },
  actionText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#263238',
  },
};

export default DashboardPage;