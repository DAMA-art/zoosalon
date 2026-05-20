import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { appointmentsAPI, reportsAPI } from '../services/api';

const statusFlow = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['waiting_queue', 'in_progress', 'cancelled'],
  waiting_queue: ['confirmed', 'in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
};

const AppointmentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newTime, setNewTime] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  useEffect(() => { loadAppointment(); }, [id]);

  const loadAppointment = async () => {
    try {
      const { data } = await appointmentsAPI.getById(id);
      setAppointment(data);
      setNewTime(data.appointment_date ? data.appointment_date.substring(0, 16) : '');
      
      // Считаем сумму из услуг (а не из total_amount)
      const servicesTotal = (data.services_details || []).reduce((sum, s) => sum + Number(s.price || 0), 0);
      setPaymentAmount(servicesTotal);
    } catch (err) {
      console.error('Ошибка:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await appointmentsAPI.updateStatus(id, newStatus);
      loadAppointment();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleUpdateTime = async () => {
    if (!newTime) return;
    try {
      await appointmentsAPI.updateTime(id, newTime);
      loadAppointment();
      alert('✅ Время обновлено');
    } catch (err) {
      alert('Ошибка');
    }
  };

  const handleToggleService = async (detailId, isCompleted) => {
    try {
      await appointmentsAPI.updateDetail(detailId, { is_completed: !isCompleted });
      loadAppointment();
    } catch (err) {
      alert('Ошибка');
    }
  };

  const handlePayment = async () => {
    if (!paymentAmount || paymentAmount <= 0) {
      alert('Введите сумму');
      return;
    }
    try {
      await reportsAPI.addPayment({
        appointment_id: Number(id),
        amount: Number(paymentAmount),
        payment_method: paymentMethod,
      });
      alert('💰 Оплата принята!');
      handleStatusChange('completed');
    } catch (err) {
      alert('Ошибка оплаты');
    }
  };

  if (loading) return <Layout><div style={{ textAlign: 'center', padding: 40 }}>Загрузка...</div></Layout>;
  if (!appointment) return <Layout><div>Запись не найдена</div></Layout>;

  const services = appointment.services_details || [];
  const payments = appointment.payments || [];
  const isPaid = payments.length > 0;
  const allServicesDone = services.length > 0 && services.every(s => s.is_completed);

  return (
    <Layout>
      <div style={{ maxWidth: 900 }}>
        <button onClick={() => navigate('/appointments')} style={styles.backBtn}>← Назад к списку</button>
        <h1 style={styles.title}>📋 Запись #{appointment.id}</h1>

        <div style={styles.grid}>
          {/* Информация */}
          <div style={styles.card}>
            <h3>Информация</h3>
            <p><strong>Клиент:</strong> {appointment.client_name || appointment.client_email}</p>
            <p><strong>Телефон:</strong> {appointment.client_phone || '—'}</p>
            <p><strong>Питомец:</strong> {appointment.pet_name} ({appointment.pet_breed || '—'})</p>
            <p><strong>Мастер:</strong> {appointment.master_name || 'Не назначен'}</p>
            <p><strong>Дата:</strong> {appointment.appointment_date ? new Date(appointment.appointment_date).toLocaleString('ru-RU') : '—'}</p>
            <p><strong>Статус:</strong> <span style={styles.statusBadge}>{appointment.status}</span></p>
            {appointment.notes && <p><strong>Заметка:</strong> {appointment.notes}</p>}

            {/* Изменение времени */}
            <div style={styles.timeEdit}>
              <input type="datetime-local" value={newTime} onChange={(e) => setNewTime(e.target.value)} style={styles.timeInput} />
              <button onClick={handleUpdateTime} style={styles.smallBtn}>⏰ Изменить время</button>
            </div>
          </div>

          {/* Статусы */}
          <div style={styles.card}>
            <h3>Управление статусом</h3>
            <div style={styles.statusFlow}>
              {['pending', 'confirmed', 'in_progress', 'completed'].map((s, i) => (
                <React.Fragment key={s}>
                  <div style={{
                    ...styles.statusStep,
                    backgroundColor: appointment.status === s ? '#00897b' : '#e0e0e0',
                    color: appointment.status === s ? '#fff' : '#666',
                  }}>
                    {s === 'pending' ? '⏳ Ожидает' : s === 'confirmed' ? '✅ Подтверждена' : s === 'in_progress' ? '🔧 В работе' : '✔️ Выполнена'}
                  </div>
                  {i < 3 && <div style={styles.arrow}>→</div>}
                </React.Fragment>
              ))}
            </div>
            <div style={styles.actions}>
              {statusFlow[appointment.status]?.map(s => (
                <button key={s} onClick={() => handleStatusChange(s)} style={styles.statusBtn}>
                  {s === 'confirmed' ? '✅ Подтвердить' :
                   s === 'in_progress' ? '🔧 В работу' :
                   s === 'waiting_queue' ? '🔄 В очередь' :
                   s === 'cancelled' ? '❌ Отменить' : s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Услуги */}
        <div style={styles.card}>
          <h3>✂️ Услуги</h3>
          {services.length === 0 ? (
            <p style={{ color: '#999' }}>Услуги не выбраны</p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Услуга</th>
                  <th style={styles.th}>Цена</th>
                  <th style={styles.th}>Статус</th>
                  <th style={styles.th}>Действие</th>
                </tr>
              </thead>
              <tbody>
                {services.map(s => (
                  <tr key={s.id} style={{ backgroundColor: s.is_completed ? '#e8f5e9' : 'transparent' }}>
                    <td style={styles.td}>{s.service_name}</td>
                    <td style={styles.td}>{s.price} ₽</td>
                    <td style={styles.td}>{s.is_completed ? '✅ Выполнена' : '⏳ Ожидает'}</td>
                    <td style={styles.td}>
                      <button onClick={() => handleToggleService(s.id, s.is_completed)} style={styles.smallBtn}>
                        {s.is_completed ? '↩ Отменить' : '✅ Отметить'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Оплата */}
        <div style={styles.card}>
          <h3>💰 Оплата</h3>
          {isPaid ? (
            <div>
              {payments.map((p, i) => (
                <p key={i} style={{ color: 'green' }}>✅ Оплачено: {p.amount} ₽ ({p.method}) • Чек: {p.receipt_number || '—'}</p>
              ))}
            </div>
          ) : (
            <div style={styles.paymentForm}>
              <p><strong>Сумма к оплате:</strong> {appointment.total_amount || 'Не рассчитана'} ₽</p>
              <div style={styles.paymentRow}>
                <input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} placeholder="Сумма" style={styles.paymentInput} />
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={styles.paymentInput}>
                  <option value="cash">Наличные</option>
                  <option value="card">Карта</option>
                  <option value="online">Онлайн</option>
                </select>
                <button onClick={handlePayment} style={styles.payBtn} disabled={!allServicesDone}>
                  💳 Оплатить
                </button>
              </div>
              {!allServicesDone && <p style={{ color: 'orange', fontSize: 12 }}>Отметьте все услуги перед оплатой</p>}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

const styles = {
  backBtn: { background: 'none', border: 'none', color: '#00897b', cursor: 'pointer', fontSize: 14, marginBottom: 10 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#263238', marginBottom: 20 },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: 16 },
  statusBadge: { padding: '4px 12px', borderRadius: 12, backgroundColor: '#e0f2f1', color: '#00695c', fontWeight: 'bold' },
  timeEdit: { marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' },
  timeInput: { padding: '6px 10px', border: '1px solid #ddd', borderRadius: 6 },
  smallBtn: { padding: '6px 12px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#f5f5f5' },
  statusFlow: { display: 'flex', alignItems: 'center', gap: 4, marginBottom: 12, flexWrap: 'wrap' },
  statusStep: { padding: '6px 12px', borderRadius: 20, fontSize: 12, fontWeight: 'bold' },
  arrow: { fontSize: 18, color: '#ccc' },
  actions: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  statusBtn: { padding: '8px 16px', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, backgroundColor: '#e0f2f1', color: '#00695c', fontWeight: 'bold' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '10px 12px', backgroundColor: '#f5f5f5', fontSize: 13 },
  td: { padding: '10px 12px', fontSize: 13, borderBottom: '1px solid #f0f0f0' },
  paymentForm: { marginTop: 8 },
  paymentRow: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 },
  paymentInput: { padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6 },
  payBtn: { padding: '10px 24px', backgroundColor: '#00897b', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
};

export default AppointmentDetailPage;