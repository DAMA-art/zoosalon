import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { appointmentsAPI } from '../services/api';

const statusLabels = {
  pending: '⏳ Ожидает',
  confirmed: '✅ Подтверждена',
  waiting_queue: '🔄 Очередь',
  in_progress: '🔧 В работе',
  completed: '✔️ Выполнена',
  cancelled: '❌ Отменена',
};

const statusColors = {
  pending: '#fff3e0',
  confirmed: '#e3f2fd',
  waiting_queue: '#f3e5f5',
  in_progress: '#fff9c4',
  completed: '#e8f5e9',
  cancelled: '#ffebee',
};

const AppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => { loadAppointments(); }, []);

  const loadAppointments = async () => {
    try {
      const { data } = await appointmentsAPI.getAll();
      setAppointments(data);
    } catch (err) {
      console.error('Ошибка загрузки записей:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (id) => {
    try {
      await appointmentsAPI.updateStatus(id, 'confirmed');
      loadAppointments();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Отменить запись?')) return;
    try {
      await appointmentsAPI.updateStatus(id, 'cancelled');
      loadAppointments();
    } catch (err) {
      alert('Ошибка');
    }
  };

  const filtered = filter === 'all' ? appointments : appointments.filter(a => a.status === filter);

  if (loading) return <Layout><div style={{ textAlign: 'center', padding: 40 }}>Загрузка...</div></Layout>;

  return (
    <Layout>
      <div>
        <h1 style={styles.title}>📅 Записи</h1>
        
        {/* Фильтры */}
        <div style={styles.filters}>
          {['all', 'pending', 'confirmed', 'in_progress', 'waiting_queue', 'completed'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              ...styles.filterBtn,
              backgroundColor: filter === f ? '#00897b' : '#fff',
              color: filter === f ? '#fff' : '#333',
            }}>
              {f === 'all' ? 'Все' : statusLabels[f]}
            </button>
          ))}
        </div>

        {/* Таблица */}
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Клиент</th>
                <th style={styles.th}>Питомец</th>
                <th style={styles.th}>Мастер</th>
                <th style={styles.th}>Дата</th>
                <th style={styles.th}>Статус</th>
                <th style={styles.th}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} style={styles.empty}>Записей нет</td></tr>
              ) : (
                filtered.map(app => (
                  <tr key={app.id} style={styles.tr}>
                    <td style={styles.td}>#{app.id}</td>
                    <td style={styles.td}>{app.client_name || app.client_email || '—'}</td>
                    <td style={styles.td}>{app.pet_name || '—'}</td>
                    <td style={styles.td}>{app.master_name || 'Не назначен'}</td>
                    <td style={styles.td}>{app.appointment_date ? new Date(app.appointment_date).toLocaleString('ru-RU') : '—'}</td>
                    <td style={styles.td}>
                      <span style={{ ...styles.badge, backgroundColor: statusColors[app.status] || '#eee' }}>
                        {statusLabels[app.status] || app.status}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <button onClick={() => navigate(`/appointments/${app.id}`)} style={styles.actionBtn}>📋</button>
                      {app.status === 'pending' && (
                        <>
                          <button onClick={() => handleConfirm(app.id)} style={{ ...styles.actionBtn, color: 'green' }}>✅</button>
                          <button onClick={() => handleCancel(app.id)} style={{ ...styles.actionBtn, color: 'red' }}>❌</button>
                        </>
                      )}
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
  title: { fontSize: 28, fontWeight: 'bold', color: '#263238', marginBottom: 20 },
  filters: { display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
  filterBtn: { padding: '8px 16px', border: '1px solid #ddd', borderRadius: 20, cursor: 'pointer', fontSize: 13 },
  tableWrap: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '12px 16px', backgroundColor: '#f5f5f5', fontSize: 13, fontWeight: 'bold' },
  tr: { borderBottom: '1px solid #f0f0f0' },
  td: { padding: '12px 16px', fontSize: 13 },
  empty: { padding: 40, textAlign: 'center', color: '#999' },
  badge: { display: 'inline-block', padding: '4px 12px', borderRadius: 12, fontSize: 12, fontWeight: 600 },
  actionBtn: { padding: '4px 8px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 16 },
};

export default AppointmentsPage;