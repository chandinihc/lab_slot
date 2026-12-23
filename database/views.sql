USE labslot;

CREATE OR REPLACE VIEW Available_Lab_Schedules AS
SELECT s.schedule_id,l.lab_id,l.lab_name,l.capacity,l.status AS lab_status,
       t.slot_id,t.slot_name,t.start_time,t.end_time,s.schedule_date,s.schedule_status,
       l.capacity - COUNT(CASE WHEN b.booking_status IN ('PENDING','APPROVED') THEN 1 END) AS available_capacity
FROM Lab_Schedule s
JOIN Laboratory l ON l.lab_id=s.lab_id
JOIN Time_Slot t ON t.slot_id=s.slot_id
LEFT JOIN Booking b ON b.schedule_id=s.schedule_id
GROUP BY s.schedule_id,l.lab_id,l.lab_name,l.capacity,l.status,t.slot_id,t.slot_name,t.start_time,t.end_time,s.schedule_date,s.schedule_status
HAVING l.status='ACTIVE' AND s.schedule_status='ACTIVE'
   AND available_capacity>0;

CREATE OR REPLACE VIEW Student_Booking_Details AS
SELECT b.booking_id,u.user_id,u.name,u.USN,d.department_name,l.lab_name,
       t.slot_name,t.start_time,t.end_time,s.schedule_date,p.purpose_name,
       b.booking_status,b.booked_at,b.cancellation_reason
FROM Booking b
JOIN `User` u ON u.user_id=b.user_id
LEFT JOIN Department d ON d.department_id=u.department_id
JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id
JOIN Laboratory l ON l.lab_id=s.lab_id
JOIN Time_Slot t ON t.slot_id=s.slot_id
JOIN Booking_Purpose p ON p.purpose_id=b.purpose_id;

CREATE OR REPLACE VIEW Faculty_Pending_Approvals AS
SELECT b.booking_id,u.name AS student_name,u.USN,d.department_name,l.lab_name,
       t.slot_name,t.start_time,t.end_time,s.schedule_date,p.purpose_name,
       b.booked_at
FROM Booking b
JOIN `User` u ON u.user_id=b.user_id
LEFT JOIN Department d ON d.department_id=u.department_id
JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id
JOIN Laboratory l ON l.lab_id=s.lab_id
JOIN Time_Slot t ON t.slot_id=s.slot_id
JOIN Booking_Purpose p ON p.purpose_id=b.purpose_id
WHERE b.booking_status='PENDING';

CREATE OR REPLACE VIEW Lab_Utilization_Report AS
SELECT l.lab_id,l.lab_name,d.department_name,l.capacity,
       COUNT(CASE WHEN b.booking_status IN ('PENDING','APPROVED') THEN 1 END) AS active_bookings,
       COUNT(b.booking_id) AS total_bookings,
       ROUND(COUNT(CASE WHEN b.booking_status IN ('PENDING','APPROVED') THEN 1 END)*100.0/NULLIF(l.capacity,0),2) AS utilization_percent
FROM Laboratory l
JOIN Department d ON d.department_id=l.department_id
LEFT JOIN Lab_Schedule s ON s.lab_id=l.lab_id
LEFT JOIN Booking b ON b.schedule_id=s.schedule_id
GROUP BY l.lab_id,l.lab_name,d.department_name,l.capacity;
