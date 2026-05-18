import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import appointmentsService from '../services/appointments.service';

const statusLabels = {
  pending: 'Ожидает',
  confirmed: 'Подтверждена',
  waiting_queue: 'Очередь',
  in_progress: 'В работе',
  completed: 'Выполнена',
  cancelled: 'Отменена',
};

const statusColors = {
  pending: '#fff3e0',
  confirmed: '#e3f2fd',
  waiting_queue: '#f3e5f5',
  in_progress: '#fff9c4',
  completed: '#e8f5e9',
  cancelled: '#ffebee',
};

const statusTextColors = {
  pending: '#e65100',
  confirmed: '#1565c0',
  waiting_queue: '#7b1fa2',
  in_progress: '#f57f17',
  completed: '#2e7d32',
  cancelled: '#c62828',
};

const AppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const data = await appointmentsService.getAll();
      setAppointments(data);
    } catch (err) {
      console.error('Ошибка загрузки записей:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await appointmentsService.updateStatus(id, newStatus);
      loadAppointments();
    } catch (err) {
      alert('Ошибка изменения статуса');
    }
  };

  const filteredAppointments = filter === 'all'
    ? appointments
    : appointments.filter((app) => app.status === filter);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price) => {
    return Number(price || 0).toLocaleString('ru-RU') + ' ₽';
  };

  if (loading) {
    return (
      <Layout>
        <div style={{ textAlign: 'center', padding: 40, color: '#78909c' }}>
          Загрузка записей...
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Записи</h1>
            <p style={styles.subtitle}>Управление записями клиентов</p>
          </div>
        </div>

        {/* Фильтры */}
        <div style={styles.filters}>
          {Object.entries({ all: 'Все', ...statusLabels }).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              style={{
                ...styles.filterBtn,
                ...(filter === key ? styles.filterBtnActive : {}),
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Таблица записей */}
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Клиент</th>
                <th style={styles.th}>Питомец</th>
                <th style={styles.th}>Мастер</th>
                <th style={styles.th}>Дата и время</th>
                <th style={styles.th}>Сумма</th>
                <th style={styles.th}>Статус</th>
                <th style={styles.th}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan={8} style={styles.empty}>
                    Записей не найдено
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((app) => (
                  <tr key={app.id} style={styles.tr}>
                    <td style={styles.td}>#{app.id}</td>
                    <td style={styles.td}>{app.user_id || '—'}</td>
                    <td style={styles.td}>{app.pet_id || '—'}</td>
                    <td style={styles.td}>{app.master_id || '—'}</td>
                    <td style={styles.td}>{formatDate(app.appointment_date)}</td>
                    <td style={styles.td}>{formatPrice(app.total_amount)}</td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.statusBadge,
                          backgroundColor: statusColors[app.status] || '#eceff1',
                          color: statusTextColors[app.status] || '#37474f',
                        }}
                      >
                        {statusLabels[app.status] || app.status}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        style={styles.statusSelect}
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
};

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#263238',
    marginBottom: 5,
  },
  subtitle: {
    color: '#78909c',
    fontSize: 14,
  },
  filters: {
    display: 'flex',
    gap: 8,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  filterBtn: {
    padding: '8px 16px',
    border: '2px solid #e0e0e0',
    borderRadius: 20,
    backgroundColor: '#fff',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: '500',
    color: '#546e7a',
    transition: 'all 0.2s',
  },
  filterBtnActive: {
    backgroundColor: '#00897b',
    color: '#fff',
    borderColor: '#00897b',
  },
  tableContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    textAlign: 'left',
    padding: '14px 16px',
    backgroundColor: '#eceff1',
    color: '#37474f',
    fontSize: 13,
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid #f5f5f5',
  },
  td: {
    padding: '14px 16px',
    fontSize: 13,
    color: '#37474f',
  },
  empty: {
    padding: '40px 16px',
    textAlign: 'center',
    color: '#78909c',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  statusSelect: {
    padding: '6px 8px',
    border: '2px solid #e0e0e0',
    borderRadius: 6,
    fontSize: 12,
    outline: 'none',
    cursor: 'pointer',
    backgroundColor: '#fff',
  },
};

export default AppointmentsPage;