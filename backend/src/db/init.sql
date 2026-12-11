-- Schema para Sistema de Gestión de Citas

-- Tabla de especialidades
CREATE TABLE IF NOT EXISTS specialists (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    specialty VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de servicios con duraciones configurables
CREATE TABLE IF NOT EXISTS services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de citas (appointment principal)
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    specialist_id INTEGER NOT NULL REFERENCES specialists(id),
    service_id INTEGER NOT NULL REFERENCES services(id),
    client_name VARCHAR(150) NOT NULL,
    client_email VARCHAR(255) NOT NULL,
    client_phone VARCHAR(20),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'no_show', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para optimizar consultas de disponibilidad
CREATE INDEX idx_appointments_specialist_time ON appointments(specialist_id, start_time, end_time);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_date ON appointments(start_time);

-- Tabla de bloques de agenda (mantenimiento, vacaciones, etc)
CREATE TABLE IF NOT EXISTS blocked_slots (
    id SERIAL PRIMARY KEY,
    specialist_id INTEGER NOT NULL REFERENCES specialists(id),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    reason VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_blocked_slots_specialist ON blocked_slots(specialist_id, start_time, end_time);

-- Función para verificar solapamiento de citas
CREATE OR REPLACE FUNCTION check_appointment_overlap(
    p_specialist_id INTEGER,
    p_start_time TIMESTAMP,
    p_end_time TIMESTAMP,
    p_exclude_id INTEGER DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    overlap_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO overlap_count
    FROM appointments
    WHERE specialist_id = p_specialist_id
      AND status NOT IN ('cancelled', 'no_show')
      AND (
          -- Solapamiento: empieza antes de que termine otra y termina después de que empiece otra
          (start_time < p_end_time AND end_time > p_start_time)
      )
      AND (p_exclude_id IS NULL OR id != p_exclude_id);

    RETURN overlap_count > 0;
END;
$$ LANGUAGE plpgsql;

-- Función para verificar bloques de agenda
CREATE OR REPLACE FUNCTION check_blocked_slot(
    p_specialist_id INTEGER,
    p_start_time TIMESTAMP,
    p_end_time TIMESTAMP
) RETURNS BOOLEAN AS $$
DECLARE
    blocked_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO blocked_count
    FROM blocked_slots
    WHERE specialist_id = p_specialist_id
      AND (start_time < p_end_time AND end_time > p_start_time);

    RETURN blocked_count > 0;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER appointments_updated_at
    BEFORE UPDATE ON appointments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- Datos de ejemplo
INSERT INTO specialists (name, email, specialty) VALUES
    ('Dr. García', 'dr.garcia@clinic.com', 'Medicina General'),
    ('Dra. López', 'dra.lopez@clinic.com', 'Pediatría'),
    ('Dr. Martínez', 'dr.martinez@clinic.com', 'Dermatología');

INSERT INTO services (name, duration_minutes, price) VALUES
    ('Consulta General', 60, 50.00),
    ('Revisión Pediátrica', 45, 40.00),
    ('Tratamiento Dermatológico', 90, 80.00);