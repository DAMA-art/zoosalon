import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import servicesService from '../services/services.service';

const ServicesPage = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    duration_minutes: '',
    description: '',
    category: 'basic',
  });

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      const data = await servicesService.getAll();
      setServices(data);
    } catch (err) {
      console.error('Ошибка загрузки услуг:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingService(null);
    setFormData({
      name: '',
      price: '',
      duration_minutes: '',
      description: '',
      category: 'basic',
    });
    setShowModal(true);
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      price: service.price,
      duration_minutes: service.duration_minutes,
      description: service.description || '',
      category: service.category || 'basic',
      is_active: true,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      is_active: true,
    };
    try {
      if (editingService) {
        await servicesService.update(editingService.id, formData);
      } else {
        await servicesService.create(formData);
      }
      setShowModal(false);
      loadServices();
    } catch (err) {
      alert('Ошибка сохранения: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить эту услугу?')) return;
    try {
      await servicesService.delete(id);
      loadServices();
    } catch (err) {
      alert('Ошибка удаления');
    }
  };

  const formatPrice = (price) => {
    return Number(price).toLocaleString('ru-RU') + ' ₽';
  };

  if (loading) return <Layout><div style={{ textAlign: 'center', padding: 40 }}>Загрузка...</div></Layout>;

  return (
    <Layout>
      <div>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Услуги</h1>
            <p style={styles.subtitle}>Управление каталогом услуг</p>
          </div>
          <button onClick={openCreateModal} style={styles.addBtn}>
            ➕ Добавить услугу
          </button>
        </div>

        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Название</th>
                <th style={styles.th}>Категория</th>
                <th style={styles.th}>Цена</th>
                <th style={styles.th}>Длительность</th>
                <th style={styles.th}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {services.length === 0 ? (
                <tr>
                  <td colSpan={5} style={styles.empty}>Нет услуг. Добавьте первую!</td>
                </tr>
              ) : (
                services.map((service) => (
                  <tr key={service.id} style={styles.tr}>
                    <td style={styles.td}>
                      <strong>{service.name}</strong>
                      <div style={{ fontSize: 13, color: '#78909c', marginTop: 4 }}>
                        {service.description?.substring(0, 60)}
                        {service.description?.length > 60 ? '...' : ''}
                      </div>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.badge}>{service.category}</span>
                    </td>
                    <td style={styles.td}>{formatPrice(service.price)}</td>
                    <td style={styles.td}>{service.duration_minutes} мин</td>
                    <td style={styles.td}>
                      <button
                        onClick={() => openEditModal(service)}
                        style={styles.editBtn}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDelete(service.id)}
                        style={styles.deleteBtn}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {showModal && (
          <div style={styles.modal}>
            <div style={styles.modalContent}>
              <h2 style={styles.modalTitle}>
                {editingService ? 'Редактировать услугу' : 'Новая услуга'}
              </h2>
              <form onSubmit={handleSubmit}>
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Название *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    style={styles.formInput}
                  />
                </div>
                <div style={styles.formRow}>
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Цена (₽) *</label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                      min="0"
                      step="0.01"
                      style={styles.formInput}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Длительность (мин) *</label>
                    <input
                      type="number"
                      value={formData.duration_minutes}
                      onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                      required
                      min="1"
                      style={styles.formInput}
                    />
                  </div>
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Категория</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={styles.formInput}
                  >
                    <option value="basic">Базовая</option>
                    <option value="hygiene">Гигиена</option>
                    <option value="grooming">Груминг</option>
                    <option value="washing">Мытьё</option>
                    <option value="dental">Уход за зубами</option>
                  </select>
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Описание</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    style={styles.formInput}
                  />
                </div>
                <div style={styles.modalButtons}>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    style={styles.cancelBtn}
                  >
                    Отмена
                  </button>
                  <button type="submit" style={styles.saveBtn}>
                    Сохранить
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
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
  addBtn: {
    padding: '12px 24px',
    backgroundColor: '#00897b',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 'bold',
    cursor: 'pointer',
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
    padding: '16px',
    backgroundColor: '#eceff1',
    color: '#37474f',
    fontSize: 14,
    fontWeight: 'bold',
  },
  tr: {
    borderBottom: '1px solid #eceff1',
  },
  td: {
    padding: '16px',
    fontSize: 14,
  },
  empty: {
    padding: '40px 16px',
    textAlign: 'center',
    color: '#78909c',
  },
  badge: {
    display: 'inline-block',
    padding: '4px 12px',
    backgroundColor: '#e0f2f1',
    color: '#00695c',
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '500',
  },
  editBtn: {
    padding: '6px 10px',
    border: 'none',
    backgroundColor: '#e3f2fd',
    borderRadius: 6,
    cursor: 'pointer',
    marginRight: 6,
    fontSize: 16,
  },
  deleteBtn: {
    padding: '6px 10px',
    border: 'none',
    backgroundColor: '#ffebee',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 16,
  },
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: '32px',
    width: '90%',
    maxWidth: 500,
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#263238',
  },
  formGroup: {
    marginBottom: 16,
    flex: 1,
  },
  formRow: {
    display: 'flex',
    gap: 16,
  },
  formLabel: {
    display: 'block',
    marginBottom: 6,
    fontSize: 14,
    fontWeight: '500',
    color: '#37474f',
  },
  formInput: {
    width: '100%',
    padding: '10px 14px',
    border: '2px solid #e0e0e0',
    borderRadius: 8,
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
  },
  modalButtons: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 24,
  },
  cancelBtn: {
    padding: '10px 20px',
    backgroundColor: '#eceff1',
    color: '#37474f',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
  },
  saveBtn: {
    padding: '10px 20px',
    backgroundColor: '#00897b',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 'bold',
  },
};

export default ServicesPage;