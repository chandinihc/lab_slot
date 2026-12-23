USE labslot;
CREATE INDEX idx_user_role_status ON `User`(role,account_status);
CREATE INDEX idx_lab_department_status ON Laboratory(department_id,status);
CREATE INDEX idx_schedule_date_status ON Lab_Schedule(schedule_date,schedule_status);
CREATE INDEX idx_booking_status_date ON Booking(booking_status,booked_at);
CREATE INDEX idx_booking_user_status ON Booking(user_id,booking_status);
CREATE INDEX idx_booking_schedule_status ON Booking(schedule_id,booking_status);
CREATE INDEX idx_maintenance_status_date ON Maintenance(maintenance_status,reported_date);
