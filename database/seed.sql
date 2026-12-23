USE labslot;

INSERT IGNORE INTO Department(department_name,department_code,description) VALUES
('Computer Science','CSE','Computing and software engineering'),
('Electronics','ECE','Electronic systems and communication'),
('Mechanical Engineering','ME','Mechanical design and manufacturing'),
('Information Science','ISE','Information systems and data science');

SET @hash='$2b$12$forAn1NTvLJLjMaedxadoOH1QkjK3XiZQhU6rVie3AiusbRD2RtAu';
INSERT IGNORE INTO `User`(name,email,password_hash,role,USN,staff_code,department_id,phone,account_status) VALUES
('Asha Rao','admin@labslot.edu',@hash,'ADMIN',NULL,NULL,1,'9999900001','ACTIVE'),
('Dr. Kavya N','kavya.n@labslot.edu',@hash,'FACULTY',NULL,'FAC-CSE-001',1,'9999900002','ACTIVE'),
('Prof. Arun Mehta','arun.mehta@labslot.edu',@hash,'FACULTY',NULL,'FAC-ECE-001',2,'9999900003','ACTIVE'),
('Dr. Priya Sharma','priya.sharma@labslot.edu',@hash,'FACULTY',NULL,'FAC-ME-001',3,'9999900004','ACTIVE'),
('Aditya Kumar','1DS23CS001@labslot.edu',@hash,'STUDENT','1DS23CS001',NULL,1,'9999900011','ACTIVE'),
('Diya Menon','1DS23CS002@labslot.edu',@hash,'STUDENT','1DS23CS002',NULL,1,'9999900012','ACTIVE'),
('Rahul Verma','1DS23EC001@labslot.edu',@hash,'STUDENT','1DS23EC001',NULL,2,'9999900013','ACTIVE'),
('Sneha Iyer','1DS23EC002@labslot.edu',@hash,'STUDENT','1DS23EC002',NULL,2,'9999900014','ACTIVE'),
('Arjun Reddy','1DS23ME001@labslot.edu',@hash,'STUDENT','1DS23ME001',NULL,3,'9999900015','ACTIVE'),
('Meera Joseph','1DS23ME002@labslot.edu',@hash,'STUDENT','1DS23ME002',NULL,3,'9999900016','ACTIVE'),
('Karan Patel','1DS23IS001@labslot.edu',@hash,'STUDENT','1DS23IS001',NULL,4,'9999900017','ACTIVE'),
('Ananya Singh','1DS23IS002@labslot.edu',@hash,'STUDENT','1DS23IS002',NULL,4,'9999900018','ACTIVE'),
('Vikram Das','1DS23CS003@labslot.edu',@hash,'STUDENT','1DS23CS003',NULL,1,'9999900019','ACTIVE'),
('Nisha Gupta','1DS23CS004@labslot.edu',@hash,'STUDENT','1DS23CS004',NULL,1,'9999900020','ACTIVE');

INSERT IGNORE INTO Laboratory(lab_name,lab_code,location,capacity,description,department_id,status) VALUES
('CSE Programming Lab','CSE-PL-101','Block A, 101',30,'Programming, DSA and software development',1,'ACTIVE'),
('ECE Systems Lab','ECE-SL-201','Block B, 201',24,'Circuits, microcontrollers and communication',2,'ACTIVE'),
('CAD Innovation Lab','ME-CAD-301','Block C, 301',20,'Computer-aided design and simulation',3,'ACTIVE');

INSERT IGNORE INTO Computer(lab_id,asset_tag,computer_number,specifications,operating_system,status)
SELECT 1,CONCAT('CSE-PC-',LPAD(n,3,'0')),CONCAT('CSE-',n),'Intel i5, 16GB RAM, 512GB SSD','Ubuntu 24.04','AVAILABLE'
FROM (SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) x;
INSERT IGNORE INTO Computer(lab_id,asset_tag,computer_number,specifications,operating_system,status)
SELECT 2,CONCAT('ECE-PC-',LPAD(n,3,'0')),CONCAT('ECE-',n),'Intel i5, 8GB RAM, 256GB SSD','Windows 11','AVAILABLE'
FROM (SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) x;
INSERT IGNORE INTO Computer(lab_id,asset_tag,computer_number,specifications,operating_system,status)
SELECT 3,CONCAT('ME-PC-',LPAD(n,3,'0')),CONCAT('ME-',n),'Intel i7, 32GB RAM, 1TB SSD','Windows 11','AVAILABLE'
FROM (SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) x;

