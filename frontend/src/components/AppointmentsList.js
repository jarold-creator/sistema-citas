import React, { useState, useMemo, useCallback } from 'react';
import { format, isSameDay, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppointments } from '../context/AppointmentContext';

const formatTime = (dateStr) => {
  const match = dateStr.match(/T(\d{2}):(\d{2}):/);
  return match ? `${match[1]}:${match[2]}` : '00:00';
};

const formatDateLocal = (dateStr) => {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const year = parseInt(match[1]);
    const month = parseInt(match[2]) - 1;
    const day = parseInt(match[3]);
    const date = new Date(year, month, day);
    return `${days[date.getDay()]} ${day} de ${months[month]}`;
  }
  return format(parseISO(dateStr), "EEEE d 'de' MMMM", { locale: es });
};

const STATUS_CONFIG = {
  pending: { label: 'Pendiente', color: '#ff9800', bg: '#fff3e0' },
  confirmed: { label: 'Confirmada', color: '#4caf50', bg: '#e8f5e9' },
  completed: { label: 'Completada', color: '#2196f3', bg: '#e3f2fd' },
  no_show: { label: 'No asistió', color: '#9e9e9e', bg: '#f5f5f5' },
  cancelled: { label: 'Cancelada', color: '#f44336', bg: '#ffebee' }
};

