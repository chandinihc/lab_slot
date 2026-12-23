# LabSlot Application Workflow

## Student
1. Register as a student or sign in.
2. Open **Book Laboratory**.
3. Filter laboratories and select a date.
4. Review available schedules.
5. Select purpose and submit.
6. Track PENDING, APPROVED, REJECTED or CANCELLED state.
7. Cancel eligible pending or approved bookings before the session starts.

## Faculty
1. Sign in with a faculty account.
2. Open **Faculty Approvals**.
3. Review USN, department, lab, schedule and purpose.
4. Approve or reject once, with remarks.
5. The backend updates booking and approval consistently in one transaction.

## Administrator
1. Manage departments, laboratories, computers and schedules.
2. Create faculty accounts.
3. Assign equipment and record maintenance.
4. Activate or deactivate accounts.
5. Export and review reports.

## Booking transaction
The API obtains a row-level lock on the selected schedule, verifies the lab and schedule are active, rejects past sessions, checks duplicate active bookings and counts PENDING plus APPROVED bookings against laboratory capacity. The transaction commits only if all checks pass.