INSERT IGNORE INTO Time_Slot(slot_name,start_time,end_time,description) VALUES
('Morning Session','09:00','10:30','First morning laboratory session'),
('Late Morning','10:45','12:15','Late morning laboratory session'),
('Lunch Lab','13:00','14:30','Afternoon laboratory session'),
('Afternoon Session','14:45','16:15','Late afternoon laboratory session'),
('Evening Session','16:30','18:00','Evening laboratory session');

INSERT IGNORE INTO Lab_Schedule(lab_id,slot_id,schedule_date,schedule_status)
SELECT l.lab_id,t.slot_id,DATE_ADD(CURDATE(),INTERVAL d DAY),'ACTIVE'
FROM Laboratory l CROSS JOIN Time_Slot t JOIN
(SELECT 1 d UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) d
WHERE (l.lab_id+t.slot_id+d)%3<>0
LIMIT 15;

INSERT IGNORE INTO Booking_Purpose(purpose_name,description) VALUES
('Practical Session','Scheduled practical or laboratory experiment'),
('Project Development','Software or research project development'),
('Research Work','Academic research and experimentation'),
('Extra Practice','Additional supervised practice'),
('Assignment Work','Course assignment completion');

INSERT IGNORE INTO Booking(user_id,schedule_id,purpose_id,booking_status,booked_at) VALUES
(5,1,1,'APPROVED',NOW()-INTERVAL 8 DAY),(6,2,2,'PENDING',NOW()-INTERVAL 7 DAY),
(7,3,3,'APPROVED',NOW()-INTERVAL 6 DAY),(8,4,4,'REJECTED',NOW()-INTERVAL 5 DAY),
(9,5,1,'PENDING',NOW()-INTERVAL 4 DAY),(10,6,2,'APPROVED',NOW()-INTERVAL 3 DAY),
(11,7,5,'CANCELLED',NOW()-INTERVAL 2 DAY),(12,8,3,'PENDING',NOW()-INTERVAL 1 DAY),
(13,9,1,'APPROVED',NOW()),(14,10,4,'REJECTED',NOW()-INTERVAL 12 HOUR);

INSERT IGNORE INTO Booking_Approval(booking_id,faculty_id,decision,remarks) VALUES
(1,2,'APPROVED','Approved for supervised practical session'),
(3,3,'APPROVED','Approved for scheduled work'),
(6,3,'APPROVED','Approved'),
(9,2,'APPROVED','Approved'),
(4,2,'REJECTED','Schedule conflict'),
(10,3,'REJECTED','Request incomplete');

INSERT IGNORE INTO Equipment(equipment_name,category,description) VALUES
('Oscilloscope','Measurement','Digital signal measurement equipment'),
('Robotics Kit','Training','Sensors and actuators for training'),
('3D Printer','Fabrication','Rapid prototyping equipment'),
('Projector','Presentation','High-definition classroom projector'),
('Router','Networking','Enterprise network training router');

INSERT IGNORE INTO Lab_Equipment(lab_id,equipment_id,quantity,equipment_condition) VALUES
(1,4,2,'GOOD'),(1,5,12,'GOOD'),(2,1,8,'GOOD'),(2,2,6,'NEEDS_REPAIR'),
(3,3,2,'GOOD'),(3,4,1,'GOOD');

INSERT IGNORE INTO Maintenance(computer_id,reported_by,issue_description,reported_date,resolved_date,maintenance_status,remarks) VALUES
(2,2,'Monitor intermittently flickers',CURDATE()-INTERVAL 5 DAY,NULL,'IN_PROGRESS','Replacement cable pending'),
(8,3,'Microcontroller interface not detected',CURDATE()-INTERVAL 3 DAY,NULL,'REPORTED','Awaiting inspection'),
(13,4,'CAD application crashes on startup',CURDATE()-INTERVAL 9 DAY,CURDATE()-INTERVAL 2 DAY,'RESOLVED','Graphics driver updated');
