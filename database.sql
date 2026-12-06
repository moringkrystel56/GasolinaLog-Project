
-- ==========================================
-- GASOLINALOG: GAS STATION SHIFT SALES
-- Developer: Krystel Jean Moring
-- Section: BSIT-3A
-- ==========================================

-- Remove old tables first (for safe re-importing)

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS notes;
DROP TABLE IF EXISTS meter_readings;
DROP TABLE IF EXISTS shifts;
DROP TABLE IF EXISTS pumps;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ==========================================
-- 1. USERS TABLE
-- ==========================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('manager', 'attendant') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- 2. PUMPS TABLE
-- ==========================================

CREATE TABLE pumps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pump_name VARCHAR(50) NOT NULL,
    fuel_type VARCHAR(50) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    status ENUM('available', 'occupied', 'maintenance')
        NOT NULL DEFAULT 'available'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- 3. SHIFTS TABLE
-- ==========================================

CREATE TABLE shifts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attendant_id INT NOT NULL,
    shift_date DATE NOT NULL,
    opening_time TIME NOT NULL,
    closing_time TIME DEFAULT NULL,
    status ENUM('pending', 'approved', 'rejected')
        NOT NULL DEFAULT 'pending',
    cash_remitted DECIMAL(12,2) DEFAULT NULL,
    expected_sales DECIMAL(12,2) DEFAULT NULL,
    variance DECIMAL(12,2) DEFAULT NULL,

    FOREIGN KEY (attendant_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- 4. METER READINGS TABLE
-- ==========================================

CREATE TABLE meter_readings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pump_id INT NOT NULL,
    shift_id INT NOT NULL,
    opening_reading DECIMAL(12,2) NOT NULL,
    closing_reading DECIMAL(12,2) DEFAULT NULL,
    liters_sold DECIMAL(12,2) DEFAULT NULL,

    UNIQUE KEY unique_pump_shift (pump_id, shift_id),

    FOREIGN KEY (pump_id) REFERENCES pumps(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    FOREIGN KEY (shift_id) REFERENCES shifts(id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- SAMPLE USERS
-- Demo password for all accounts: password
-- Passwords are stored as hashes.
-- ==========================================

INSERT INTO users
(id, full_name, username, password_hash, role)
VALUES
(1, 'Station Manager', 'manager',
 '$2y$10$92IXUNpkjO0rQOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.',
 'manager'),

(2, 'Juan Dela Cruz', 'attendant1',
 '$2y$10$92IXUNpkjO0rQOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.',
 'attendant'),

(3, 'Maria Santos', 'attendant2',
 '$2y$10$92IXUNpkjO0rQOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.',
 'attendant');

-- ==========================================
-- SAMPLE PUMPS
-- ==========================================

INSERT INTO pumps
(id, pump_name, fuel_type, price, status)
VALUES
(1, 'Pump 1', 'Diesel', 65.00, 'available'),
(2, 'Pump 2', 'Gasoline', 68.00, 'available');

-- ==========================================
-- SAMPLE SHIFTS
-- ==========================================

INSERT INTO shifts
(id, attendant_id, shift_date, opening_time, closing_time,
 status, cash_remitted, expected_sales, variance)
VALUES
(1, 2, '2026-11-27', '06:00:00', '14:00:00',
 'approved', 1300.00, 1300.00, 0.00),

(2, 2, '2026-11-27', '14:00:00', '22:00:00',
 'pending', 1200.00, 1300.00, -100.00);

-- ==========================================
-- SAMPLE METER READINGS
-- ==========================================

INSERT INTO meter_readings
(id, pump_id, shift_id, opening_reading,
 closing_reading, liters_sold)
VALUES
(1, 1, 1, 1000.00, 1020.00, 20.00),
(2, 1, 2, 1020.00, 1040.00, 20.00);
