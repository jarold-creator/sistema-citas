import React from 'react';
import { AppointmentProvider } from './context/AppointmentContext';
import { CatalogProvider } from './context/CatalogContext';
import AppointmentPage from './components/AppointmentPage';

function App() {
  return (
    <CatalogProvider>
      <AppointmentProvider>
        <AppointmentPage />
      </AppointmentProvider>
    </CatalogProvider>
  );
}

export default App;