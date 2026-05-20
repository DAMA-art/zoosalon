import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';

const ClientsPage = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientPets, setClientPets] = useState([]);

  useEffect(() => { loadClients(); }, []);

  const loadClients = async () => {
    try {
      const { data } = await api.get('/clients');
      setClients(data);
    } catch (err) {
      console.error('Ошибка загрузки клиентов:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadClientPets = async (clientId) => {
    try {
      const { data } = await api.get(`/pets?owner_id=${clientId}`);
      setClientPets(data);
    } catch (err) {
      console.error('Ошибка загрузки питомцев:', err);
      setClientPets([]);
    }
  };

  const handleSelectClient = (client) => {
    setSelectedClient(client);
    loadClientPets(client.id);
  };

  if (loading) return <Layout><div style={{ textAlign: 'center', padding: 40 }}>Загрузка...</div></Layout>;

  return (
    <Layout>
      <div>
        <h1 style={styles.title}>👥 Клиенты</h1>

        <div style={styles.content}>
          {/* Список клиентов */}
          <div style={styles.listPanel}>
            <h3>Список клиентов ({clients.length})</h3>
            {clients.length === 0 ? (
              <p style={{ color: '#999' }}>Нет клиентов</p>
            ) : (
              clients.map(client => (
                <div
                  key={client.id}
                  onClick={() => handleSelectClient(client)}
                  style={{
                    ...styles.clientCard,
                    backgroundColor: selectedClient?.id === client.id ? '#e0f2f1' : '#fff',
                  }}
                >
                  <div style={styles.avatar}>👤</div>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{client.full_name || client.email}</div>
                    <div style={{ fontSize: 12, color: '#666' }}>{client.email}</div>
                    <div style={{ fontSize: 12, color: '#999' }}>{client.phone_number || '—'} | {client.pets_count || 0} питомцев | {client.appointments_count || 0} записей</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Питомцы клиента */}
          <div style={styles.detailPanel}>
            {selectedClient ? (
              <>
                <h3>🐾 Питомцы {selectedClient.full_name || selectedClient.email}</h3>
                {clientPets.length === 0 ? (
                  <p style={{ color: '#999' }}>У клиента пока нет питомцев</p>
                ) : (
                  <div style={styles.petsGrid}>
                    {clientPets.map(pet => (
                      <div key={pet.id} style={styles.petCard}>
                        <div style={styles.petIcon}>{pet.species === 'cat' ? '🐱' : '🐕'}</div>
                        <div style={{ fontWeight: 'bold', fontSize: 16 }}>{pet.name}</div>
                        <div style={{ fontSize: 12, color: '#666' }}>{pet.breed || '—'}</div>
                        <div style={{ fontSize: 12, color: '#999' }}>Возраст: {pet.age || '—'} лет | {pet.gender === 'male' ? '♂' : pet.gender === 'female' ? '♀' : ''}</div>
                        {pet.character_desc && <div style={{ fontSize: 11, marginTop: 4 }}>😊 {pet.character_desc.substring(0, 50)}</div>}
                        {pet.health_info && <div style={{ fontSize: 11, color: '#e53935' }}>🏥 {pet.health_info.substring(0, 50)}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: 60, color: '#999' }}>
                <div style={{ fontSize: 50 }}>👈</div>
                <p>Выберите клиента</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

const styles = {
  title: { fontSize: 28, fontWeight: 'bold', color: '#263238', marginBottom: 20 },
  content: { display: 'grid', gridTemplateColumns: '380px 1fr', gap: 20 },
  listPanel: { backgroundColor: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' },
  clientCard: { display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 8, cursor: 'pointer', marginBottom: 6, transition: 'all 0.2s' },
  avatar: { fontSize: 36 },
  detailPanel: { backgroundColor: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  petsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginTop: 12 },
  petCard: { padding: 16, backgroundColor: '#fafafa', borderRadius: 10, border: '1px solid #e0e0e0' },
  petIcon: { fontSize: 36, textAlign: 'center', marginBottom: 8 },
};

export default ClientsPage;