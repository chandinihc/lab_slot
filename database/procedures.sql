USE labslot;

DELIMITER //
CREATE PROCEDURE Create_Booking(
  IN p_user_id INT,
  IN p_schedule_id INT,
  IN p_purpose_id INT,
  OUT p_booking_id INT,
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_capacity INT;
  DECLARE v_used INT;
  DECLARE v_active_count INT;
  DECLARE v_account_status VARCHAR(20);
  DECLARE v_status VARCHAR(20);
  DECLARE v_lab_status VARCHAR(20);
  DECLARE v_date DATE;
  DECLARE v_start TIME;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_booking_id=NULL;
    SET p_message='Booking transaction failed';
  END;

  START TRANSACTION;
  SELECT account_status INTO v_account_status FROM `User`
  WHERE user_id=p_user_id FOR UPDATE;
  IF v_account_status IS NULL OR v_account_status<> 'ACTIVE' THEN
    SET p_message='Deactivated or unknown account';
  ELSE
  SELECT l.capacity,l.status,s.schedule_status,s.schedule_date,t.start_time
    INTO v_capacity,v_lab_status,v_status,v_date,v_start
  FROM Lab_Schedule s JOIN Laboratory l ON l.lab_id=s.lab_id JOIN Time_Slot t ON t.slot_id=s.slot_id
  WHERE s.schedule_id=p_schedule_id FOR UPDATE;

  IF v_lab_status<>'ACTIVE' OR v_status<>'ACTIVE' THEN
    SET p_message='Laboratory or schedule unavailable';
  ELSEIF TIMESTAMP(v_date,v_start)<=NOW() THEN
    SET p_message='Past sessions cannot be booked';
  ELSE
    SELECT COUNT(*) INTO v_active_count FROM Booking
    WHERE user_id=p_user_id AND schedule_id=p_schedule_id
      AND booking_status IN ('PENDING','APPROVED');
    IF v_active_count>0 THEN
      SET p_message='Duplicate active booking';
    ELSE
    SELECT COUNT(*) INTO v_used FROM Booking
    WHERE schedule_id=p_schedule_id AND booking_status IN ('PENDING','APPROVED');
    IF v_used>=v_capacity THEN
      SET p_message='Laboratory capacity reached';
    ELSE
      INSERT INTO Booking(user_id,schedule_id,purpose_id,booking_status)
      VALUES(p_user_id,p_schedule_id,p_purpose_id,'PENDING');
      SET p_booking_id=LAST_INSERT_ID();
      SET p_message='Booking created';
      COMMIT;
    END IF;
    END IF;
  END IF;
  END IF;
  IF p_booking_id IS NULL THEN
    ROLLBACK;
  END IF;
END//

CREATE PROCEDURE Cancel_Booking(IN p_booking_id INT, IN p_user_id INT, IN p_reason VARCHAR(255), OUT p_message VARCHAR(255))
BEGIN
  DECLARE v_status VARCHAR(20);
  DECLARE v_date DATE;
  DECLARE v_start TIME;
  START TRANSACTION;
  SELECT b.booking_status,s.schedule_date,t.start_time INTO v_status,v_date,v_start
  FROM Booking b JOIN Lab_Schedule s ON s.schedule_id=b.schedule_id JOIN Time_Slot t ON t.slot_id=s.slot_id
  WHERE b.booking_id=p_booking_id AND b.user_id=p_user_id FOR UPDATE;
  IF v_status IS NULL THEN SET p_message='Booking not found';
  ELSEIF v_status NOT IN ('PENDING','APPROVED') THEN SET p_message='Booking cannot be cancelled';
  ELSEIF TIMESTAMP(v_date,v_start)<=NOW() THEN SET p_message='Session already started';
  ELSE
    UPDATE Booking SET booking_status='CANCELLED',cancellation_reason=p_reason WHERE booking_id=p_booking_id;
    SET p_message='Booking cancelled';
  END IF;
  COMMIT;
END//

CREATE PROCEDURE Get_Lab_Availability(IN p_lab_id INT, IN p_date DATE)
BEGIN
  SELECT * FROM Available_Lab_Schedules
  WHERE lab_id=p_lab_id AND schedule_date=p_date
  ORDER BY start_time;
END//
DELIMITER ;
