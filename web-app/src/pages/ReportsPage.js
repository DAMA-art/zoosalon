import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';

const methodLabels = {
  cash: '💵 Наличные',
  card: '💳 Карта',
  online: '📱 Онлайн',
};

const methodColors = {
  cash: '#4caf50',
  card: '#2196f3',
  online: '#ff9800',
};

// Перевод ключей на русский
const translateKeys = (rows, translations) => {
  return rows.map(row => {
    const newRow = {};
    Object.keys(row).forEach(key => {
      newRow[translations[key] || key] = row[key];
    });
    return newRow;
  });
};

const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [mastersLoad, setMastersLoad] = useState([]);
  const [popular, setPopular] = useState([]);
  const [todayCash, setTodayCash] = useState(null);
  const [cashHistory, setCashHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadTab(activeTab); }, [activeTab]);

  const loadTab = async (tab) => {
    setLoading(true);
    try {
      let { data } = { data: [] };
      switch (tab) {
        case 'dashboard': ({ data } = await api.get('/reports/dashboard')); setDashboard(data); break;
        case 'revenue': ({ data } = await api.get('/reports/revenue')); setRevenue(data); break;
        case 'masters': ({ data } = await api.get('/reports/masters-load')); setMastersLoad(data); break;
        case 'popular': ({ data } = await api.get('/reports/popular-services')); setPopular(data); break;
        case 'cash':
          const [cashRes, historyRes] = await Promise.all([
            api.get('/reports/today-cash'),
            api.get('/reports/cash-history'),
          ]);
          setTodayCash(cashRes.data);
          setCashHistory(historyRes.data);
          break;
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const exportToCSV = (rows, filename) => {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [headers.join(','), ...rows.map(r => headers.map(h => JSON.stringify(r[h] || '')).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${filename}.csv`; a.click();
  };

  const tabs = [
    { key: 'dashboard', label: '📊 Сводка' },
    { key: 'revenue', label: '💰 Выручка' },
    { key: 'masters', label: '👨‍🔧 Мастера' },
    { key: 'popular', label: '⭐ Услуги' },
    { key: 'cash', label: '💵 Касса' },
  ];

  const dashboardLabels = {
    today_appointments: 'Записей сегодня',
    active_appointments: 'Активных записей',
    total_pets: 'Всего питомцев',
    total_clients: 'Всего клиентов',
    today_revenue: 'Выручка сегодня',
    month_revenue: 'Выручка за месяц',
  };

  const revenueTranslations = {
    period: 'Период',
    service_name: 'Услуга',
    payment_method: 'Способ оплаты',
    completed_count: 'Выполнено',
    revenue: 'Выручка',
    category: 'Категория',
  };

  const mastersTranslations = {
    master_name: 'Мастер',
    specialization: 'Специализация',
    total_appointments: 'Всего записей',
    completed: 'Выполнено',
    in_progress: 'В работе',
    revenue: 'Выручка',
    avg_rating: 'Рейтинг',
  };

  const popularTranslations = {
    service_name: 'Услуга',
    category: 'Категория',
    for_species: 'Для вида',
    times_ordered: 'Заказано раз',
    times_completed: 'Выполнено',
    total_earned: 'Заработано',
  };

  const cashHistoryTranslations = {
    date: 'Дата',
    payment_method: 'Способ оплаты',
    count: 'Кол-во',
    total: 'Сумма',
  };

  const renderTable = (rows, filename, translations = {}) => {
    const translatedRows = translateKeys(rows, translations);
    return (
      <>
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                {translatedRows.length > 0 && Object.keys(translatedRows[0]).map(k => <th key={k} style={styles.th}>{k}</th>)}
              </tr>
            </thead>
            <tbody>
              {translatedRows.map((row, i) => (
                <tr key={i}>
                  {Object.values(row).map((v, j) => (
                    <td key={j} style={styles.td}>
                      {typeof v === 'number' ? v.toLocaleString('ru-RU') : String(v || '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button onClick={() => exportToCSV(translatedRows, filename)} style={styles.exportBtn}>📥 Скачать CSV</button>
      </>
    );
  };

  const renderCash = () => {
    if (!todayCash) return null;
    return (
      <div>
        <div style={styles.cashHeader}>
          <h2 style={{ margin: 0 }}>💰 Касса за {todayCash.date}</h2>
          <div style={styles.grandTotal}>
            Итого: <strong>{todayCash.grand_total.toLocaleString('ru-RU')} ₽</strong>
          </div>
        </div>

        {todayCash.payments.length === 0 ? (
          <div style={styles.emptyCash}>
            <div style={{ fontSize: 50 }}>💵</div>
            <p>Сегодня оплат ещё не было</p>
          </div>
        ) : (
          <div style={styles.paymentCards}>
            {todayCash.payments.map((p, i) => (
              <div key={i} style={{ ...styles.paymentCard, borderLeft: `4px solid ${methodColors[p.payment_method] || '#ccc'}` }}>
                <div style={styles.paymentMethod}>{methodLabels[p.payment_method] || p.payment_method}</div>
                <div style={styles.paymentTotal}>{p.total.toLocaleString('ru-RU')} ₽</div>
                <div style={styles.paymentCount}>{p.count} {p.count === 1 ? 'платёж' : p.count < 5 ? 'платежа' : 'платежей'}</div>
              </div>
            ))}
          </div>
        )}

        <h3 style={{ marginTop: 30, marginBottom: 12 }}>📅 История кассы</h3>
        {cashHistory.length === 0 ? (
          <p style={{ color: '#999' }}>Нет данных</p>
        ) : renderTable(cashHistory, 'cash_history', cashHistoryTranslations)}
      </div>
    );
  };

  const getData = () => {
    switch (activeTab) {
      case 'dashboard': return dashboard ? (
        <div style={styles.dashboardGrid}>
          {Object.entries(dashboard).map(([k, v]) => (
            <div key={k} style={styles.dashCard}>
              <div style={styles.dashValue}>{typeof v === 'number' ? v.toLocaleString('ru-RU') : v}</div>
              <div style={styles.dashLabel}>{dashboardLabels[k] || k}</div>
            </div>
          ))}
        </div>
      ) : null;
      case 'revenue': return renderTable(revenue, 'revenue_report', revenueTranslations);
      case 'masters': return renderTable(mastersLoad, 'masters_report', mastersTranslations);
      case 'popular': return renderTable(popular, 'popular_services', popularTranslations);
      case 'cash': return renderCash();
      default: return null;
    }
  };

  return (
    <Layout>
      <div>
        <h1 style={styles.title}>📈 Отчёты</h1>
        <div style={styles.tabs}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)} style={{...styles.tab, backgroundColor: activeTab === t.key ? '#00897b' : '#fff', color: activeTab === t.key ? '#fff' : '#333'}}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={styles.content}>
          {loading ? <div style={{ textAlign: 'center', padding: 40 }}>Загрузка...</div> : getData()}
        </div>
      </div>
    </Layout>
  );
};

const styles = {
  title: { fontSize: 28, fontWeight: 'bold', color: '#263238', marginBottom: 20 },
  tabs: { display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
  tab: { padding: '10px 20px', border: '1px solid #ddd', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: '500' },
  content: { backgroundColor: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', minHeight: 300 },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '10px 14px', backgroundColor: '#f5f5f5', fontSize: 12, fontWeight: 'bold' },
  td: { padding: '8px 14px', fontSize: 12, borderBottom: '1px solid #f0f0f0' },
  exportBtn: { marginTop: 16, padding: '8px 20px', backgroundColor: '#00897b', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' },
  dashboardGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 },
  dashCard: { padding: 24, backgroundColor: '#f5f5f5', borderRadius: 12, textAlign: 'center' },
  dashValue: { fontSize: 28, fontWeight: 'bold', color: '#00897b' },
  dashLabel: { fontSize: 13, color: '#666', marginTop: 4 },
  cashHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
  grandTotal: { fontSize: 24, color: '#00897b' },
  emptyCash: { textAlign: 'center', padding: 40, color: '#999' },
  paymentCards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 },
  paymentCard: { padding: 20, backgroundColor: '#fafafa', borderRadius: 12 },
  paymentMethod: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  paymentTotal: { fontSize: 24, fontWeight: 'bold', color: '#00897b' },
  paymentCount: { fontSize: 13, color: '#999', marginTop: 4 },
};

export default ReportsPage;