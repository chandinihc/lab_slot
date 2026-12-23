# LabSlot ER Diagram Specification

This specification describes the actual database implementation in `database/schema.sql`.

## A. Entity List

### Department

- **department_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- department_name — NOT NULL, UNIQUE
- department_code — NOT NULL, UNIQUE
- description — nullable
- created_at — NOT NULL

Candidate keys: department_id, department_name, department_code.

### User

- **user_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- name — NOT NULL
- email — NOT NULL, UNIQUE
- password_hash — NOT NULL
- role — ENUM(STUDENT, FACULTY, ADMIN), NOT NULL
- USN — nullable, UNIQUE
- staff_code — nullable, UNIQUE
- **department_id** — FK to Department.department_id, nullable
- phone — nullable
- account_status — ENUM(ACTIVE, INACTIVE), NOT NULL
- created_at — NOT NULL
- updated_at — NOT NULL

Candidate keys: user_id, email, USN, staff_code.

Role constraints:

- STUDENT requires USN and forbids staff_code.
- FACULTY requires staff_code and forbids USN.
- ADMIN forbids USN and staff_code.

### Laboratory

- **lab_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- lab_name — NOT NULL
- lab_code — NOT NULL, UNIQUE
- location — NOT NULL
- capacity — NOT NULL, capacity greater than zero
- description — nullable
- **department_id** — FK to Department.department_id, NOT NULL
- status — ENUM(ACTIVE, INACTIVE), NOT NULL
- created_at — NOT NULL

Candidate keys: lab_id, lab_code.

### Computer

- **computer_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- **lab_id** — FK to Laboratory.lab_id, NOT NULL
- asset_tag — NOT NULL, UNIQUE
- computer_number — NOT NULL
- specifications — nullable
- operating_system — nullable
- status — ENUM(AVAILABLE, MAINTENANCE, OUT_OF_SERVICE), NOT NULL
- created_at — NOT NULL

Candidate keys: computer_id, asset_tag, and the composite key (lab_id, computer_number).

### Time_Slot

- **slot_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- slot_name — NOT NULL
- start_time — NOT NULL
- end_time — NOT NULL
- description — nullable

Constraint: end_time must be greater than start_time.

### Lab_Schedule

- **schedule_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- **lab_id** — FK to Laboratory.lab_id, NOT NULL
- **slot_id** — FK to Time_Slot.slot_id, NOT NULL
- schedule_date — NOT NULL
- schedule_status — ENUM(ACTIVE, DISABLED), NOT NULL
- created_at — NOT NULL

Composite unique key: (lab_id, schedule_date, slot_id).

### Booking_Purpose

- **purpose_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- purpose_name — NOT NULL, UNIQUE
- description — nullable

Candidate keys: purpose_id, purpose_name.

### Booking

- **booking_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- **user_id** — FK to User.user_id, NOT NULL
- **schedule_id** — FK to Lab_Schedule.schedule_id, NOT NULL
- **purpose_id** — FK to Booking_Purpose.purpose_id, NOT NULL
- booking_status — ENUM(PENDING, APPROVED, REJECTED, CANCELLED), NOT NULL
- booked_at — NOT NULL
- cancellation_reason — nullable
- updated_at — NOT NULL

Composite unique key: (user_id, schedule_id, booking_status).

The database constraint is weaker than the application's duplicate-active-booking rule because PENDING and APPROVED are separate status values. Backend transactions perform the stronger duplicate check.

### Booking_Approval

- **approval_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- **booking_id** — FK to Booking.booking_id, NOT NULL, UNIQUE
- **faculty_id** — FK to User.user_id, NOT NULL
- decision — ENUM(APPROVED, REJECTED), NOT NULL
- remarks — nullable
- reviewed_at — NOT NULL

Candidate keys: approval_id and booking_id.

### Equipment

- **equipment_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- equipment_name — NOT NULL
- category — NOT NULL
- description — nullable
- created_at — NOT NULL

Candidate key: equipment_id.

### Lab_Equipment

- **lab_equipment_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- **lab_id** — FK to Laboratory.lab_id, NOT NULL
- **equipment_id** — FK to Equipment.equipment_id, NOT NULL
- quantity — NOT NULL, default 1
- equipment_condition — ENUM(GOOD, NEEDS_REPAIR, OUT_OF_SERVICE), NOT NULL
- created_at — NOT NULL

Composite unique key: (lab_id, equipment_id).

### Maintenance

