import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppointments } from '../context/AppointmentContext';

const DAYS_OF_WEEK = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function Calendar({ specialistId, onDateSelect, refreshKey = 0 }) {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { getAvailableSlots } = useAppointments();
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const loadSlots = useCallback(async (date) => {
    if (!specialistId) return;
    setSlotsLoading(true);
    const result = await getAvailableSlots(specialistId, format(date, 'yyyy-MM-dd'));
    if (result.success) {
      setSlots(result.data.slots);
    } else {
      setSlots([]);
    }
    setSlotsLoading(false);
  }, [specialistId, getAvailableSlots]);

  useEffect(() => {
    if (!specialistId) {
      setSlots([]);
      return;
    }
    if (selectedDate) {
      loadSlots(selectedDate);
    }
  }, [specialistId, selectedDate, refreshKey, loadSlots]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentWeek, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentWeek]);

  const goToPreviousWeek = () => setCurrentWeek(prev => addDays(prev, -7));
  const goToNextWeek = () => setCurrentWeek(prev => addDays(prev, 7));
  const goToToday = () => {
    setCurrentWeek(new Date());
    setSelectedDate(new Date());
  };

  const handleDateClick = (date) => {
    setSelectedDate(date);
    if (onDateSelect) onDateSelect(date);
  };

  const visibleSlots = useMemo(() => {
    const now = new Date();
    if (!isSameDay(selectedDate, now)) {
      return slots;
    }

    return slots.filter(slot => {
      const [hours, minutes] = slot.time.split(':').map(Number);
      const slotDate = new Date(selectedDate);
      slotDate.setHours(hours, minutes, 0, 0);
      return slotDate > now;
    });
  }, [slots, selectedDate]);

  const isToday = (date) => isSameDay(date, new Date());
  const isPast = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };
  const isSelected = (date) => isSameDay(date, selectedDate);

  return (
    <section style={styles.container} aria-labelledby="calendar-title">
      <div style={styles.header}>
        <h3 id="calendar-title" style={styles.title}>
          {format(currentWeek, 'MMMM yyyy', { locale: es })}
        </h3>
        <nav style={styles.navigation} aria-label="Navegación de semanas">
          <button 
            onClick={goToPreviousWeek} 
            style={styles.navButton}
            aria-label="Semana anterior"
          >
            ←
          </button>
          <button 
            onClick={goToToday} 
            style={styles.todayButton}
            aria-label="Ir a hoy"
          >
            Hoy
          </button>
          <button 
            onClick={goToNextWeek} 
            style={styles.navButton}
            aria-label="Semana siguiente"
          >
            →
          </button>
        </nav>
      </div>

      <div style={styles.weekContainer} role="grid" aria-label="Selector de fecha">
        {weekDays.map((day, index) => {
          const past = isPast(day);
          const disabled = past;
          const selected = isSelected(day);
          const today = isToday(day);

          return (
            <button
              key={index}
              onClick={() => !disabled && handleDateClick(day)}
              disabled={disabled}
              style={{
                ...styles.dayButton,
                ...(selected ? styles.dayButtonSelected : {}),
                ...(today ? styles.dayButtonToday : {}),
                ...(disabled ? styles.dayButtonDisabled : {})
              }}
              role="gridcell"
              aria-selected={selected}
              aria-disabled={disabled}
              aria-label={`${DAYS_OF_WEEK[index]} ${format(day, 'd')} ${format(day, 'MMMM', { locale: es })}${disabled ? ', no disponible' : ''}${today ? ', hoy' : ''}`}
            >
              <span style={styles.dayName}>{DAYS_OF_WEEK[index]}</span>
              <span style={styles.dayNumber}>{format(day, 'd')}</span>
              {today && <span style={styles.todayDot} aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {!specialistId && (
        <div style={styles.loading} role="status">
          Selecciona un especialista para ver los horarios.
        </div>
      )}

      {specialistId && slotsLoading && (
        <div style={styles.loading} role="status" aria-live="polite">
          Cargando horarios...
        </div>
      )}

      {specialistId && !slotsLoading && slots.length > 0 && (
        <div style={styles.slotsContainer}>
          <h4 style={styles.slotsTitle}>Horarios disponibles</h4>
          {visibleSlots.length === 0 ? (
            <p style={styles.emptySlots}>No quedan horarios disponibles para este día.</p>
          ) : (
            <div style={styles.slotsGrid} role="listbox" aria-label="Horarios">
              {visibleSlots.map((slot, index) => (
                <button
                  key={index}
                  disabled={!slot.available}
                  onClick={() => slot.available && onDateSelect(selectedDate, slot.time)}
                  style={{
                    ...styles.slotButton,
                    ...(slot.available ? {} : styles.slotButtonDisabled),
                    ...(slot.blocked ? styles.slotButtonBlocked : {})
                  }}
                  role="option"
                  aria-selected={false}
                  aria-disabled={!slot.available}
                >
                  <span>{slot.time}</span>
                  {slot.occupied && <span style={styles.slotLabel}>Ocupado</span>}
                  {slot.blocked && <span style={styles.slotLabel}>Bloqueado</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {specialistId && !slotsLoading && slots.length === 0 && (
        <p style={styles.emptySlots}>No hay horarios disponibles para este día.</p>
      )}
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
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px'
  },
  title: {
    margin: 0,
    color: '#333',
    textTransform: 'capitalize',
    fontSize: '18px',
    fontWeight: '600'
  },
  navigation: {
    display: 'flex',
    gap: '8px'
  },
  navButton: {
    padding: '8px 12px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    backgroundColor: '#fff',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    fontSize: '14px',
    fontWeight: '500'
  },
  todayButton: {
    padding: '8px 12px',
    border: '1px solid #1976d2',
    borderRadius: '6px',
    backgroundColor: '#fff',
    color: '#1976d2',
    cursor: 'pointer',
    fontWeight: '500'
  },
  weekContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '8px',
    marginBottom: '20px'
  },
  dayButton: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '12px 8px',
    border: '2px solid transparent',
    borderRadius: '8px',
    backgroundColor: '#f5f5f5',
    cursor: 'pointer',
    transition: 'all 0.2s',
    position: 'relative',
    minWidth: '60px'
  },
  dayButtonSelected: {
    borderColor: '#1976d2',
    backgroundColor: '#e3f2fd'
  },
  dayButtonToday: {
    borderColor: '#4caf50',
    backgroundColor: '#e8f5e9'
  },
  dayButtonDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed'
  },
  dayName: {
    fontSize: '11px',
    color: '#666',
    marginBottom: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  dayNumber: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333'
  },
  todayDot: {
    position: 'absolute',
    bottom: '4px',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#4caf50'
  },
  loading: {
    textAlign: 'center',
    padding: '20px',
    color: '#666',
    fontSize: '14px'
  },
  slotsContainer: {
    marginTop: '20px',
    paddingTop: '20px',
    borderTop: '1px solid #eee'
  },
  slotsTitle: {
    marginBottom: '12px',
    color: '#333',
    fontSize: '16px',
    fontWeight: '600'
  },
  emptySlots: {
    textAlign: 'center',
    padding: '16px',
    margin: 0,
    color: '#666',
    fontSize: '14px'
  },
  slotsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
    gap: '8px'
  },
  slotButton: {
    padding: '12px 16px',
    border: '2px solid #4caf50',
    borderRadius: '8px',
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
    cursor: 'pointer',
    fontWeight: '500',
    transition: 'all 0.2s',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px'
  },
  slotButtonDisabled: {
    borderColor: '#e0e0e0',
    backgroundColor: '#f5f5f5',
    color: '#999',
    cursor: 'not-allowed'
  },
  slotButtonBlocked: {
    borderColor: '#ff9800',
    backgroundColor: '#fff3e0',
    color: '#e65100'
  },
  slotLabel: {
    fontSize: '10px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  }
};