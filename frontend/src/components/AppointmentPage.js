import React, { useState, useEffect } from 'react';
import Calendar from './Calendar';
import AppointmentForm from './AppointmentForm';
import AppointmentsList from './AppointmentsList';
import { useCatalog } from '../context/CatalogContext';

export default function AppointmentPage() {
  const {
    specialists,
    services,
    loading: catalogLoading,
    error: catalogError,
    reload: reloadCatalog
  } = useCatalog();
  const [specialistId, setSpecialistId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (specialistId === null && specialists.length > 0) {
      setSpecialistId(specialists[0].id);
    }
  }, [specialists, specialistId]);

  const handleDateSelect = (date, time) => {
    setSelectedDate(date);
    setSelectedTime(time);
  };

  const handleAppointmentSuccess = () => {
    setSelectedDate(null);
    setSelectedTime(null);
    setRefreshKey(prev => prev + 1);
  };

  const handleSpecialistChange = (e) => {
    const value = e.target.value;
    setSpecialistId(value ? Number(value) : null);
    setSelectedDate(null);
    setSelectedTime(null);
    setRefreshKey(prev => prev + 1);
  };

  const clearSelection = () => {
    setSelectedDate(null);
    setSelectedTime(null);
  };

  const selectedSpecialist = specialists.find(s => s.id === specialistId);

  return (
    <div style={styles.page}>
      <header style={styles.header} role="banner">
        <h1 style={styles.title}>📅 Sistema de Gestión de Citas</h1>
        <p style={styles.subtitle}>Selecciona un especialista, fecha y horario para agendar</p>

        <div style={styles.specialistPicker}>
          <label htmlFor="specialist-select" style={styles.specialistLabel}>
            Especialista
          </label>
          <select
            id="specialist-select"
            value={specialistId ?? ''}
            onChange={handleSpecialistChange}
            disabled={catalogLoading || specialists.length === 0}
            style={styles.specialistSelect}
          >
            {specialists.length === 0 && (
              <option value="">
                {catalogLoading ? 'Cargando especialistas...' : 'Sin especialistas'}
              </option>
            )}
            {specialists.map(specialist => (
              <option key={specialist.id} value={specialist.id}>
                {specialist.name} — {specialist.specialty}
              </option>
            ))}
          </select>
        </div>

        {catalogError && (
          <div style={styles.catalogError} role="alert">
            ⚠️ {catalogError}
            <button onClick={reloadCatalog} style={styles.retryButton}>
              Reintentar
            </button>
          </div>
        )}
      </header>

      <main style={styles.main} role="main">
        <div style={styles.grid}>
          <section style={styles.leftColumn} aria-label="Calendario y citas">
            <article style={styles.section}>
              <Calendar
                specialistId={specialistId}
                onDateSelect={handleDateSelect}
                refreshKey={refreshKey}
              />
            </article>

            <article style={styles.section}>
              <AppointmentsList
                refreshKey={refreshKey}
                selectedDate={selectedDate}
                services={services}
              />
            </article>
          </section>

          <aside style={styles.rightColumn} aria-label="Formulario de cita">
            {selectedDate && selectedTime ? (
              <>
                <button
                  onClick={clearSelection}
                  style={styles.closeButton}
                  aria-label="Cerrar formulario"
                >
                  ✕
                </button>
                <AppointmentForm
                  specialistId={specialistId}
                  specialistName={selectedSpecialist?.name}
                  selectedDate={selectedDate}
                  selectedTime={selectedTime}
                  services={services}
                  onSuccess={handleAppointmentSuccess}
                />
              </>
            ) : (
              <div style={styles.placeholder} role="status" aria-live="polite">
                <span style={styles.placeholderIcon} aria-hidden="true">📋</span>
                <p>Selecciona una fecha y horario en el calendario</p>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  header: {
    backgroundColor: '#1976d2',
    color: '#fff',
    padding: '24px',
    textAlign: 'center'
  },
  title: {
    margin: '0 0 8px 0',
    fontSize: '24px',
    fontWeight: '700'
  },
  subtitle: {
    margin: 0,
    opacity: 0.9,
    fontSize: '16px'
  },
  specialistPicker: {
    marginTop: '16px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap'
  },
  specialistLabel: {
    fontWeight: '600',
    fontSize: '14px'
  },
  specialistSelect: {
    padding: '8px 12px',
    borderRadius: '8px',
    border: 'none',
    fontSize: '14px',
    color: '#333',
    minWidth: '260px',
    maxWidth: '100%'
  },
  catalogError: {
    marginTop: '12px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#ffebee',
    color: '#b71c1c',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '14px'
  },
  retryButton: {
    padding: '6px 10px',
    border: 'none',
    borderRadius: '6px',
    backgroundColor: '#b71c1c',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '12px'
  },
  main: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '24px'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 400px',
    gap: '24px',
    alignItems: 'start'
  },
  leftColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  rightColumn: {
    minWidth: 0,
    position: 'relative'
  },
  section: {
    minWidth: 0
  },
  closeButton: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    width: '32px',
    height: '32px',
    border: 'none',
    borderRadius: '50%',
    backgroundColor: '#f5f5f5',
    color: '#666',
    cursor: 'pointer',
    fontSize: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10
  },
  placeholder: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '60px 20px',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    color: '#999'
  },
  placeholderIcon: {
    fontSize: '48px',
    display: 'block',
    marginBottom: '16px'
  }
};
