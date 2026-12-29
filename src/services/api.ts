export interface LocalizedText {
  en: string;
  te: string;
}

export interface NullableLocalizedText {
  en: string | null;
  te: string | null;
}

export interface HospitalSettingsDto {
  key: string;
  hospitalName: LocalizedText;
  address: NullableLocalizedText | null;
  receptionPhone: string | null;
  emergencyPhone: string | null;
  nationalEmergencyNumber: string;
  email: string | null;
  opdHours: NullableLocalizedText | null;
  emergencyHours: NullableLocalizedText | null;
  infrastructure: NullableLocalizedText | null;
  capabilities: LocalizedText[];
  admissionInfo: NullableLocalizedText | null;
  dischargeInfo: NullableLocalizedText | null;
  visitingHours: NullableLocalizedText | null;
  insuranceInfo: NullableLocalizedText | null;
  billingInfo: NullableLocalizedText | null;
  patientGuidelines: NullableLocalizedText | null;
  ambulancePhone: string | null;
  emergencyInstructions: LocalizedText[];
  insurers: LocalizedText[];
  whatsappPhone: string | null;
  virtualTourUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  youtubeUrl: string | null;
  linkedinUrl: string | null;
  mapEmbedUrl: string | null;
  mapDirectionsUrl: string | null;
  aboutOverview: LocalizedText;
  mission: LocalizedText;
  vision: LocalizedText;
  careApproach: LocalizedText;
  isDemo: boolean;
  isProduction: boolean;
  servicesStatus: {
    onlineBookingOpen: boolean;
    patientPortalOpen: boolean;
    liveQueueOpen: boolean;
    digitalReportsOpen: boolean;
    emailConfigured: boolean;
    smsConfigured: boolean;
    paymentsConfigured: boolean;
  };
}

export const DEPARTMENT_CATEGORIES = ['medical', 'surgical', 'women_children', 'critical', 'diagnostics'] as const;
export type DepartmentCategory = (typeof DEPARTMENT_CATEGORIES)[number];

export interface PhotoDto {
  src: string;
  srcSmall: string;
  alt: LocalizedText;
  /** False for stock photographs, which must be labelled as illustrative. */
  isHospital: boolean;
  credit: string | null;
  license: string | null;
  licenseUrl: string | null;
  sourceUrl: string | null;
}

export interface DepartmentDto {
  _id: string;
  slug: string;
  code: string;
  name: LocalizedText;
  shortDescription: LocalizedText;
  overview: LocalizedText;
  category: DepartmentCategory;
  clinicalFocus: LocalizedText[];
  photo: PhotoDto | null;
  displayOrder: number;
  status: 'draft' | 'published';
  isDemo: boolean;
}

export interface DoctorDto {
  _id: string;
  slug: string;
  name: LocalizedText;
  department: {
    _id: string;
    slug: string;
    name: LocalizedText;
    code: string;
    isDemo: boolean;
  } | null;
  designation: LocalizedText;
  qualifications: string[];
  languagesSpoken: string[];
  consultationSchedule: LocalizedText;
  bio: LocalizedText;
  consultationFeePaise: number | null;
  experienceYears?: number | null;
  photo: PhotoDto | null;
  /** Null when the hospital has not opened online booking for this doctor. */
  booking: { consultationTypes: ConsultationType[]; requiresApproval: boolean } | null;
  isDemo: boolean;
}

export interface FacilityDto {
  _id: string;
  slug: string;
  name: LocalizedText;
  category: LocalizedText;
  summary: LocalizedText;
  highlights: LocalizedText[];
  photo: PhotoDto | null;
  isDemo: boolean;
}

export const HEALTH_CONCERNS = ['general', 'heart', 'diabetes', 'women', 'bones', 'kidney', 'liver', 'thyroid', 'cancer'] as const;

export interface HealthPackageDto {
  _id: string;
  slug: string;
  name: LocalizedText;
  audience: LocalizedText;
  summary: LocalizedText;
  pricePaise: number | null;
  fastingRequired: boolean;
  estimatedDuration: LocalizedText;
  includedTests: LocalizedText[];
  /** Set by the medical team; empty means the finder never suggests this package. */
  concerns: string[];
  minAge: number | null;
  maxAge: number | null;
  isDemo: boolean;
}

