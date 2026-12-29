export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  HOSPITAL_ADMIN: 'hospital_admin',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  NURSE: 'nurse',
  LAB_TECHNICIAN: 'lab_technician',
  PHARMACIST: 'pharmacist',
  BILLING_STAFF: 'billing_staff',
  PATIENT: 'patient',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const PERMISSIONS = {
  SETTINGS_MANAGE: 'settings:manage',
  ROLES_MANAGE: 'roles:manage',
  AUDIT_READ: 'audit:read',
  STAFF_MANAGE: 'staff:manage',
  CONTENT_MANAGE: 'content:manage',
  CONTENT_PUBLISH: 'content:publish',
  PATIENTS_REGISTER: 'patients:register',
  APPOINTMENTS_MANAGE: 'appointments:manage',
  QUEUE_MANAGE: 'queue:manage',
  CLINICAL_NOTES_READ: 'clinical_notes:read',
  CLINICAL_NOTES_WRITE: 'clinical_notes:write',
  VITALS_WRITE: 'vitals:write',
  PRESCRIPTIONS_WRITE: 'prescriptions:write',
  PRESCRIPTIONS_DISPENSE: 'prescriptions:dispense',
  LAB_PROCESS: 'lab:process',
  LAB_UPLOAD: 'lab:upload',
  LAB_VERIFY: 'lab:verify',
  LAB_READ: 'lab:read',
  PHARMACY_INVENTORY: 'pharmacy:inventory',
  BILLING_MANAGE: 'billing:manage',
  BILLING_REFUND: 'billing:refund',
  BEDS_MANAGE: 'beds:manage',
  SURGERY_MANAGE: 'surgery:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [ROLES.SUPER_ADMIN]: [
    PERMISSIONS.SETTINGS_MANAGE,
    PERMISSIONS.ROLES_MANAGE,
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.STAFF_MANAGE,
    PERMISSIONS.CONTENT_MANAGE,
    PERMISSIONS.CONTENT_PUBLISH,
    PERMISSIONS.APPOINTMENTS_MANAGE,
  ],
  [ROLES.HOSPITAL_ADMIN]: [
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.STAFF_MANAGE,
    PERMISSIONS.CONTENT_MANAGE,
    PERMISSIONS.CONTENT_PUBLISH,
    PERMISSIONS.PATIENTS_REGISTER,
    PERMISSIONS.APPOINTMENTS_MANAGE,
    PERMISSIONS.QUEUE_MANAGE,
  ],
  [ROLES.DOCTOR]: [
    PERMISSIONS.APPOINTMENTS_MANAGE,
    PERMISSIONS.QUEUE_MANAGE,
    PERMISSIONS.CLINICAL_NOTES_READ,
    PERMISSIONS.CLINICAL_NOTES_WRITE,
    PERMISSIONS.VITALS_WRITE,
    PERMISSIONS.PRESCRIPTIONS_WRITE,
    PERMISSIONS.LAB_READ,
    PERMISSIONS.SURGERY_MANAGE,
  ],
  [ROLES.RECEPTIONIST]: [
    PERMISSIONS.PATIENTS_REGISTER,
    PERMISSIONS.APPOINTMENTS_MANAGE,
    PERMISSIONS.QUEUE_MANAGE,
    PERMISSIONS.BEDS_MANAGE,
  ],
  [ROLES.NURSE]: [
    PERMISSIONS.VITALS_WRITE,
    PERMISSIONS.BEDS_MANAGE,
    PERMISSIONS.LAB_READ,
  ],
  [ROLES.LAB_TECHNICIAN]: [
    PERMISSIONS.LAB_PROCESS,
    PERMISSIONS.LAB_UPLOAD,
    PERMISSIONS.LAB_READ,
  ],
  [ROLES.PHARMACIST]: [
    PERMISSIONS.PRESCRIPTIONS_DISPENSE,
    PERMISSIONS.PHARMACY_INVENTORY,
  ],
  [ROLES.BILLING_STAFF]: [
    PERMISSIONS.BILLING_MANAGE,
    PERMISSIONS.BILLING_REFUND,
  ],
  [ROLES.PATIENT]: [
    PERMISSIONS.APPOINTMENTS_MANAGE,
    PERMISSIONS.CLINICAL_NOTES_READ,
    PERMISSIONS.LAB_READ,
  ],
};

// These roles hold permissions only over their own records or patients (see docs/permissions.md).
const OWN_RECORDS_ONLY: readonly Role[] = [ROLES.PATIENT, ROLES.DOCTOR];

export function roleManagesHospitalWide(role: Role, permission: Permission): boolean {
  return !OWN_RECORDS_ONLY.includes(role) && roleHasPermission(role, permission);
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
