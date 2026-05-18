import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';

const ReportsPage = () => {
  const [activeReport, setActiveReport] = useState('revenue');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState('month');

  const reportTypes = [
    { key: 'revenue', label: 'Выручка', icon: '💰' },
    { key: 'masters', label: 'Загрузка мастеров', icon: '👨‍🔧' },
    { key: 'popular', label: 'Популярные услуги', icon: '⭐' },
    { key: 'clients', label: 'Постоянные клиенты', icon: '👥' },
    { key: 'cash', label: 'Касса', icon: '💵' },
  ];

  useEffect(() => {
    loadReport();
  }, [activeReport, period]);

  const loadReport = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      switch (activeReport) {
        case 'revenue':
          endpoint = '/reports/revenue';
          break;
        case 'masters':
          endpoint = '/reports/masters-load';
          break;
        case 'popular':
          endpoint = '/reports/popular-services';
          break;
        case 'clients':
          endpoint = '/reports/loyal-clients';
          break;
        case 'cash':
          endpoint = '/reports/cash';
          break;
        default:
          endpoint = '/reports/revenue';
      }
      const response = await api.get(endpoint);
      setReportData(response.data);
    } catch (err) {
      console.error('Ошибка загрузки отчёта:', err);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Отчёты</h1>
            <p style={styles.subtitle}>Аналитика и статистика</p>
          </div>
        </div>

        {/* Выбор типа отчёта */}
        <div style={styles.reportTabs}>
          {reportTypes.map((type) => (
            <button
              key={type.key}
              onClick={() => setActiveReport(type.key)}
              style={{
                ...styles.reportTab,
                ...(activeReport === type.key ? styles.reportTabActive : {}),
              }}
            >
              <span>{type.icon}</span> {type.label}
            </button>
          ))}
        </div>

        {/* Содержимое отчёта */}
        <div style={styles.reportContent}>
          {loading ? (
            <div style={styles.loading}>Загрузка отчёта...</div>
          ) : reportData && reportData.length > 0 ? (
            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {Object.keys(reportData[0]).map((key) => (
                      <th key={key} style={styles.th}>
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reportData.map((row, index) => (
                    <tr key={index} style={styles.tr}>
                      {Object.values(row).map((value, i) => (
                        <td key={i} style={styles.td}>
                          {typeof value === 'number'
                            ? value.toLocaleString('ru-RU')
                            : String(value || '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={styles.emptyState}>
              <div style={{ fontSize: 50, marginBottom: 16 }}>📊</div>
              <p style={{ fontSize: 18, color: '#78909c' }}>
                Нет данных для отображения
              </p>
              <p style={{ fontSize: 14, color: '#b0bec5' }}>
                Добавьте записи и оплаты, чтобы увидеть статистику
              </p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

const styles = {
  header: {
    marginBottom: 24,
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
  reportTabs: {
    display: 'flex',
    gap: 8,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  reportTab: {
    padding: '10px 20px',
    border: '2px solid #e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: '500',
    color: '#546e7a',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  reportTabActive: {
    backgroundColor: '#00897b',
    color: '#fff',
    borderColor: '#00897b',
  },
  reportContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    minHeight: 300,
  },
  loading: {
    textAlign: 'center',
    padding: 40,
    color: '#78909c',
    fontSize: 16,
  },
  tableContainer: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    textAlign: 'left',
    padding: '12px 16px',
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
    padding: '12px 16px',
    fontSize: 13,
    color: '#37474f',
  },
  emptyState: {
    textAlign: 'center',
    padding: 60,
  },
};

export default ReportsPage;