export default function AppointmentsList({ refreshKey = 0, selectedDate = null, services = [], onStatusChange }) {
  const { getAllAppointments, updateStatus, updateAppointment, deleteAppointment, loading } = useAppointments();
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deletingId, setDeletingId] = useState(null);

  const loadAppointments = useCallback(async () => {
    const result = await getAllAppointments();
    if (result.success) {
      setAppointments(result.data);
    }
  }, [getAllAppointments]);

  React.useEffect(() => {
    loadAppointments();
  }, [loadAppointments, refreshKey, selectedDate]);

  const handleStatusChange = async (id, newStatus) => {
    const result = await updateStatus(id, newStatus);
    if (result.success) {
      loadAppointments();
      if (onStatusChange) onStatusChange();
    }
  };

  const handleRefresh = () => {
    loadAppointments();
  };

  const startEdit = (appt) => {
    setEditingId(appt.id);
    setEditForm({
      clientName: appt.client_name,
      clientEmail: appt.client_email,
      clientPhone: appt.client_phone || '',
      serviceId: appt.service_id,
      notes: appt.notes || ''
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = async (appt) => {
    const result = await updateAppointment(appt.id, {
      specialistId: appt.specialist_id,
      serviceId: parseInt(editForm.serviceId),
      clientName: editForm.clientName,
      clientEmail: editForm.clientEmail,
      clientPhone: editForm.clientPhone,
      startTime: appt.start_time,
      endTime: appt.end_time,
      notes: editForm.notes
    });
    if (result.success) {
      setEditingId(null);
      loadAppointments();
      if (onStatusChange) onStatusChange();
    }
  };

  const confirmDelete = async (id) => {
    const result = await deleteAppointment(id);
    if (result.success) {
      setDeletingId(null);
      loadAppointments();
      if (onStatusChange) onStatusChange();
    }
  };

  const filteredAppointments = useMemo(() => {
    let filtered = appointments;

    if (selectedDate) {
      filtered = filtered.filter(appt => {
        const apptDate = parseISO(appt.start_time);
        return isSameDay(apptDate, selectedDate);
      });
    }

    if (filter === 'active') {
      filtered = filtered.filter(appt => !['cancelled', 'no_show'].includes(appt.status));
    } else if (filter !== 'all') {
      filtered = filtered.filter(appt => appt.status === filter);
    }

    return filtered;
  }, [appointments, selectedDate, filter]);

  const dateLabel = selectedDate 
    ? format(selectedDate, "d 'de' MMMM", { locale: es })
    : 'Todas';

  const totalCount = selectedDate 
    ? filteredAppointments.length 
    : appointments.length;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerRow}>
          <h3 style={styles.title}>
            {selectedDate ? `📋 Citas del ${dateLabel}` : '📋 Todas las citas'}
            {selectedDate && <span style={styles.count}>({totalCount})</span>}
          </h3>
          <button 
            onClick={handleRefresh} 
            style={styles.refreshButton} 
            title="Actualizar lista"
            aria-label="Actualizar lista de citas"
          >
            🔄
          </button>
        </div>
        {!selectedDate && (
          <nav style={styles.filters} aria-label="Filtros de citas">
            {['all', 'active', 'pending', 'confirmed', 'completed', 'cancelled', 'no_show'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  ...styles.filterButton,
                  ...(filter === f ? styles.filterButtonActive : {})
                }}
              >
                {f === 'all' ? 'Todas' : f === 'active' ? 'Activas' : STATUS_CONFIG[f]?.label || f}
              </button>
            ))}
          </nav>
        )}
      </div>

      {loading && (
        <div style={styles.loading} role="status" aria-live="polite">
          Cargando...
        </div>
      )}

      <div style={styles.list} role="list" aria-label="Lista de citas">
        {filteredAppointments.length === 0 ? (
          <div style={styles.empty} role="status">
            {selectedDate 
              ? `No hay citas para ${dateLabel}`
              : `No hay citas ${filter !== 'all' ? `con estado "${STATUS_CONFIG[filter]?.label || filter}"` : ''}`
            }
          </div>
        ) : (
          filteredAppointments.map(appt => {
            const statusConfig = STATUS_CONFIG[appt.status] || STATUS_CONFIG.pending;
            const isEditing = editingId === appt.id;

            return (
              <div key={appt.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <span style={{ ...styles.statusBadge, backgroundColor: statusConfig.bg, color: statusConfig.color }}>
                    {statusConfig.label}
                  </span>
                  <span style={styles.appointmentId}>#{appt.id}</span>
                </div>

                {isEditing ? (
                  <div style={styles.editForm}>
                    <input
                      type="text"
                      placeholder="Nombre"
                      value={editForm.clientName}
                      onChange={(e) => setEditForm({ ...editForm, clientName: e.target.value })}
                      style={styles.editInput}
                    />
                    <input
                      type="email"
                      placeholder="Email"
                      value={editForm.clientEmail}
                      onChange={(e) => setEditForm({ ...editForm, clientEmail: e.target.value })}
                      style={styles.editInput}
                    />
                    <input
                      type="tel"
                      placeholder="Teléfono"
                      value={editForm.clientPhone}
                      onChange={(e) => setEditForm({ ...editForm, clientPhone: e.target.value })}
                      style={styles.editInput}
                    />
                    <select
                      value={editForm.serviceId}
                      onChange={(e) => setEditForm({ ...editForm, serviceId: parseInt(e.target.value) })}
                      style={styles.editInput}
                    >
                      {!services.some(service => service.id === editForm.serviceId) && (
                        <option value={editForm.serviceId}>Servicio #{editForm.serviceId}</option>
                      )}
                      {services.map(service => (
                        <option key={service.id} value={service.id}>
                          {service.name} ({service.duration_minutes} min)
                        </option>
                      ))}
                    </select>
                    <textarea
                      placeholder="Notas"
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      style={styles.editTextarea}
                    />
                    <div style={styles.editActions}>
                      <button onClick={() => saveEdit(appt)} style={styles.saveButton}>💾 Guardar</button>
                      <button onClick={cancelEdit} style={styles.cancelButton}>✖ Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={styles.cardBody}>
                      <div style={styles.infoRow}>
                        <span style={styles.icon}>👤</span>
                        <strong>{appt.client_name}</strong>
                      </div>
                      <div style={styles.infoRow}>
                        <span style={styles.icon}>📧</span>
                        {appt.client_email}
                      </div>
                      {appt.client_phone && (
                        <div style={styles.infoRow}>
                          <span style={styles.icon}>📱</span>
                          {appt.client_phone}
                        </div>
                      )}
                      <div style={styles.infoRow}>
                        <span style={styles.icon}>🩺</span>
                        {appt.service_name || 'Servicio #' + appt.service_id}
                      </div>
                      <div style={styles.infoRow}>
                        <span style={styles.icon}>👨‍⚕️</span>
                        {appt.specialist_name || 'Especialista #' + appt.specialist_id}
                      </div>
                      <div style={styles.infoRow}>
                        <span style={styles.icon}>📅</span>
                        {formatDateLocal(appt.start_time)}
                      </div>
                      <div style={styles.infoRow}>
                        <span style={styles.icon}>🕐</span>
                        {formatTime(appt.start_time)} - {formatTime(appt.end_time)}
                      </div>
                      {appt.notes && (
                        <div style={styles.notes}>
                          <span style={styles.icon}>📝</span> {appt.notes}
                        </div>
                      )}
                    </div>

                    <div style={styles.cardFooter}>
                      <select
                        value={appt.status}
                        onChange={(e) => handleStatusChange(appt.id, e.target.value)}
                        style={styles.statusSelect}
                      >
                        <option value="pending">Pendiente</option>
                        <option value="confirmed">Confirmar</option>
                        <option value="completed">Completar</option>
                        <option value="no_show">No asistió</option>
                        <option value="cancelled">Cancelar</option>
                      </select>
                      <div style={styles.actionButtons}>
                        <button onClick={() => startEdit(appt)} style={styles.editButton} title="Editar">✏️</button>
                        <button onClick={() => setDeletingId(appt.id)} style={styles.deleteButton} title="Eliminar">🗑️</button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {deletingId && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h4 style={styles.modalTitle}>¿Eliminar cita?</h4>
            <p style={styles.modalText}>Esta acción no se puede deshacer.</p>
            <div style={styles.modalActions}>
              <button onClick={() => setDeletingId(null)} style={styles.cancelButton}>Cancelar</button>
              <button onClick={() => confirmDelete(deletingId)} style={styles.confirmDeleteButton}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  header: {
    marginBottom: '16px'
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px'
  },
  refreshButton: {
    background: 'none',
    border: 'none',
    fontSize: '18px',
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: '4px'
  },
  title: {
    margin: '0 0 12px 0',
    color: '#333',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  count: {
    fontSize: '14px',
    color: '#666',
    fontWeight: 'normal'
  },
  filters: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  filterButton: {
    padding: '6px 12px',
    border: '1px solid #ddd',
    borderRadius: '20px',
    backgroundColor: '#fff',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  filterButtonActive: {
    backgroundColor: '#1976d2',
    color: '#fff',
    borderColor: '#1976d2'
  },
  loading: {
    textAlign: 'center',
    padding: '20px',
    color: '#666'
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    maxHeight: '600px',
    overflowY: 'auto'
  },
  empty: {
    textAlign: 'center',
    padding: '40px',
    color: '#999'
  },
  card: {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '16px',
    transition: 'box-shadow 0.2s'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px'
  },
  statusBadge: {
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '600'
  },
  appointmentId: {
    color: '#999',
    fontSize: '12px'
  },
  cardBody: {
    marginBottom: '12px'
  },
  infoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
    fontSize: '14px'
  },
  icon: {
    width: '20px',
    textAlign: 'center'
  },
  notes: {
    backgroundColor: '#f5f5f5',
    padding: '8px 12px',
    borderRadius: '6px',
    fontSize: '13px',
    color: '#666',
    marginTop: '8px'
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '12px',
    borderTop: '1px solid #eee'
  },
  statusSelect: {
    padding: '6px 12px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '13px',
    cursor: 'pointer'
  },
  actionButtons: {
    display: 'flex',
    gap: '8px'
  },
  editButton: {
    padding: '6px 10px',
    border: '1px solid #2196f3',
    borderRadius: '6px',
    backgroundColor: '#fff',
    cursor: 'pointer',
    fontSize: '14px'
  },
  deleteButton: {
    padding: '6px 10px',
    border: '1px solid #f44336',
    borderRadius: '6px',
    backgroundColor: '#fff',
    cursor: 'pointer',
    fontSize: '14px'
  },
  editForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  editInput: {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px'
  },
  editTextarea: {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    minHeight: '60px',
    resize: 'vertical'
  },
  editActions: {
    display: 'flex',
    gap: '8px',
    marginTop: '8px'
  },
  saveButton: {
    padding: '8px 16px',
    backgroundColor: '#4caf50',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  cancelButton: {
    padding: '8px 16px',
    backgroundColor: '#9e9e9e',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '24px',
    maxWidth: '400px',
    width: '90%'
  },
  modalTitle: {
    margin: '0 0 12px 0',
    color: '#333'
  },
  modalText: {
    margin: '0 0 20px 0',
    color: '#666'
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px'
  },
  confirmDeleteButton: {
    padding: '8px 16px',
    backgroundColor: '#f44336',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  }
};