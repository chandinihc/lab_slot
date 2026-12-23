# LabSlot ER Diagram

For the complete verified entity, relationship and cardinality specification, see [ER_DIAGRAM_SPECIFICATION.md](../ER_DIAGRAM_SPECIFICATION.md).

```mermaid
erDiagram
  Department ||--o{ User : contains
  Department ||--o{ Laboratory : owns
  Laboratory ||--o{ Computer : contains
  Laboratory ||--o{ Lab_Schedule : has
  Time_Slot ||--o{ Lab_Schedule : defines
  User ||--o{ Booking : makes
  Lab_Schedule ||--o{ Booking : receives
  Booking_Purpose ||--o{ Booking : categorizes
  Booking o|--o| Booking_Approval : has
  User ||--o{ Booking_Approval : decides
  Laboratory ||--o{ Lab_Equipment : stocks
  Equipment ||--o{ Lab_Equipment : assigned_to
  Computer ||--o{ Maintenance : receives
  User ||--o{ Maintenance : reports

  Department {
    int department_id PK
    string department_name UK
    string department_code UK
    text description
    timestamp created_at
  }
  User {
    int user_id PK
    string name
    string email UK
    string password_hash
    enum role
    string USN UK
    string staff_code UK
    int department_id FK
    string phone
    enum account_status
  }
  Laboratory {
    int lab_id PK
    string lab_name
    string lab_code UK
    string location
    int capacity
    int department_id FK
    enum status
  }
  Computer {
    int computer_id PK
    int lab_id FK
    string asset_tag UK
    string computer_number
    string operating_system
    enum status
  }
  Time_Slot {
    int slot_id PK
    string slot_name
    time start_time
    time end_time
  }
  Lab_Schedule {
    int schedule_id PK
    int lab_id FK
    int slot_id FK
    date schedule_date
    enum schedule_status
  }
  Booking_Purpose {
    int purpose_id PK
    string purpose_name UK
    text description
  }
  Booking {
    int booking_id PK
    int user_id FK
    int schedule_id FK
    int purpose_id FK
    enum booking_status
  }
  Booking_Approval {
    int approval_id PK
    int booking_id FK UK
    int faculty_id FK
    enum decision
  }
  Equipment {
    int equipment_id PK
    string equipment_name
    string category
  }
  Lab_Equipment {
    int lab_equipment_id PK
    int lab_id FK
    int equipment_id FK
    int quantity
    enum equipment_condition
  }
  Maintenance {
    int maintenance_id PK
    int computer_id FK
    int reported_by FK
    text issue_description
    enum maintenance_status
  }
```
