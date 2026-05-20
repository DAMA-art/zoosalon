import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';

const dayLabels = {
  mon: 'Пн',
  tue: 'Вт',
  wed: 'Ср',
  thu: 'Чт',
  fri: 'Пт',
  sat: 'Сб',
  sun: 'Вс',
};

const MastersPage = () => {
  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMaster, setEditingMaster] = useState(null);
  const [form, setForm] = useState({
    full_name: '', specialization: '', experience_years: '', description: '',
    mon: '09:00-18:00', tue: '09:00-18:00', wed: '09:00-18:00', thu: '09:00-18:00',
    fri: '09:00-18:00', sat: '10:00-15:00', sun: 'выходной',
  });

  useEffect(() => { loadMasters(); }, []);

  const loadMasters = async () => {
    try {
      const { data } = await api.get('/masters?all=true');
      setMasters(data);
    } catch (err) {
      console.error('Ошибка загрузки:', err);
    } finally {
      setLoading(false);
    }
  };

  const openEdit = (master = null) => {
    if (master) {
      setEditingMaster(master);
      const schedule = typeof master.work_schedule === 'string'
        ? JSON.parse(master.work_schedule || '{}')
        : (master.work_schedule || {});
      setForm({
        full_name: master.full_name || '',
        specialization: master.specialization || '',
        experience_years: master.experience_years || '',
        description: master.description || '',
        mon: schedule.mon || '09:00-18:00',
        tue: schedule.tue || '09:00-18:00',
        wed: schedule.wed || '09:00-18:00',
        thu: schedule.thu || '09:00-18:00',
        fri: schedule.fri || '09:00-18:00',
        sat: schedule.sat || '10:00-15:00',
        sun: schedule.sun || 'выходной',
      });
    } else {
      setEditingMaster(null);
      setForm({
        full_name: '', specialization: '', experience_years: '', description: '',
        mon: '09:00-18:00', tue: '09:00-18:00', wed: '09:00-18:00', thu: '09:00-18:00',
        fri: '09:00-18:00', sat: '10:00-15:00', sun: 'выходной',
      });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.full_name.trim()) {
      alert('Введите имя мастера');
      return;
    }

    const masterData = {
      full_name: form.full_name,
      specialization: form.specialization,
      experience_years: Number(form.experience_years) || 0,
      description: form.description,
      work_schedule: {
        mon: form.mon,
        tue: form.tue,
        wed: form.wed,
        thu: form.thu,
        fri: form.fri,
        sat: form.sat,
        sun: form.sun,
      },
      is_active: true,
    };

    try {
      if (editingMaster) {
        await api.put(`/masters/${editingMaster.id}`, masterData);
      } else {
        await api.post('/masters', masterData);
      }
      setShowModal(false);
      loadMasters();
    } catch (err) {
      console.error('Ошибка:', err);
      alert('Ошибка: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <Layout><div style={{ textAlign: 'center', padding: 40 }}>Загрузка...</div></Layout>;

  return (
    <Layout>
      <div>
        <div style={styles.header}>
          <h1 style={styles.title}>👨‍🔧 Мастера</h1>
          <button onClick={() => openEdit()} style={styles.addBtn}>➕ Добавить мастера</button>
        </div>

        <div style={styles.grid}>
          {masters.map(master => {
            const schedule = typeof master.work_schedule === 'string'
              ? JSON.parse(master.work_schedule || '{}')
              : (master.work_schedule || {});
            return (
              <div key={master.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <div style={styles.cardAvatar}>👨‍🔧</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: 16 }}>{master.full_name}</div>
                    <div style={{ color: '#666', fontSize: 13 }}>{master.specialization || '—'}</div>
                    <div style={{ color: '#999', fontSize: 12 }}>Стаж: {master.experience_years || 0} лет</div>
                  </div>
                  <button onClick={() => openEdit(master)} style={styles.editBtn}>✏️</button>
                </div>
                <div style={styles.scheduleBox}>
                  <div style={{ fontWeight: 'bold', marginBottom: 6 }}>📅 Расписание:</div>
                  {Object.entries(dayLabels).map(([key, label]) => (
                    <div key={key} style={{ fontSize: 13, padding: '2px 0' }}>
                      <strong>{label}:</strong>{' '}
                      <span style={{ color: (schedule[key] || 'выходной') === 'выходной' ? '#e53935' : '#2e7d32' }}>
                        {schedule[key] || 'выходной'}
                      </span>
                    </div>
                  ))}
                </div>
                {master.description && (
                  <div style={{ fontSize: 12, color: '#666', marginTop: 8 }}>📝 {master.description}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Модальное окно */}
        {showModal && (
          <div style={styles.modal}>
            <div style={styles.modalContent}>
              <h2 style={{ marginBottom: 20 }}>{editingMaster ? '✏️ Редактировать мастера' : '➕ Новый мастер'}</h2>
              
              <div style={styles.formGroup}>
                <label>Имя *</label>
                <input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} style={styles.input} placeholder="Иванова Анна" />
              </div>
              <div style={styles.formGroup}>
                <label>Специализация</label>
                <input value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} style={styles.input} placeholder="Груминг собак и кошек" />
              </div>
              <div style={styles.formRow}>
                <div style={{ ...styles.formGroup, flex: 1 }}>
                  <label>Стаж (лет)</label>
                  <input type="number" value={form.experience_years} onChange={e => setForm({ ...form, experience_years: e.target.value })} style={styles.input} min="0" />
                </div>
              </div>
              <div style={styles.formGroup}>
                <label>Описание</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={styles.input} rows={3} placeholder="Опишите опыт и навыки мастера..." />
              </div>

              <div style={styles.formGroup}>
                <label>📅 Расписание работы</label>
                <div style={styles.scheduleGrid}>
                  {Object.entries(dayLabels).map(([key, label]) => (
                    <div key={key} style={styles.scheduleRow}>
                      <span style={styles.scheduleDay}>{label}</span>
                      <input
                        value={form[key]}
                        onChange={e => setForm({ ...form, [key]: e.target.value })}
                        style={styles.scheduleInput}
                        placeholder="09:00-18:00 или выходной"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div style={styles.modalBtns}>
                <button onClick={() => setShowModal(false)} style={styles.cancelBtn}>Отмена</button>
                <button onClick={handleSave} style={styles.saveBtn}>💾 Сохранить</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

const styles = {
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#263238' },
  addBtn: { padding: '12px 24px', backgroundColor: '#00897b', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', transition: 'box-shadow 0.2s' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 },
  cardAvatar: { fontSize: 40 },
  editBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 4 },
  scheduleBox: { backgroundColor: '#f5f5f5', borderRadius: 8, padding: 12 },
  modal: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalContent: { backgroundColor: '#fff', borderRadius: 12, padding: 32, width: 520, maxHeight: '90vh', overflowY: 'auto' },
  formGroup: { marginBottom: 16 },
  formRow: { display: 'flex', gap: 12 },
  input: { width: '100%', padding: '10px 14px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14, boxSizing: 'border-box', outline: 'none' },
  scheduleGrid: { backgroundColor: '#fafafa', borderRadius: 8, padding: 12 },
  scheduleRow: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 },
  scheduleDay: { width: 32, fontWeight: 'bold', fontSize: 14, color: '#555' },
  scheduleInput: { flex: 1, padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, outline: 'none' },
  modalBtns: { display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 },
  cancelBtn: { padding: '10px 24px', backgroundColor: '#eee', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 },
  saveBtn: { padding: '10px 24px', backgroundColor: '#00897b', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
};

export default MastersPage;