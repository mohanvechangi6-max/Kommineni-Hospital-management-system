# Roles & Permissions Matrix — Kommineni Super Speciality Hospital

All permissions are defined centrally as `resource:action` strings in `server/src/config/permissions.ts` and enforced on the server alongside record ownership or clinical assignment checks.

## Roles
1. `super_admin` — Super Admin
2. `hospital_admin` — Hospital Admin
3. `doctor` — Doctor
4. `receptionist` — Receptionist
5. `nurse` — Nurse
6. `lab_technician` — Lab Technician
7. `pharmacist` — Pharmacist
8. `billing_staff` — Billing Staff
9. `patient` — Patient

## Core Access Matrix

| Permission (`resource:action`) | Super Admin | Hospital Admin | Doctor | Receptionist | Nurse | Lab Tech | Pharmacist | Billing | Patient |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `settings:manage` | Yes | No | No | No | No | No | No | No | No |
| `roles:manage` | Yes | No | No | No | No | No | No | No | No |
| `audit:read` | Yes | Summary | No | No | No | No | No | No | No |
| `staff:manage` | Yes | Below own role | No | No | No | No | No | No | No |
| `content:manage` | Yes | Yes | No | No | No | No | No | No | No |
| `content:publish` | Yes | Yes | No | No | No | No | No | No | No |
| `patients:register` | No | Yes | No | Yes | No | No | No | No | Self |
| `appointments:manage` | Yes | Yes | Own schedule | Yes | View ward | No | No | View | Own only |
| `queue:manage` | No | Yes | Own queue | Yes | View | No | No | No | Own token |
| `clinical_notes:read` | Break-glass only | Break-glass only | Assigned only | No | Assigned ward (nursing) | No | No | No | Own published |
| `clinical_notes:write` | No | No | Assigned only | No | No | No | No | No | No |
| `vitals:write` | No | No | Assigned only | No | Assigned ward | No | No | No | No |
| `prescriptions:write` | No | No | Assigned only | No | No | No | No | No | No |
| `prescriptions:dispense` | No | No | No | No | No | No | Yes | No | No |
| `lab:process` | No | No | Order only | No | No | Yes | No | No | No |
| `lab:upload` | No | No | No | No | No | Yes | No | No | No |
| `lab:verify` | No | No | Pathologist/Auth | No | No | Separate verifier | No | No | No |
| `lab:read` | No | No | Assigned only | No | Assigned ward | Processing | No | No | Own published |
| `pharmacy:inventory` | No | View | No | No | No | No | Yes | No | No |
| `billing:manage` | View | Reports | No | No | No | No | Dispense bill | Yes | Own receipts |
| `billing:refund` | Approve | Approve | No | No | No | No | No | Yes | No |
| `beds:manage` | No | View | Admit order | Admit/assign | Assigned ward status | No | No | No | No |
| `surgery:manage` | No | View | Assigned team | Schedule | Prep/recovery | No | No | No | Own schedule |

## Non-Negotiable Enforcement Rules
- **Hospital-wide screens**: `/api/v1/admin` uses `roleManagesHospitalWide`, which always refuses `patient` and `doctor`, because their permissions cover only their own records.
- **Appointments**: the desk sees all appointments but cannot open medical reports; only the patient's account and the assigned doctor can. A doctor login sees only appointments of the doctor profile it is linked to. Only `staff:manage` roles can record a refund.
- **Health locker**: prescriptions, lab reports and discharge summaries are added and removed only by the doctor assigned to the visit, and opened only by that doctor and the patient's own account. Desk and admin roles get 404. Files are always sent as downloads.
- **Video links**: shown to the patient and the assigned doctor only, never to the desk.
- **Requests and blood donors**: donor and requester phone numbers are visible to desk roles only.
- **Staff roles**: nobody can change their own role, `super_admin` is granted only by the `set-role` command, and `hospital_admin` only by a `super_admin`.
- **Ownership & Assignment**: Permission alone is insufficient. Doctors may only read/write clinical records for patients assigned via an active appointment, admission, or surgery. Patients may only access their own published records.
- **Separation of Duties (Lab)**: The user verifying a lab report (`lab:verify`) must never be the same user who uploaded the report.
- **Break-Glass Access**: Emergency access to clinical records by non-assigned personnel requires an explicit typed reason, expires automatically, triggers an admin notification, and writes an immutable `AuditLog` entry.