export interface ArticleDto {
  _id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  category: LocalizedText;
  authorLabel: LocalizedText;
  /** Sent only when one article is opened. */
  body?: LocalizedText | null;
  videoUrl?: string | null;
  photo: PhotoDto | null;
  readingMinutes: number;
  publishedAt: string;
  isDemo: boolean;
}

export interface TestimonialDto {
  _id: string;
  patientDisplayName: LocalizedText;
  departmentLabel: LocalizedText;
  quote: LocalizedText;
  patientConsentGiven: boolean;
  isDemo: boolean;
}

export interface GalleryItemDto {
  _id: string;
  name: LocalizedText;
  category: 'building' | 'reception' | 'waiting' | 'consultation' | 'rooms' | 'diagnostics' | 'equipment' | 'infrastructure';
  photo: PhotoDto;
}

export interface HospitalEventDto {
  _id: string;
  slug: string;
  name: LocalizedText;
  type: 'camp' | 'awareness' | 'vaccination';
  date: string;
  timing: LocalizedText;
  location: LocalizedText;
  summary: LocalizedText;
  isFree: boolean;
  isDemo: boolean;
}

export interface HealthTipDto {
  title: LocalizedText;
  body: LocalizedText;
  reviewedBy: LocalizedText;
  isDemo: boolean;
}

export type QueueStatus = 'in_consultation' | 'waiting' | 'open' | 'closed' | 'on_leave';

export interface QueueDto {
  date: string;
  updatedAt: string;
  queues: {
    doctorId: string;
    doctorSlug: string;
    doctorName: LocalizedText;
    departmentName: LocalizedText | null;
    departmentSlug?: string;
    status: QueueStatus;
    currentToken: number | null;
    waiting: number;
    estimatedWaitMinutes: number | null;
  }[];
}

export interface HomepageAggregateDto {
  settings: HospitalSettingsDto;
  departments: DepartmentDto[];
  draftDepartmentTemplatesCount: number;
  doctors: DoctorDto[];
  facilities: FacilityDto[];
  healthPackages: HealthPackageDto[];
  articles: ArticleDto[];
  testimonials: TestimonialDto[];
  gallery: GalleryItemDto[];
  events: HospitalEventDto[];
  tip: HealthTipDto | null;
}

export interface ContactPayload {
  fullName: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  preferredLanguage: 'en';
  consentAcknowledged: true;
}

export interface ContactResponseDto {
  id: string;
  referenceId: string;
  status: string;
  notificationStatus: 'sent' | 'email_not_configured' | 'failed';
  createdAt: string;
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok || !payload?.success) {
    throw new ApiClientError(
      res.status,
      payload?.error?.code ?? 'REQUEST_FAILED',
      payload?.error?.message ?? 'Request failed',
      payload?.error?.fields
    );
  }

  return payload.data as T;
}

export function fetchHomepageData(): Promise<HomepageAggregateDto> {
  return apiFetch<HomepageAggregateDto>('/api/v1/public/homepage');
}

export function fetchArticle(slug: string): Promise<ArticleDto> {
  return apiFetch(`/api/v1/public/articles/${encodeURIComponent(slug)}`);
}

export function fetchQueue(): Promise<QueueDto> {
  return apiFetch('/api/v1/public/queue');
}

