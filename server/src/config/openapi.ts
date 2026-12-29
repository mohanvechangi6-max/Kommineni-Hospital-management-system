export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Kommineni Super Speciality Hospital API',
    version: '1.0.0',
    description:
      'Versioned REST API for Kommineni Super Speciality Hospital (Phase 1: public content and contact enquiry endpoints). Served outside production only.',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  paths: {
    '/public/homepage': {
      get: {
        summary: 'Get aggregated homepage content',
        responses: {
          '200': { description: 'Homepage data envelope with settings, departments, doctors, facilities, packages, articles, and testimonials.' },
        },
      },
    },
    '/public/settings': {
      get: {
        summary: 'Get hospital settings and honest integration status',
        responses: { '200': { description: 'HospitalSettings envelope.' } },
      },
    },
    '/public/departments': {
      get: {
        summary: 'List published departments with pagination and search',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 12 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['order_asc', 'order_desc', 'newest', 'oldest'] } },
        ],
        responses: { '200': { description: 'Paginated departments list.' } },
      },
    },
    '/public/doctors': {
      get: {
        summary: 'List published doctors with optional department filter and search',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 12 } },
          { name: 'department', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Paginated doctors list.' } },
      },
    },
    '/public/facilities': {
      get: {
        summary: 'List published hospital facilities',
        responses: { '200': { description: 'Paginated facilities list.' } },
      },
    },
    '/public/packages': {
      get: {
        summary: 'List published preventive health packages (prices in integer paise)',
        responses: { '200': { description: 'Paginated health packages list.' } },
      },
    },
    '/public/articles': {
      get: {
        summary: 'List published patient health articles',
        responses: { '200': { description: 'Paginated health articles list.' } },
      },
    },
    '/public/articles/{slug}': { get: { summary: 'Read one published health article', responses: { '200': { description: 'Article with its full text.' }, '404': { description: 'Not published.' } } } },
    '/public/queue': { get: { summary: "Today's outpatient queue: token numbers and counts only, never patient details", responses: { '200': { description: 'Queue per doctor.' } } } },
    '/public/testimonials': {
      get: {
        summary: 'List moderation-approved, patient-consented testimonials',
        responses: { '200': { description: 'Paginated testimonials list.' } },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Create a patient account and start a session (HttpOnly cookie)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fullName', 'phone', 'password', 'consentAcknowledged'],
                properties: {
                  fullName: { type: 'string', minLength: 2, maxLength: 120 },
                  phone: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8, maxLength: 128 },
                  preferredLanguage: { type: 'string', enum: ['en', 'te'] },
                  consentAcknowledged: { type: 'boolean', const: true },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Account created and signed in.' },
          '400': { description: 'Validation error with per-field messages.' },
          '409': { description: 'PHONE_TAKEN or EMAIL_TAKEN.' },
          '429': { description: 'Rate limit exceeded.' },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Sign in with mobile number or email and password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier', 'password'],
                properties: { identifier: { type: 'string' }, password: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Signed in; session cookie set.' },
          '401': { description: 'INVALID_CREDENTIALS.' },
          '403': { description: 'ACCOUNT_DISABLED.' },
          '429': { description: 'Too many failed attempts.' },
        },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get the signed-in user, or null',
        responses: { '200': { description: 'Envelope with user or null.' } },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'End the current session',
        responses: { '200': { description: 'Session deleted and cookie cleared.' } },
      },
    },
    '/public/doctors/{id}/calendar': {
      get: { summary: 'Free slot count for each bookable day', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/public/doctors/{id}/slots': {
      get: { summary: 'Slots for one date (query: date)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/appointments': {
      post: { summary: 'Book an appointment (signed in; 409 SLOT_TAKEN when the time has gone)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/appointments/mine': {
      get: { summary: 'Appointments of the signed-in account', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/appointments/{id}/cancel': {
      post: { summary: 'Cancel own appointment', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/appointments/{id}/reschedule': {
      post: { summary: 'Move an appointment (owner or desk)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/appointments/{id}/checkout': {
      get: { summary: 'Razorpay details for an unpaid booking', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/appointments/{id}/verify-payment': {
      post: { summary: 'Verify a Razorpay payment', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/appointments/{id}/slip.pdf': {
      get: { summary: 'PDF slip', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/webhooks/razorpay': {
      post: { summary: 'Signed Razorpay webhook', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/notifications': {
      get: { summary: 'Latest notifications', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/doctor/appointments': {
      get: { summary: 'Appointments of the linked doctor', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/doctor/schedule': {
      put: { summary: 'Change own schedule', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/appointments': {
      get: { summary: 'Search and filter appointments (desk roles)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/appointments/{id}/status': {
      patch: { summary: 'Approve, reject, check in, cancel (desk roles)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/appointments/{id}/payment': {
      patch: { summary: 'Record a counter payment or refund', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/schedules/{id}': {
      put: { summary: 'Change a doctor schedule (desk roles)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/staff/{id}': {
      put: { summary: 'Change a role (staff:manage)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/documents': {
      get: { summary: "List the signed-in patient's own medical documents", responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/documents/{id}': {
      get: { summary: 'Download a document (its patient or treating doctor only)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/reminders': {
      get: { summary: 'List own medicine reminders', responses: { '200': { description: 'Success envelope.' } } },
      post: { summary: 'Add a medicine reminder', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/reminders/{id}': {
      delete: { summary: 'Remove a medicine reminder', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/requests': {
      get: { summary: 'List own requests', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/requests/second-opinion': {
      post: { summary: 'Ask for a second opinion', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/requests/blood': {
      post: { summary: 'Ask for blood', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/donor': {
      get: { summary: 'Own donor registration', responses: { '200': { description: 'Success envelope.' } } },
      put: { summary: 'Register or update as a blood donor', responses: { '200': { description: 'Success envelope.' } } },
      delete: { summary: 'Leave the donor list', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/me/appointments/{id}/feedback': {
      post: { summary: 'Send feedback for a completed visit; hidden until approved', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/doctor/appointments/{id}/plan': {
      patch: { summary: 'Set tests, follow-up date and video link (assigned doctor)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/doctor/appointments/{id}/documents': {
      get: { summary: 'List documents of a visit (assigned doctor)', responses: { '200': { description: 'Success envelope.' } } },
      post: { summary: 'Add a PDF, JPG or PNG document (assigned doctor)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/doctor/documents/{id}': {
      delete: { summary: 'Remove a document (assigned doctor)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/requests': {
      get: { summary: 'List patient requests (desk roles)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/requests/{id}': {
      patch: { summary: 'Change a request status (desk roles)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/admin/donors': {
      get: { summary: 'List blood donors with contact numbers (desk roles)', responses: { '200': { description: 'Success envelope.' } } },
    },
    '/contact': {
      post: {
        summary: 'Submit a contact enquiry (validated, persisted to MongoDB, rate-limited)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fullName', 'phone', 'subject', 'message', 'consentAcknowledged'],
                properties: {
                  fullName: { type: 'string', minLength: 2, maxLength: 120 },
                  phone: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  subject: { type: 'string', minLength: 2, maxLength: 150 },
                  message: { type: 'string', minLength: 10, maxLength: 2000 },
                  preferredLanguage: { type: 'string', enum: ['en', 'te'] },
                  consentAcknowledged: { type: 'boolean', const: true },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Enquiry recorded with atomic referenceId.' },
          '400': { description: 'Validation error with per-field messages.' },
          '429': { description: 'Rate limit exceeded.' },
        },
      },
    },
  },
};
