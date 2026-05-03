-- Campus Facility Booking System — Database Schema
-- PostgreSQL DDL: tables, triggers, stored procedures

-- ============================================
-- TABLES
-- ============================================

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL CHECK (role_name IN ('ADMIN', 'FACULTY'))
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE room_types (
    id SERIAL PRIMARY KEY,
    type_name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE rooms (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    room_type_id INTEGER REFERENCES room_types(id) ON DELETE RESTRICT,
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE time_slots (
    id SERIAL PRIMARY KEY,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    UNIQUE(start_time, end_time),
    CHECK (start_time < end_time)
);

CREATE TABLE bookings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
    booking_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CANCELLED')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE booking_slots (
    booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
    slot_id INTEGER REFERENCES time_slots(id) ON DELETE CASCADE,
    PRIMARY KEY (booking_id, slot_id)
);

-- ============================================
-- TRIGGER — Prevent Double Booking
-- ============================================

CREATE OR REPLACE FUNCTION check_double_booking()
RETURNS TRIGGER AS $$
DECLARE
    conflict_count INTEGER;
    v_room_id INTEGER;
    v_date DATE;
BEGIN
    SELECT room_id, booking_date INTO v_room_id, v_date
    FROM bookings
    WHERE id = NEW.booking_id;

    SELECT COUNT(*)
    INTO conflict_count
    FROM bookings b
    JOIN booking_slots bs ON b.id = bs.booking_id
    WHERE b.room_id = v_room_id
      AND b.booking_date = v_date
      AND bs.slot_id = NEW.slot_id
      AND b.status = 'CONFIRMED'
      AND b.id != NEW.booking_id;

    IF conflict_count > 0 THEN
        RAISE EXCEPTION 'Double Booking Detected: Room % on % for slot % is already booked.', v_room_id, v_date, NEW.slot_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_double_booking
BEFORE INSERT ON booking_slots
FOR EACH ROW
EXECUTE FUNCTION check_double_booking();

-- ============================================
-- STORED PROCEDURE — Create Booking (Atomic)
-- ============================================

CREATE OR REPLACE PROCEDURE sp_create_booking(
    p_user_id INTEGER,
    p_room_id INTEGER,
    p_booking_date DATE,
    p_slot_ids INTEGER[]
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_booking_id INTEGER;
    v_slot_id INTEGER;
BEGIN
    INSERT INTO bookings (user_id, room_id, booking_date)
    VALUES (p_user_id, p_room_id, p_booking_date)
    RETURNING id INTO v_booking_id;

    FOREACH v_slot_id IN ARRAY p_slot_ids
    LOOP
        INSERT INTO booking_slots (booking_id, slot_id)
        VALUES (v_booking_id, v_slot_id);
    END LOOP;
END;
$$;

-- ============================================
-- STORED PROCEDURE — Cancel Booking
-- ============================================

CREATE OR REPLACE PROCEDURE sp_cancel_booking(
    p_booking_id INT,
    p_user_id INT
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE bookings
    SET status = 'CANCELLED'
    WHERE id = p_booking_id
      AND user_id = p_user_id
      AND status = 'CONFIRMED';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cannot cancel booking';
    END IF;
END;
$$;