export function submitContactEnquiry(body: ContactPayload): Promise<ContactResponseDto> {
  return apiFetch<ContactResponseDto>('/api/v1/contact', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export interface AuthUserDto {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: string;
  adminAreas: { desk: boolean; content: boolean; staff: boolean; settings: boolean };
  /** Opens only for the signed-in person. */
  photoUrl: string | null;
  createdAt: string;
}

export interface RegisterPayload {
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  preferredLanguage: 'en';
  consentAcknowledged: true;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export async function fetchCurrentUser(): Promise<AuthUserDto | null> {
  return (await apiFetch<{ user: AuthUserDto | null }>('/api/v1/auth/me')).user;
}

export async function registerUser(body: RegisterPayload): Promise<AuthUserDto> {
  const data = await apiFetch<{ user: AuthUserDto }>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return data.user;
}

export async function loginUser(body: LoginPayload): Promise<AuthUserDto> {
  const data = await apiFetch<{ user: AuthUserDto }>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return data.user;
}

export async function logoutUser(): Promise<void> {
  await apiFetch('/api/v1/auth/logout', { method: 'POST' });
}

export const PROFILE_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function saveProfilePhoto(file: File): Promise<AuthUserDto> {
  // Checked here first, so a very large photo gets a clear message at once.
  if (!PROFILE_PHOTO_TYPES.includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new ApiClientError(400, 'INVALID_FILE', 'Unsupported photo');
  }
  const data = await apiFetch<{ user: AuthUserDto }>('/api/v1/me/photo', {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  return data.user;
}

export async function removeProfilePhoto(): Promise<AuthUserDto> {
  return (await apiFetch<{ user: AuthUserDto }>('/api/v1/me/photo', { method: 'DELETE' })).user;
}

export type ConsultationType = 'in_person' | 'phone' | 'video';
export type AppointmentStatus =
  | 'pending_payment'
  | 'requested'
  | 'confirmed'
  | 'checked_in'
  | 'in_consultation'
  | 'completed'
  | 'no_show'
  | 'rejected'
  | 'cancelled'
  | 'expired';
export type PaymentMethod = 'at_hospital' | 'online';
export type PaymentStatus = 'not_required' | 'due_at_hospital' | 'pending' | 'paid' | 'refund_due' | 'refunded';

export interface PatientDetails {
  fullName: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string | null;
  type: 'new' | 'existing';
}

export interface AppointmentDto {
  _id: string;
  referenceId: string;
  doctor: {
    _id: string;
    name: LocalizedText;
    designation: LocalizedText;
    department: { name: LocalizedText } | null;
  } | null;
  patient: PatientDetails;
  consultationType: ConsultationType;
  reason: string;
  date: string;
  time: string;
  /** Queue number, given at check-in. */
  tokenNumber: number | null;
  status: AppointmentStatus;
  statusNote: string;
  tests: 'none' | 'ordered' | 'done';
  followUpDate: string | null;
  /** For the patient and the doctor only; the desk never receives it. */
  meetingUrl?: string | null;
  /** The next three are sent only in the patient's own list. */
  hasFeedback?: boolean;
  patientsAhead?: number | null;
  slotMinutes?: number;
  payment: { method: PaymentMethod; status: PaymentStatus; amountPaise: number | null };
  holdExpiresAt: string | null;
  hasReport: boolean;
  canCancel: boolean;
  canReschedule: boolean;
  createdAt: string;
}

export interface CheckoutDto {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
}

export interface SlotDto {
  time: string;
  available: boolean;
}

export interface BookingPayload {
  doctorId: string;
  date: string;
  time: string;
  consultationType: ConsultationType;
  reason: string;
  patient: PatientDetails;
  paymentMethod: PaymentMethod;
  consentAcknowledged: true;
}

export function fetchCalendar(doctorId: string): Promise<{ date: string; free: number }[]> {
  return apiFetch(`/api/v1/public/doctors/${doctorId}/calendar`);
}

export function fetchSlots(doctorId: string, date: string): Promise<SlotDto[]> {
  return apiFetch(`/api/v1/public/doctors/${doctorId}/slots?date=${date}`);
}

export function bookAppointment(
  body: BookingPayload
): Promise<{ appointment: AppointmentDto; checkout: CheckoutDto | null }> {
  return apiFetch('/api/v1/appointments', { method: 'POST', body: JSON.stringify(body) });
}

export function fetchMyAppointments(): Promise<AppointmentDto[]> {
  return apiFetch('/api/v1/appointments/mine');
}

export function cancelAppointment(id: string): Promise<AppointmentDto> {
  return apiFetch(`/api/v1/appointments/${id}/cancel`, { method: 'POST' });
}

export function rescheduleAppointment(id: string, date: string, time: string): Promise<AppointmentDto> {
  return apiFetch(`/api/v1/appointments/${id}/reschedule`, { method: 'POST', body: JSON.stringify({ date, time }) });
}

export function fetchCheckout(id: string): Promise<CheckoutDto> {
  return apiFetch(`/api/v1/appointments/${id}/checkout`);
}

export function verifyPayment(id: string, proof: unknown): Promise<AppointmentDto> {
  return apiFetch(`/api/v1/appointments/${id}/verify-payment`, { method: 'POST', body: JSON.stringify(proof) });
}

export function uploadReport(id: string, file: File): Promise<{ hasReport: true }> {
  return apiFetch(`/api/v1/appointments/${id}/report`, {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
  });
}

export const slipUrl = (id: string) => `/api/v1/appointments/${id}/slip.pdf`;
export const reportUrl = (id: string) => `/api/v1/appointments/${id}/report`;

export const documentUrl = (id: string) => `/api/v1/me/documents/${id}`;

export const DOCUMENT_KINDS = ['prescription', 'lab_report', 'discharge_summary'] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];
export interface PatientDocumentDto {
  _id: string;
  kind: DocumentKind;
  title: string;
  createdAt: string;
  visitDate: string | null;
  patientName: string | null;
  doctorName: LocalizedText | null;
}

export interface ReminderDto {
  _id: string;
  medicine: string;
  note: string;
  times: string[];
  startDate: string;
  endDate: string;
}

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export interface ServiceRequestDto {
  _id: string;
  referenceId: string;
  type: 'second_opinion' | 'blood';
  department: { name: LocalizedText } | null;
  bloodGroup: string | null;
  units: number | null;
  neededBy: string | null;
  details: string;
  status: 'received' | 'in_review' | 'closed';
  createdAt: string;
  /** Desk only. */
  user?: { fullName: string; phone: string } | null;
}

export interface DonorDto {
  _id?: string;
  bloodGroup: string;
  area: string;
  lastDonationDate: string | null;
  /** Desk only. */
  user?: { fullName: string; phone: string } | null;
}

export interface NotificationDto {
  _id: string;
  type: 'booked' | 'requested' | 'rescheduled' | 'cancelled' | 'status_changed' | 'refund_due' | 'document' | 'follow_up' | 'medicine';
  /** What to take, for medicine reminders. */
  text?: string;
  referenceId: string;
  patientName: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  readAt: string | null;
}

export function fetchNotifications(): Promise<{ items: NotificationDto[]; unread: number }> {
  return apiFetch('/api/v1/notifications');
}

export function markNotificationsRead(): Promise<{ unread: number }> {
  return apiFetch('/api/v1/notifications/read', { method: 'POST' });
}

export interface AppointmentPage {
  items: AppointmentDto[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ScheduleDto {
  days: number[];
  sessions: { start: string; end: string }[];
  slotMinutes: number;
  leaveDates: string[];
  consultationTypes: ConsultationType[];
  requiresApproval: boolean;
}

export interface DoctorScheduleDto {
  doctor: {
    _id: string;
    name: LocalizedText;
    status: 'draft' | 'published';
    department: { _id: string; name: LocalizedText } | null;
  };
  schedule: ScheduleDto | null;
}

export interface StaffDto {
  _id: string;
  fullName: string;
  phone: string;
  role: string;
  doctor: { _id: string; name: LocalizedText } | null;
}

export interface EnquiryDto {
  _id: string;
  referenceId: string;
  fullName: string;
  phone: string;
  email: string | null;
  subject: string;
  message: string;
  status: 'received' | 'in_review' | 'responded';
  createdAt: string;
}

export function adminGet<T>(path: string): Promise<T> {
  return apiFetch<T>(`/api/v1/admin/${path}`);
}

export function adminSend<T>(method: 'POST' | 'PUT' | 'PATCH', path: string, body: unknown): Promise<T> {
  return apiFetch<T>(`/api/v1/admin/${path}`, { method, body: JSON.stringify(body) });
}
