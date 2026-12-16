import { z } from 'zod';

export const STATUSES = ['published', 'hidden'];
const statusSchema = z.enum(STATUSES);

const text = (label, min = 1, max = 255) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .min(min, min <= 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be ${max} characters or fewer`);

const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, `This field must be ${max} characters or fewer`)
    .optional()
    .default('');

const httpOrPath = (label) =>
  z
    .string()
    .trim()
    .max(2048, `${label} is too long`)
    .refine(
      (value) => value === '' || value.startsWith('/') || /^https?:\/\/[^\s]+$/i.test(value),
      `${label} must be a full http(s) URL or a path starting with /`,
    );

const assetUrl = (label) => httpOrPath(label).optional().default('');

const linkUrl = (label) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(2048, `${label} is too long`)
    .refine(
      (value) =>
        value.startsWith('/') ||
        value.startsWith('#') ||
        /^https?:\/\/[^\s]+$/i.test(value) ||
        /^mailto:[^\s]+$/i.test(value) ||
        /^tel:[+0-9()\-\s]+$/i.test(value),
      `${label} must be a page path, section link, http(s) URL, mailto: or tel: link`,
    );

const assetOrLink = (label) =>
  z
    .string()
    .trim()
    .max(2048, `${label} is too long`)
    .refine(
      (value) =>
        value === '' ||
        value.startsWith('/') ||
        value.startsWith('#') ||
        /^https?:\/\/[^\s]+$/i.test(value) ||
        /^mailto:[^\s]+$/i.test(value) ||
        /^tel:[+0-9()\-\s]+$/i.test(value),
      `${label} must be a page path, section link, http(s) URL, mailto: or tel: link`,
    );

const sortOrder = z.coerce
  .number({ invalid_type_error: 'Display order must be a number' })
  .int('Display order must be a whole number')
  .min(0, 'Display order cannot be negative')
  .max(99999, 'Display order is too large')
  .optional();

const isoDateTime = (label) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), `${label} must be a valid date and time`)
    .transform((value) => new Date(value).toISOString());

const optionalIsoDateTime = (label) =>
  z
    .union([z.literal(''), z.null(), z.string()])
    .optional()
    .transform((value) => (value === '' || value === null || value === undefined ? null : value))
    .refine((value) => value === null || !Number.isNaN(Date.parse(value)), `${label} must be a valid date and time`)
    .transform((value) => (value === null ? null : new Date(value).toISOString()));

const optionalDate = (label) =>
  z
    .union([z.literal(''), z.null(), z.string()])
    .optional()
    .transform((value) => (value === '' || value === null || value === undefined ? null : value))
    .refine((value) => value === null || /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), `${label} must be a valid date (YYYY-MM-DD)`)
    .transform((value) => value || null);

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

/* ----------------------------- Singletons ----------------------------- */

export const siteSettingsSchema = z.object({
  clinic_name: text('Clinic name', 2, 160),
  clinic_name_hi: optionalText(200),
  location_line: optionalText(200),
  logo_url: assetUrl('Logo URL'),
});

export const heroSchema = z.object({
  headline: text('Headline', 3, 180),
  description: text('Hero description', 3, 1500),
  image_url: assetUrl('Hero image URL'),
  primary_cta_label: optionalText(60),
  primary_cta_url: assetOrLink('Primary button link'),
  secondary_cta_label: optionalText(60),
  secondary_cta_url: assetOrLink('Secondary button link'),
  stats: z
    .array(
      z.object({
        value: text('Stat value', 1, 20),
        label: text('Stat label', 1, 80),
      }),
    )
    .max(6, 'Add no more than 6 statistics')
    .optional()
    .default([]),
  focus_title: optionalText(180),
  focus_description: optionalText(1500),
  focus_areas: z
    .array(z.string().trim().min(1, 'Focus area cannot be empty').max(100, 'Focus area is too long'))
    .max(40, 'Add no more than 40 focus areas')
    .optional()
    .default([]),
});

export const aboutSchema = z.object({
  heading: text('Heading', 2, 180),
  introduction: text('Introduction', 10, 5000),
  therapy_heading: text('Therapy heading', 2, 180),
  therapy_description: text('Therapy description', 10, 6000),
  therapy_image_url: assetUrl('Therapy image URL'),
  clinic_details: text('Clinic details', 10, 6000),
  image_url: assetUrl('Image URL'),
  image_caption: optionalText(250),
});

export const contactSchema = z.object({
  phones: z
    .array(
      z.object({
        label: text('Phone label', 1, 100),
        number: z
          .string()
          .trim()
          .min(5, 'Phone number is too short')
          .max(30, 'Phone number is too long')
          .regex(/^[+0-9()\-\s]+$/, 'Phone number can contain only digits, spaces, +, -, and brackets'),
      }),
    )
    .max(12, 'Add no more than 12 phone numbers')
    .optional()
    .default([]),
  address: optionalText(800),
  maps_url: assetUrl('Google Maps URL'),
  email: z
    .string()
    .trim()
    .max(254)
    .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address')
    .optional()
    .default(''),
});

export const footerSchema = z.object({
  description: optionalText(2000),
  links: z
    .array(
      z.object({
        label: text('Link label', 1, 80),
        href: assetOrLink('Link URL').refine((value) => value !== '', 'Link URL is required'),
      }),
    )
    .max(20, 'Add no more than 20 footer links')
    .optional()
    .default([]),
  copyright_text: text('Copyright text', 2, 400),
});

/* ----------------------------- Specialists ----------------------------- */

export const specialistSchema = z.object({
  name: text('Name', 2, 160),
  qualification: optionalText(250),
  specialization: text('Specialization', 2, 250),
  experience: optionalText(120),
  description: optionalText(4000),
  photo_url: assetUrl('Photo URL'),
  status: statusSchema.optional().default('hidden'),
  sort_order: sortOrder,
});

/* ----------------------------- Clinics ----------------------------- */

export const timingSchema = z
  .object({
    day_of_week: z.coerce.number().int().min(0).max(6),
    is_closed: z.boolean().optional().default(false),
    opens_at: z.union([z.literal(''), z.null(), z.string()]).optional(),
    closes_at: z.union([z.literal(''), z.null(), z.string()]).optional(),
    notes: optionalText(200),
  })
  .superRefine((value, ctx) => {
    if (value.is_closed) return;
    const hasOpen = value.opens_at !== null && value.opens_at !== undefined && value.opens_at !== '';
    const hasClose = value.closes_at !== null && value.closes_at !== undefined && value.closes_at !== '';
    if (hasOpen !== hasClose) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['opens_at'], message: 'Enter both opening and closing time, or leave both blank.' });
      return;
    }
    if (hasOpen) {
      if (!timePattern.test(value.opens_at)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['opens_at'], message: 'Opening time must use HH:MM.' });
      }
      if (!timePattern.test(value.closes_at)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['closes_at'], message: 'Closing time must use HH:MM.' });
      }
      if (timePattern.test(value.opens_at) && timePattern.test(value.closes_at) && value.closes_at <= value.opens_at) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['closes_at'], message: 'Closing time must be after opening time.' });
      }
    } else if (!value.notes || value.notes.trim().length < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['notes'], message: 'Add a note such as "Call to confirm timing" when hours are blank.' });
    }
  })
  .transform((value) => ({
    day_of_week: value.day_of_week,
    is_closed: value.is_closed,
    opens_at: value.is_closed || !value.opens_at ? null : value.opens_at,
    closes_at: value.is_closed || !value.closes_at ? null : value.closes_at,
    notes: value.notes || '',
  }));

export const timingsListSchema = z
  .array(timingSchema)
  .length(7, 'Provide timings for all 7 days of the week.')
  .superRefine((items, ctx) => {
    const days = new Set(items.map((item) => item.day_of_week));
    if (days.size !== 7) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Each day of the week must appear exactly once.' });
    }
  });

export const branchSchema = z.object({
  name: text('Branch name', 2, 160),
  address: text('Address', 5, 800),
  phone: optionalText(40).refine((value) => value === '' || /^[+0-9()\-\s]{5,30}$/.test(value), 'Phone number can contain only digits, spaces, +, -, and brackets'),
  maps_url: assetUrl('Google Maps link'),
  description: optionalText(3000),
  image_url: assetUrl('Branch image URL'),
  hours_note: optionalText(300),
  temporarily_closed: z.boolean().optional().default(false),
  temporary_closure_note: optionalText(800),
  closure_until: optionalIsoDateTime('Closure end date'),
  status: statusSchema.optional().default('hidden'),
  sort_order: sortOrder,
  timings: timingsListSchema,
});

/* ----------------------------- Medicines ----------------------------- */

export const medicineSchema = z.object({
  name: text('Medicine name', 2, 180),
  image_url: assetUrl('Medicine image URL'),
  description: text('Description', 3, 4000),
  intended_use: text('Intended use', 2, 3000),
  patient_information: text('Patient information', 2, 3000),
  how_to_take: text('How to take', 2, 3000),
  when_to_take: text('When to take', 2, 3000),
  precautions: text('Precautions', 2, 3000),
  status: statusSchema.optional().default('hidden'),
  sort_order: sortOrder,
});

/* ----------------------------- Happy Patients ----------------------------- */

export const happyPatientSchema = z
  .object({
    patient_label: text('Patient name or anonymous label', 2, 120),
    is_anonymous: z.boolean().optional().default(false),
    review_title: text('Review title', 2, 180),
    review_description: text('Review description', 3, 4000),
    video_url: z
      .string()
      .trim()
      .min(1, 'Video URL is required')
      .max(2048)
      .refine((value) => value.startsWith('/') || /^https?:\/\/[^\s]+$/i.test(value), 'Video URL must be a full http(s) URL or a path starting with /'),
    thumbnail_url: assetUrl('Thumbnail URL'),
    review_date: optionalDate('Review date'),
    consent_confirmed: z.boolean().optional().default(false),
    status: statusSchema.optional().default('hidden'),
    sort_order: sortOrder,
  })
  .superRefine((value, ctx) => {
    if (value.status === 'published' && !value.consent_confirmed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['consent_confirmed'],
        message: 'Confirm that this is a real patient review and the patient consented before publishing.',
      });
    }
  });

/* ----------------------------- Notifications ----------------------------- */

export const notificationSchema = z
  .object({
    title: text('Title', 2, 200),
    description: text('Description', 3, 5000),
    image_url: assetUrl('Image URL'),
    start_date: isoDateTime('Start date'),
    end_date: optionalIsoDateTime('End date'),
    status: statusSchema.optional().default('hidden'),
  })
  .superRefine((value, ctx) => {
    if (value.end_date && value.end_date <= value.start_date) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['end_date'], message: 'End date must be after the start date.' });
    }
  });

export const statusSchemaZ = z.object({ status: statusSchema });

export const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, 'Send at least one item id').max(500),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254),
  password: z.string().min(1, 'Password is required').max(200),
});

export const refreshSchema = z.object({
  refresh_token: z.string().min(10, 'Refresh token is required').max(4096),
});

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Current password is required').max(200),
    new_password: z
      .string()
      .min(10, 'New password must be at least 10 characters')
      .max(128, 'New password is too long')
      .regex(/[a-z]/, 'New password must include a lowercase letter')
      .regex(/[A-Z]/, 'New password must include an uppercase letter')
      .regex(/[0-9]/, 'New password must include a number'),
    confirm_password: z.string(),
  })
  .refine((value) => value.new_password === value.confirm_password, {
    path: ['confirm_password'],
    message: 'Passwords do not match',
  });

export const profileSchema = z.object({
  full_name: text('Full name', 2, 120),
});

export const mediaAltSchema = z.object({
  alt_text: optionalText(300),
});
