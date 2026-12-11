import React, { createContext, useContext, useState, useCallback } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const AppointmentContext = createContext();

export function AppointmentProvider({ children }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createAppointment = useCallback(async (appointmentData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_URL}/appointments`, appointmentData);
      setAppointments(prev => [...prev, response.data.appointment]);
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Error al crear la cita';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const getAvailableSlots = useCallback(async (specialistId, date) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_URL}/appointments/slots`, {
        params: { specialistId, date }
      });
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Error al obtener slots';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const getAllAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_URL}/appointments`);
      setAppointments(response.data);
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Error al obtener citas';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateStatus = useCallback(async (id, status) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.patch(`${API_URL}/appointments/${id}/status`, { status });
      setAppointments(prev =>
        prev.map(appt => appt.id === id ? response.data.appointment : appt)
      );
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Error al actualizar estado';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateAppointment = useCallback(async (id, appointmentData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.put(`${API_URL}/appointments/${id}`, appointmentData);
      setAppointments(prev =>
        prev.map(appt => appt.id === id ? response.data.appointment : appt)
      );
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Error al actualizar la cita';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteAppointment = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      await axios.delete(`${API_URL}/appointments/${id}`);
      setAppointments(prev => prev.filter(appt => appt.id !== id));
      return { success: true };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Error al eliminar la cita';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AppointmentContext.Provider value={{
      appointments,
      loading,
      error,
      createAppointment,
      getAvailableSlots,
      getAllAppointments,
      updateStatus,
      updateAppointment,
      deleteAppointment,
      clearError
    }}>
      {children}
    </AppointmentContext.Provider>
  );
}

export function useAppointments() {
  const context = useContext(AppointmentContext);
  if (!context) {
    throw new Error('useAppointments debe usarse dentro de AppointmentProvider');
  }
  return context;
}