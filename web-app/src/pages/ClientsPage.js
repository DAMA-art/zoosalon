import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';

const ClientsPage = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientPets, setClientPets] = useState([]);

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const response = await api.get('/clients');
      setClients(response.data);
    } catch (err) {
      console.error('Ошибка загрузки клиентов:', err);
      // Если эндпоинта ещё нет, показываем заглушку
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  const loadClientPets = async (clientId) => {
    try {
      const response = await api.get(`/pets?owner_id=${clientId}`);
      setClientPets(response.data);
    } catch (err) {
      console.error('Ошибка загрузки питомцев:', err);
      setClientPets([]);
    }
  };

  const handleSelectClient = (client) => {
    setSelectedClient(client);
    loadClientPets(client.id);
  };

  if (loading) {
    return (
      <Layout>
        <div style={{ textAlign: 'center', padding: 40, color: '#78909c' }}>
          Загрузка клиентов...
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Клиенты</h1>
            <p style={styles.subtitle}>База клиентов и их питомцев</p>
          </div>
        </div>

        <div style={styles.content}>
          {/* Список клиентов */}
          <div style={styles.clientList}>
            <h3 style={styles.sectionTitle}>
              Список клиентов ({clients.length})
            </h3>
            {clients.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>👥</div>
                <p>Клиенты пока не добавлены</p>
                <p style={{ fontSize: 13, color: '#90a4ae' }}>
                  Клиенты регистрируются через мобильное приложение
                </p>
              </div>
            ) : (
              clients.map((client) => (
                <div
                  key={client.id}
                  onClick={() => handleSelectClient(client)}
                  style={{
                    ...styles.clientCard,
                    ...(selectedClient?.id === client.id
                      ? styles.clientCardActive
                      : {}),
                  }}
                >
                  <div style={styles.clientAvatar}>👤</div>
                  <div style={styles.clientInfo}>
                    <div style={styles.clientName}>
                      {client.full_name || client.email}
                    </div>
                    <div style={styles.clientEmail}>{client.email}</div>
                    <div style={styles.clientPhone}>{client.phone_number}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Детали клиента и питомцы */}
          <div style={styles.clientDetail}>
            {selectedClient ? (
              <>
                <h3 style={styles.sectionTitle}>Информация о клиенте</h3>
                <div style={styles.detailCard}>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Email:</span>
                    <span>{selectedClient.email}</span>
                  </div>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Телефон:</span>
                    <span>{selectedClient.phone_number || 'Не указан'}</span>
                  </div>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Зарегистрирован:</span>
                    <span>
                      {selectedClient.created_at
                        ? new Date(selectedClient.created_at).toLocaleDateString('ru-RU')
                        : '—'}
                    </span>
                  </div>
                </div>

                <h3 style={{ ...styles.sectionTitle, marginTop: 24 }}>
                  Питомцы ({clientPets.length})
                </h3>
                {clientPets.length === 0 ? (
                  <div style={styles.emptyState}>
                    <div style={{ fontSize: 40, marginBottom: 10 }}>🐾</div>
                    <p>У клиента пока нет питомцев</p>
                  </div>
                ) : (
                  <div style={styles.petsGrid}>
                    {clientPets.map((pet) => (
                      <div key={pet.id} style={styles.petCard}>
                        <div style={styles.petIcon}>
                          {pet.gender === 'male' ? '🐕' : pet.gender === 'female' ? '🐩' : '🐾'}
                        </div>
                        <div style={styles.petName}>{pet.name}</div>
                        <div style={styles.petBreed}>{pet.breed || 'Порода не указана'}</div>
                        <div style={styles.petAge}>Возраст: {pet.age || '—'}</div>
                        {pet.health_info && (
                          <div style={styles.petHealth}>
                            <strong>Здоровье:</strong> {pet.health_info.substring(0, 50)}
                            {pet.health_info.length > 50 ? '...' : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div style={styles.selectPrompt}>
                <div style={{ fontSize: 60, marginBottom: 16 }}>👈</div>
                <p style={{ fontSize: 18, color: '#78909c' }}>
                  Выберите клиента из списка
                </p>
                <p style={{ fontSize: 14, color: '#b0bec5' }}>
                  Чтобы увидеть информацию и питомцев
                </p>
              </div>
            )}
          </div>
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
  content: {
    display: 'grid',
    gridTemplateColumns: '350px 1fr',
    gap: 24,
  },
  clientList: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    maxHeight: 'calc(100vh - 200px)',
    overflowY: 'auto',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#263238',
    marginBottom: 16,
  },
  clientCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px',
    borderRadius: 8,
    cursor: 'pointer',
    marginBottom: 8,
    transition: 'background-color 0.2s',
  },
  clientCardActive: {
    backgroundColor: '#e0f2f1',
  },
  clientAvatar: {
    fontSize: 36,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontWeight: '600',
    fontSize: 15,
    color: '#263238',
  },
  clientEmail: {
    fontSize: 13,
    color: '#546e7a',
  },
  clientPhone: {
    fontSize: 13,
    color: '#78909c',
  },
  clientDetail: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  detailCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 16,
  },
  detailRow: {
    display: 'flex',
    marginBottom: 10,
    fontSize: 14,
  },
  detailLabel: {
    fontWeight: '600',
    color: '#37474f',
    width: 160,
  },
  petsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: 12,
  },
  petCard: {
    backgroundColor: '#fafafa',
    borderRadius: 10,
    padding: 16,
    border: '1px solid #e0e0e0',
  },
  petIcon: {
    fontSize: 36,
    textAlign: 'center',
    marginBottom: 8,
  },
  petName: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#263238',
  },
  petBreed: {
    fontSize: 13,
    color: '#546e7a',
    textAlign: 'center',
    marginTop: 4,
  },
  petAge: {
    fontSize: 13,
    color: '#78909c',
    textAlign: 'center',
    marginTop: 2,
  },
  petHealth: {
    fontSize: 11,
    color: '#ef5350',
    marginTop: 8,
    padding: '6px 8px',
    backgroundColor: '#fff',
    borderRadius: 6,
  },
  emptyState: {
    textAlign: 'center',
    padding: 30,
    color: '#78909c',
  },
  selectPrompt: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: 300,
  },
};

export default ClientsPage;