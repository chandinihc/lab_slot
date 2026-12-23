# LabSlot Database Documentation

## Database introduction
LabSlot uses MySQL 8 and InnoDB. It stores users, laboratories, schedules, bookings, approvals and maintenance resources in a normalized relational model.

## Entities
The database contains Department, User, Laboratory, Computer, Time_Slot, Lab_Schedule, Booking_Purpose, Booking, Booking_Approval, Equipment, Lab_Equipment and Maintenance.

## Keys and relationships
- Department 1:M User and 1:M Laboratory.
- Laboratory 1:M Computer and 1:M Lab_Schedule.
- Time_Slot 1:M Lab_Schedule.
- User 1:M Booking and 1:M Booking_Approval.
- Lab_Schedule 1:M Booking.
- Booking_Purpose 1:M Booking.
- Booking 1:0..1 Booking_Approval.
- Laboratory M:N Equipment resolved through Lab_Equipment.
- Computer 1:M Maintenance; User 1:M Maintenance.

## Normalization
- **1NF:** Scalar attributes and unique primary keys; no repeating groups.
- **2NF:** Non-key attributes depend on whole primary keys; equipment many-to-many data is stored in Lab_Equipment.
- **3NF:** Department names and laboratory details are not duplicated in Booking. Approval data is separated from Booking.

## Constraints
Primary and foreign keys ensure referential integrity. Unique keys prevent duplicate emails, USNs, staff codes, lab codes, asset tags and lab/date/slot schedules. Check constraints validate role combinations, capacity and time ranges. ON DELETE RESTRICT protects active references.

## SQL features
The project includes inner and outer joins, group by, having, nested subqueries, views, triggers, stored procedures, indexes and transactions.

## Views
- `Available_Lab_Schedules`: active schedules with remaining capacity
- `Student_Booking_Details`: complete booking details for students
- `Faculty_Pending_Approvals`: pending requests for faculty review
- `Lab_Utilization_Report`: aggregate utilization per laboratory

## Triggers
Triggers prevent illegal status transitions, make approval decisions immutable and enforce active faculty role before approval. Transaction logic—not triggers—performs capacity validation.

## Stored procedures
`Create_Booking`, `Cancel_Booking` and `Get_Lab_Availability` are included. Create and cancel use MySQL transaction patterns.

## Booking transaction
Booking creation locks the schedule row with `SELECT ... FOR UPDATE`, verifies lab/account/schedule state and counts PENDING plus APPROVED bookings before insertion. Concurrent requests are serialized and overbooking is prevented.

## ER diagram
See [database/ER_DIAGRAM.md](database/ER_DIAGRAM.md). Mermaid is supported by GitHub and VS Code Markdown preview; export it to PDF or PNG for evaluation.
