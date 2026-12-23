CREATE DATABASE IF NOT EXISTS labslot CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE labslot;

CREATE TABLE Department (
  department_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_name VARCHAR(100) NOT NULL UNIQUE,
  department_code VARCHAR(20) NOT NULL UNIQUE,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE `User` (
  user_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('STUDENT','FACULTY','ADMIN') NOT NULL,
  USN VARCHAR(30) NULL UNIQUE,
  staff_code VARCHAR(30) NULL UNIQUE,
  department_id INT UNSIGNED NULL,
  phone VARCHAR(20) NULL,
  account_status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_department FOREIGN KEY (department_id) REFERENCES Department(department_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_role_identifiers CHECK (
    (role='STUDENT' AND USN IS NOT NULL AND staff_code IS NULL) OR
    (role='FACULTY' AND staff_code IS NOT NULL AND USN IS NULL) OR
    (role='ADMIN' AND USN IS NULL AND staff_code IS NULL)
  )
) ENGINE=InnoDB;

CREATE TABLE Laboratory (
  lab_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lab_name VARCHAR(100) NOT NULL,
  lab_code VARCHAR(30) NOT NULL UNIQUE,
  location VARCHAR(150) NOT NULL,
  capacity INT UNSIGNED NOT NULL,
  description TEXT NULL,
  department_id INT UNSIGNED NOT NULL,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lab_department FOREIGN KEY (department_id) REFERENCES Department(department_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_lab_capacity CHECK (capacity > 0)
) ENGINE=InnoDB;

CREATE TABLE Computer (
  computer_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lab_id INT UNSIGNED NOT NULL,
  asset_tag VARCHAR(50) NOT NULL UNIQUE,
  computer_number VARCHAR(30) NOT NULL,
  specifications TEXT NULL,
  operating_system VARCHAR(100) NULL,
  status ENUM('AVAILABLE','MAINTENANCE','OUT_OF_SERVICE') NOT NULL DEFAULT 'AVAILABLE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_computer_lab FOREIGN KEY (lab_id) REFERENCES Laboratory(lab_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_lab_computer_number (lab_id, computer_number)
) ENGINE=InnoDB;

CREATE TABLE Time_Slot (
  slot_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slot_name VARCHAR(50) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  description VARCHAR(255) NULL,
  CONSTRAINT chk_slot_time CHECK (end_time > start_time)
) ENGINE=InnoDB;

CREATE TABLE Lab_Schedule (
  schedule_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lab_id INT UNSIGNED NOT NULL,
  slot_id INT UNSIGNED NOT NULL,
  schedule_date DATE NOT NULL,
  schedule_status ENUM('ACTIVE','DISABLED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_schedule_lab FOREIGN KEY (lab_id) REFERENCES Laboratory(lab_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_schedule_slot FOREIGN KEY (slot_id) REFERENCES Time_Slot(slot_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_lab_date_slot (lab_id, schedule_date, slot_id)
) ENGINE=InnoDB;

CREATE TABLE Booking_Purpose (
  purpose_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  purpose_name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT NULL
) ENGINE=InnoDB;

CREATE TABLE Booking (
  booking_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  schedule_id INT UNSIGNED NOT NULL,
  purpose_id INT UNSIGNED NOT NULL,
  booking_status ENUM('PENDING','APPROVED','REJECTED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  booked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancellation_reason VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_user FOREIGN KEY (user_id) REFERENCES `User`(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_booking_schedule FOREIGN KEY (schedule_id) REFERENCES Lab_Schedule(schedule_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_booking_purpose FOREIGN KEY (purpose_id) REFERENCES Booking_Purpose(purpose_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_active_booking (user_id, schedule_id, booking_status)
) ENGINE=InnoDB;

CREATE TABLE Booking_Approval (
  approval_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id INT UNSIGNED NOT NULL UNIQUE,
  faculty_id INT UNSIGNED NOT NULL,
  decision ENUM('APPROVED','REJECTED') NOT NULL,
  remarks VARCHAR(500) NULL,
  reviewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_approval_booking FOREIGN KEY (booking_id) REFERENCES Booking(booking_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_approval_faculty FOREIGN KEY (faculty_id) REFERENCES `User`(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_approval_faculty_role CHECK (faculty_id > 0)
) ENGINE=InnoDB;

CREATE TABLE Equipment (
  equipment_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  equipment_name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE Lab_Equipment (
  lab_equipment_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lab_id INT UNSIGNED NOT NULL,
  equipment_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  equipment_condition ENUM('GOOD','NEEDS_REPAIR','OUT_OF_SERVICE') NOT NULL DEFAULT 'GOOD',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lab_equipment_lab FOREIGN KEY (lab_id) REFERENCES Laboratory(lab_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_lab_equipment_equipment FOREIGN KEY (equipment_id) REFERENCES Equipment(equipment_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_lab_equipment (lab_id,equipment_id),
  CONSTRAINT chk_equipment_quantity CHECK (quantity >= 0)
) ENGINE=InnoDB;

CREATE TABLE Maintenance (
  maintenance_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  computer_id INT UNSIGNED NOT NULL,
  reported_by INT UNSIGNED NOT NULL,
  issue_description TEXT NOT NULL,
  reported_date DATE NOT NULL,
  resolved_date DATE NULL,
  maintenance_status ENUM('REPORTED','IN_PROGRESS','RESOLVED','CLOSED') NOT NULL DEFAULT 'REPORTED',
  remarks TEXT NULL,
  CONSTRAINT fk_maintenance_computer FOREIGN KEY (computer_id) REFERENCES Computer(computer_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_maintenance_user FOREIGN KEY (reported_by) REFERENCES `User`(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_maintenance_dates CHECK (resolved_date IS NULL OR resolved_date >= reported_date)
) ENGINE=InnoDB;
