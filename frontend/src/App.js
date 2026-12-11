import React from 'react';
import { AppointmentProvider } from './context/AppointmentContext';
import AppointmentPage from './components/AppointmentPage';

function App() {
  return (
    <AppointmentProvider>
      <AppointmentPage />
    </AppointmentProvider>
  );
}

export default App;