USE labslot;

-- Daily bookings
SELECT DATE(booked_at) AS report_date, booking_status, COUNT(*) AS total
FROM Booking GROUP BY DATE(booked_at), booking_status ORDER BY report_date DESC;

-- Monthly bookings
SELECT DATE_FORMAT(booked_at,'%Y-%m') AS month, COUNT(*) AS total
FROM Booking GROUP BY DATE_FORMAT(booked_at,'%Y-%m') ORDER BY month;

-- Department-wise
SELECT d.department_name,COUNT(b.booking_id) AS total
FROM Department d
LEFT JOIN Laboratory l ON l.department_id=d.department_id
LEFT JOIN Lab_Schedule s ON s.lab_id=l.lab_id
LEFT JOIN Booking b ON b.schedule_id=s.schedule_id
GROUP BY d.department_id,d.department_name;

-- Status and lab utilization
SELECT booking_status,COUNT(*) FROM Booking GROUP BY booking_status;
SELECT * FROM Lab_Utilization_Report;
