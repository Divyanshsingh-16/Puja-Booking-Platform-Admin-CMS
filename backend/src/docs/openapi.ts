/**
 * Starter OpenAPI 3 document for the public and admin API.
 * Served at GET /api/v1/openapi.json with a Swagger UI at GET /api/v1/docs.
 */
export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Pandit Platform API',
    version: '1.0.0',
    description:
      'REST API for the bilingual Pandit Ji website, puja booking engine and admin CMS. ' +
      'All endpoints are prefixed with /api/v1. Protected endpoints use a JWT Bearer access token.',
  },
  servers: [{ url: '/api/v1', description: 'Current server' }],
  tags: [
    { name: 'System' },
    { name: 'Auth' },
    { name: 'Pujas' },
    { name: 'Calendar' },
    { name: 'Bookings' },
    { name: 'Payments' },
    { name: 'Content' },
    { name: 'Admin' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: { type: 'object', nullable: true },
            },
          },
        },
      },
      BilingualText: {
        type: 'object',
        properties: { en: { type: 'string' }, hi: { type: 'string' } },
      },
      Puja: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { $ref: '#/components/schemas/BilingualText' },
          slug: { type: 'string' },
          shortDescription: { $ref: '#/components/schemas/BilingualText' },
          durationMinutes: { type: 'integer' },
          price: { type: 'number', description: 'Amount in INR' },
          priceOnRequest: { type: 'boolean' },
          isPublished: { type: 'boolean' },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          bookingId: { type: 'string', example: 'PJ-2026-ABC123' },
          status: {
            type: 'string',
            enum: [
              'new',
              'pending_verification',
              'pending_payment',
              'confirmed',
              'completed',
              'rejected',
              'cancelled',
              'reschedule_requested',
              'refund_pending',
              'refunded',
            ],
          },
          paymentStatus: {
            type: 'string',
            enum: ['unpaid', 'advance_paid', 'paid', 'failed', 'refund_pending', 'refunded'],
          },
          amount: {
            type: 'object',
            properties: {
              totalAmount: { type: 'number' },
              advanceAmount: { type: 'number' },
              paidAmount: { type: 'number' },
              balanceAmount: { type: 'number' },
            },
          },
        },
      },
    },
    responses: {
      Unauthorized: {
        description: 'Authentication required',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      Forbidden: {
        description: 'Insufficient permissions',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      ValidationError: {
        description: 'Request validation failed',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
    },
  },
  security: [],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Service health',
        responses: { '200': { description: 'Service is running' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a customer account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  phone: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Account created with access token' },
          '409': { description: 'Email already registered' },
          '422': { $ref: '#/components/responses/ValidationError' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in (customer or admin)',
        description: 'Pass scope=admin to restrict the session to staff roles.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                  scope: { type: 'string', enum: ['customer', 'admin'] },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Access token and user; refresh cookie is set' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate the refresh token',
        description: 'Reads the httpOnly refresh cookie (or body token). Old refresh tokens are revoked.',
        responses: {
          '200': { description: 'New access token' },
          '401': { description: 'Refresh token missing, invalid or revoked' },
        },
      },
    },
    '/auth/logout': { post: { tags: ['Auth'], summary: 'Revoke the refresh token and clear the cookie', responses: { '200': { description: 'Signed out' } } } },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current user',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Current user' }, '401': { $ref: '#/components/responses/Unauthorized' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a password reset',
        description: 'Always returns a generic response. In non-production without email configured a devToken is returned.',
        responses: { '200': { description: 'Generic acknowledgement' } },
      },
    },
    '/auth/reset-password': {
      post: { tags: ['Auth'], summary: 'Reset a password with a token', responses: { '200': { description: 'Password updated' }, '400': { description: 'Invalid or expired token' } } },
    },
    '/pujas': {
      get: {
        tags: ['Pujas'],
        summary: 'List published pujas',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', maximum: 100 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Category slug' },
          { name: 'featured', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest', 'price_asc', 'price_desc', 'order'] } },
        ],
        responses: { '200': { description: 'Paginated pujas', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'array', items: { $ref: '#/components/schemas/Puja' } } } } } } } },
      },
      post: {
        tags: ['Pujas'],
        summary: 'Create a puja (admin)',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Created' }, '401': { $ref: '#/components/responses/Unauthorized' }, '403': { $ref: '#/components/responses/Forbidden' } },
      },
    },
    '/pujas/{slug}': {
      get: {
        tags: ['Pujas'],
        summary: 'Published puja by slug',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Puja' }, '404': { description: 'Not found' } },
      },
    },
    '/pujas/admin/all': {
      get: { tags: ['Pujas'], summary: 'List all pujas including drafts (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Paginated pujas' }, '403': { $ref: '#/components/responses/Forbidden' } } },
    },
    '/pujas/{id}': {
      patch: { tags: ['Pujas'], summary: 'Update a puja (admin)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Pujas'], summary: 'Archive a puja (admin)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Archived' }, '409': { description: 'Upcoming bookings exist' } } },
    },
    '/puja-categories': {
      get: { tags: ['Pujas'], summary: 'List active categories', responses: { '200': { description: 'Categories' } } },
      post: { tags: ['Pujas'], summary: 'Create a category (admin)', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } },
    },
    '/calendar': {
      get: {
        tags: ['Calendar'],
        summary: 'Published Muhurat calendar for a month',
        parameters: [
          { name: 'year', in: 'query', required: true, schema: { type: 'integer' } },
          { name: 'month', in: 'query', required: true, schema: { type: 'integer', minimum: 1, maximum: 12 } },
          { name: 'puja', in: 'query', schema: { type: 'string' }, description: 'Filter by puja id' },
        ],
        responses: { '200': { description: 'Calendar days with slots and statuses' }, '422': { $ref: '#/components/responses/ValidationError' } },
      },
    },
    '/muhurat': {
      post: { tags: ['Calendar'], summary: 'Create a Muhurat date (admin)', description: 'Panchang values are entered manually - never generated.', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' }, '409': { description: 'Date already exists' } } },
    },
    '/muhurat/{id}': {
      get: { tags: ['Calendar'], summary: 'Muhurat detail with time slots', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Muhurat' }, '404': { description: 'Not found' } } },
      patch: { tags: ['Calendar'], summary: 'Update a Muhurat date (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Calendar'], summary: 'Delete an unused Muhurat date (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Deleted' }, '409': { description: 'Bookings exist' } } },
    },
    '/muhurat/bulk-import': {
      post: { tags: ['Calendar'], summary: 'Bulk import Muhurat dates (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Import summary' } } },
    },
    '/muhurat/admin/all': {
      get: { tags: ['Calendar'], summary: 'List all Muhurat dates (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Paginated dates' } } },
    },
    '/time-slots': {
      get: { tags: ['Calendar'], summary: 'List time slots (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Slots' } } },
      post: { tags: ['Calendar'], summary: 'Create a time slot (admin)', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } },
    },
    '/bookings': {
      post: {
        tags: ['Bookings'],
        summary: 'Create a booking request (guest or customer)',
        description:
          'Atomically reserves capacity. Returns a booking that is NOT confirmed: it is pending payment or verification. Prices are always recomputed on the server.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['pujaId', 'muhuratDateId', 'timeSlotId', 'devotee', 'termsAccepted'],
                properties: {
                  pujaId: { type: 'string' },
                  muhuratDateId: { type: 'string' },
                  timeSlotId: { type: 'string' },
                  paymentMode: { type: 'string', enum: ['advance', 'full'] },
                  couponCode: { type: 'string' },
                  termsAccepted: { type: 'boolean', enum: [true] },
                  devotee: {
                    type: 'object',
                    required: ['name', 'email', 'phone'],
                    properties: {
                      name: { type: 'string' },
                      email: { type: 'string', format: 'email' },
                      phone: { type: 'string' },
                      country: { type: 'string' },
                      state: { type: 'string' },
                      city: { type: 'string' },
                      gotra: { type: 'string' },
                      numberOfDevotees: { type: 'integer', minimum: 1 },
                      requirements: { type: 'string' },
                      specialInstructions: { type: 'string' },
                      locale: { type: 'string', enum: ['en', 'hi'] },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Booking created (not confirmed)', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/Booking' } } } } } },
          '409': { description: 'Slot or date no longer available' },
          '422': { $ref: '#/components/responses/ValidationError' },
        },
      },
    },
    '/bookings/lookup': {
      post: {
        tags: ['Bookings'],
        summary: 'Guest lookup by booking ID and phone',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['bookingId', 'phone'], properties: { bookingId: { type: 'string' }, phone: { type: 'string' } } } } } },
        responses: { '200': { description: 'Public booking view' }, '404': { description: 'No match' } },
      },
    },
    '/bookings/my': {
      get: { tags: ['Bookings'], summary: 'My bookings', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Paginated bookings' }, '401': { $ref: '#/components/responses/Unauthorized' } } },
    },
    '/bookings/{id}/cancel-request': {
      post: { tags: ['Bookings'], summary: 'Request cancellation', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Request recorded' } } },
    },
    '/bookings/{id}/reschedule-request': {
      post: { tags: ['Bookings'], summary: 'Request reschedule', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Request recorded' } } },
    },
    '/bookings/admin/all': {
      get: { tags: ['Bookings'], summary: 'List bookings (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Paginated bookings' }, '403': { $ref: '#/components/responses/Forbidden' } } },
    },
    '/bookings/admin/{id}': {
      get: { tags: ['Bookings'], summary: 'Booking detail with history and payments (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Booking detail' } } },
    },
    '/bookings/admin/{id}/status': {
      patch: {
        tags: ['Bookings'],
        summary: 'Update booking status (admin)',
        description: 'Transitions are validated. Confirmation requires the advance payment when the gateway is enabled.',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['status'], properties: { status: { type: 'string' }, note: { type: 'string' } } } } } },
        responses: { '200': { description: 'Updated' }, '400': { description: 'Invalid transition or missing payment' } },
      },
    },
    '/payments/create-order': {
      post: {
        tags: ['Payments'],
        summary: 'Create a Razorpay order for a booking',
        description: 'Requires Razorpay credentials. Returns 503 PAYMENTS_DISABLED otherwise.',
        responses: { '201': { description: 'Order created' }, '503': { description: 'Gateway not configured' } },
      },
    },
    '/payments/verify': {
      post: {
        tags: ['Payments'],
        summary: 'Verify a Razorpay payment signature',
        description: 'Signature is verified server-side with HMAC-SHA256. Idempotent per order.',
        responses: { '200': { description: 'Verified' }, '400': { description: 'Verification failed' } },
      },
    },
    '/payments/webhook': {
      post: {
        tags: ['Payments'],
        summary: 'Razorpay webhook',
        description: 'Raw body, x-razorpay-signature verified, idempotent by event ID. Not for browser use.',
        responses: { '200': { description: 'Processed or duplicate' }, '401': { description: 'Invalid signature' } },
      },
    },
    '/settings/public': {
      get: { tags: ['Content'], summary: 'Safe public website settings', responses: { '200': { description: 'Business, announcement, booking and integration flags' } } },
    },
    '/settings': {
      get: { tags: ['Admin'], summary: 'Full settings (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Settings' } } },
      put: { tags: ['Admin'], summary: 'Update settings (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Saved' } } },
    },
    '/reports/dashboard': {
      get: { tags: ['Admin'], summary: 'Dashboard metrics, charts and recent activity (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Report' }, '403': { $ref: '#/components/responses/Forbidden' } } },
    },
    '/admin-users': {
      get: { tags: ['Admin'], summary: 'List staff users (admin)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Users' } } },
      post: { tags: ['Admin'], summary: 'Create a staff user (admin)', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } },
    },
  },
} as const;
