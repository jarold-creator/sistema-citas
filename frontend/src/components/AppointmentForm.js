import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppointments } from '../context/AppointmentContext';

export default function AppointmentForm({
  specialistId,
  specialistName,
  selectedDate,
  selectedTime,
  services = [],
  onSuccess
}) {
  const { createAppointment, loading } = useAppointments();
  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    serviceId: '',
    notes: ''
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (services.length === 0) return;
    setFormData(prev => {
      const exists = services.some(service => service.id === Number(prev.serviceId));
      return exists ? prev : { ...prev, serviceId: services[0].id };
    });
  }, [services]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedDate || !selectedTime) {
      setError('Por favor selecciona fecha y horario');
      return;
    }

    const serviceId = parseInt(formData.serviceId, 10);
    if (!serviceId) {
      setError('Por favor selecciona un servicio');
      return;
    }

    const selectedService = services.find(service => service.id === serviceId);
    const durationMinutes = selectedService?.duration_minutes || 60;

    // Enviamos la hora local sin offset: la API y la BD trabajan con la
    // hora de pared de la clínica, no con un instante UTC.
    const [hours, minutes] = selectedTime.split(':').map(Number);
    const startTime = new Date(selectedDate);
    startTime.setHours(hours, minutes, 0, 0);
    const endTime = new Date(startTime.getTime() + durationMinutes * 60 * 1000);

    const result = await createAppointment({
      specialistId,
      serviceId,
      clientName: formData.clientName,
      clientEmail: formData.clientEmail,
      clientPhone: formData.clientPhone,
      startTime: format(startTime, "yyyy-MM-dd'T'HH:mm:ss"),
      endTime: format(endTime, "yyyy-MM-dd'T'HH:mm:ss"),
      notes: formData.notes
    });

    if (result.success) {
      setSuccess(true);
      setFormData({
        clientName: '',
        clientEmail: '',
        clientPhone: '',
        serviceId: services[0]?.id || '',
        notes: ''
      });
      if (onSuccess) onSuccess(result.data);
      setTimeout(() => setSuccess(false), 3000);
    } else {
      setError(result.error);
    }
  };

  const dateLabel = selectedDate 
    ? format(selectedDate, "EEEE d 'de' MMMM", { locale: es }) 
    : '';

  return (
    <section style={styles.container} aria-labelledby="form-title">
      <h3 id="form-title" style={styles.title}>Nueva Cita</h3>

      {selectedDate && selectedTime && (
        <div 
          style={styles.selectedDatetime}
          role="status" 
          aria-live="polite"
          aria-label={`Fecha y hora seleccionada: ${dateLabel} ${selectedTime}`}
        >
          <span aria-hidden="true">📅</span>
          <span> {dateLabel} - {selectedTime}</span>
        </div>
      )}

      {specialistName && (
        <div style={styles.specialistInfo}>
          <span aria-hidden="true">👨‍⚕️</span>
          <span>{specialistName}</span>
        </div>
      )}

      {error && (
        <div style={styles.error} role="alert" aria-live="assertive">
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div style={styles.success} role="status" aria-live="polite">
          ✅ ¡Cita creada exitosamente!
        </div>
      )}

      <form onSubmit={handleSubmit} style={styles.form} aria-label="Formulario de nueva cita">
        <div style={styles.field}>
          <label htmlFor="clientName" style={styles.label}>
            Nombre del cliente <span style={styles.required} aria-hidden="true">*</span>
          </label>
          <input
            id="clientName"
            type="text"
            name="clientName"
            value={formData.clientName}
            onChange={handleChange}
            required
            style={styles.input}
            placeholder="Nombre completo"
            aria-required="true"
            autoComplete="name"
          />
        </div>

        <div style={styles.field}>
          <label htmlFor="clientEmail" style={styles.label}>
            Email <span style={styles.required} aria-hidden="true">*</span>
          </label>
          <input
            id="clientEmail"
            type="email"
            name="clientEmail"
            value={formData.clientEmail}
            onChange={handleChange}
            required
            style={styles.input}
            placeholder="email@ejemplo.com"
            aria-required="true"
            autoComplete="email"
          />
        </div>

        <div style={styles.field}>
          <label htmlFor="clientPhone" style={styles.label}>
            Teléfono
          </label>
          <input
            id="clientPhone"
            type="tel"
            name="clientPhone"
            value={formData.clientPhone}
            onChange={handleChange}
            style={styles.input}
            placeholder="+34 600 000 000"
            autoComplete="tel"
          />
        </div>

        <div style={styles.field}>
          <label htmlFor="serviceId" style={styles.label}>
            Servicio
          </label>
          <select
            id="serviceId"
            name="serviceId"
            value={formData.serviceId}
            onChange={handleChange}
            style={styles.input}
            disabled={services.length === 0}
          >
            {!formData.serviceId && <option value="">Selecciona un servicio</option>}
            {services.map(service => (
              <option key={service.id} value={service.id}>
                {service.name} ({service.duration_minutes} min)
              </option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label htmlFor="notes" style={styles.label}>
            Notas
          </label>
          <textarea
            id="notes"
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            style={{ ...styles.input, minHeight: '80px' }}
            placeholder="Observaciones adicionales..."
            maxLength={500}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            ...styles.submitButton,
            ...(loading ? styles.submitButtonDisabled : {})
          }}
          aria-describedby={loading ? 'submit-status' : undefined}
        >
          {loading ? 'Creando...' : 'Crear Cita'}
          {loading && <span id="submit-status" className="sr-only">Procesando su solicitud</span>}
        </button>
      </form>
    </section>
  );
}

const styles = {
  container: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  title: {
    margin: '0 0 16px 0',
    color: '#333',
    fontSize: '18px',
    fontWeight: '600'
  },
  selectedDatetime: {
    backgroundColor: '#e3f2fd',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '16px',
    color: '#1976d2',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  specialistInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '16px',
    color: '#333',
    fontSize: '14px',
    fontWeight: '500'
  },
  error: {
    backgroundColor: '#ffebee',
    color: '#c62828',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontWeight: '500'
  },
  success: {
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontWeight: '500'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  label: {
    fontSize: '14px',
    color: '#333',
    fontWeight: '500'
  },
  required: {
    color: '#f44336'
  },
  input: {
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    transition: 'border-color 0.2s'
  },
  submitButton: {
    padding: '14px',
    backgroundColor: '#1976d2',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s'
  },
  submitButtonDisabled: {
    backgroundColor: '#bdbdbd',
    cursor: 'not-allowed'
  }
};