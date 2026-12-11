import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const CatalogContext = createContext();

export function CatalogProvider({ children }) {
  const [specialists, setSpecialists] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [specialistsResponse, servicesResponse] = await Promise.all([
        axios.get(`${API_URL}/specialists`),
        axios.get(`${API_URL}/services`)
      ]);
      setSpecialists(specialistsResponse.data);
      setServices(servicesResponse.data);
      return { success: true };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Error al cargar especialistas y servicios';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  return (
    <CatalogContext.Provider value={{
      specialists,
      services,
      loading,
      error,
      reload: loadCatalog
    }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error('useCatalog debe usarse dentro de CatalogProvider');
  }
  return context;
}
