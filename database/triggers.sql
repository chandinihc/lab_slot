USE labslot;

DELIMITER //
CREATE TRIGGER trg_booking_status_before_update
BEFORE UPDATE ON Booking
FOR EACH ROW
BEGIN
  IF OLD.booking_status='PENDING' AND NEW.booking_status NOT IN ('APPROVED','REJECTED','CANCELLED') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid pending booking transition';
  ELSEIF OLD.booking_status='APPROVED' AND NEW.booking_status NOT IN ('CANCELLED','APPROVED') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Approved bookings may only be cancelled';
  ELSEIF OLD.booking_status IN ('REJECTED','CANCELLED') AND NEW.booking_status<>OLD.booking_status THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Terminal booking status cannot change';
  END IF;
END//

CREATE TRIGGER trg_approval_consistency_insert
AFTER INSERT ON Booking_Approval
FOR EACH ROW
BEGIN
  UPDATE Booking SET booking_status=NEW.decision WHERE booking_id=NEW.booking_id;
END//

CREATE TRIGGER trg_approval_consistency_update
BEFORE UPDATE ON Booking_Approval
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Approval decisions are immutable';
END//

CREATE TRIGGER trg_booking_approval_faculty_role
BEFORE INSERT ON Booking_Approval
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM `User` WHERE user_id=NEW.faculty_id AND role='FACULTY' AND account_status='ACTIVE') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Only active faculty may review bookings';
  END IF;
END//
DELIMITER ;