- **maintenance_id** — PK, INT UNSIGNED, AUTO_INCREMENT
- **computer_id** — FK to Computer.computer_id, NOT NULL
- **reported_by** — FK to User.user_id, NOT NULL
- issue_description — NOT NULL
- reported_date — NOT NULL
- resolved_date — nullable
- maintenance_status — ENUM(REPORTED, IN_PROGRESS, RESOLVED, CLOSED), NOT NULL
- remarks — nullable

Candidate key: maintenance_id.

Constraint: resolved_date is null or at least equal to reported_date.

## Additional Attribute Classification

### Composite attributes

No composite attributes are stored in the implementation.

### Multivalued attributes

No multivalued attributes are stored in the implementation. Repeating values are represented by separate child rows, for example Maintenance and Lab_Equipment.

### Derived attributes

The following values are derived, not stored:

- Available capacity
- Active booking count
- Total booking count
- Laboratory utilization percentage
- Dashboard totals
- Booking status totals
- Department-wise booking totals
- Monthly booking totals

## B. Relationship Table

| Entity 1 | Relationship | Entity 2 | Cardinality | Participation | Identifying/Non-identifying |
|---|---|---|---|---|---|
| Department | contains | User | 1:0..M | Department partial; User optional | Non-identifying |
| Department | owns | Laboratory | 1:M | Department partial; Laboratory total | Non-identifying |
| Laboratory | contains | Computer | 1:M | Laboratory partial; Computer total | Non-identifying |
| Laboratory | has | Lab_Schedule | 1:M | Laboratory partial; Lab_Schedule total | Non-identifying |
| Time_Slot | defines | Lab_Schedule | 1:M | Time_Slot partial; Lab_Schedule total | Non-identifying |
| User | makes | Booking | 1:M | User partial; Booking total | Non-identifying |
| Lab_Schedule | receives | Booking | 1:M | Lab_Schedule partial; Booking total | Non-identifying |
| Booking_Purpose | categorizes | Booking | 1:M | Booking_Purpose partial; Booking total | Non-identifying |
| Booking | has | Booking_Approval | 1:0..1 | Booking partial; Booking_Approval total | Non-identifying |
| User | faculty decides | Booking_Approval | 1:M | User partial; Booking_Approval total | Non-identifying |
| Laboratory | has | Lab_Equipment | 1:M | Laboratory partial; Lab_Equipment total | Non-identifying |
| Equipment | is assigned through | Lab_Equipment | 1:M | Equipment partial; Lab_Equipment total | Non-identifying |
| Computer | receives | Maintenance | 1:M | Computer partial; Maintenance total | Non-identifying |
| User | reports | Maintenance | 1:M | User partial; Maintenance total | Non-identifying |

Participation is partial for parent entities because no minimum child count is enforced. It is mandatory for children whose foreign key is NOT NULL.

## C. Weak Entity Analysis

No weak entity exists in the actual implementation.

Lab_Equipment is an associative entity, not a weak entity.

Booking_Approval has its own approval_id and remains a regular independent entity.

Lab_Schedule has its own schedule_id.

Maintenance has its own maintenance_id.

No entity uses a parent primary key as part of a composite primary key.

## D. Many-to-Many Relationship Analysis

Laboratory and Equipment are in an actual M:N relationship.

It is resolved by Lab_Equipment.

Attributes stored by the associative entity:

- lab_equipment_id
- lab_id
- equipment_id
- quantity
- equipment_condition
- created_at

No other M:N relationship is directly implemented.

## E. Database Design Issues

1. The uq_active_booking unique key uses `(user_id, schedule_id, booking_status)`. It allows PENDING and APPROVED rows for the same user and schedule. The backend and Create_Booking procedure add the required duplicate-active check.
2. The database does not constrain Booking.user_id to Student role. Backend authorization restricts booking creation to STUDENT.
3. The database cannot enforce that Booking_Approval.faculty_id belongs to a FACULTY role through the foreign key alone. The trigger file and backend authorization provide that rule.
4. User.department_id is nullable; the role check does not require it for STUDENT or FACULTY.
5. The live TiDB deployment does not support the MySQL trigger/procedure syntax present in the repository scripts.
6. No migration framework or migration history table is used.
7. MySQL is the database intended by the repository schema, while TiDB is the live deployment fallback.

## F. Import-Ready ER Diagram Sources

The Mermaid source is supported by GitHub, VS Code and many documentation tools.

The dbdiagram.io source can be pasted directly into https://dbdiagram.io.

See `database/ER_DIAGRAM.md` for the Mermaid source and `database/ER_DIAGRAM.dbml` for the dbdiagram.io source.
