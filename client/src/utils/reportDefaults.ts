import type { Analysis, Priority } from '../types/analysis.js';
import type {
  ReportDraft,
  ReportItem,
  ReportMilestone,
  ReportQuestion,
  ReportRequirement,
} from '../types/report.js';

type ProjectProfile =
  | 'marketplace'
  | 'ecommerce'
  | 'booking'
  | 'learning'
  | 'mobile'
  | 'internal'
  | 'saas'
  | 'website'
  | 'generic';

interface TemplateItem {
  title: string;
  detail: string;
}

interface ProfileTemplate {
  label: string;
  modules: TemplateItem[];
  roles: TemplateItem[];
  workflow: string[];
  entities: TemplateItem[];
  architecture: TemplateItem[];
  security: TemplateItem[];
  nfr?: TemplateItem[];
  risks?: string[];
}

const baseArchitecture: TemplateItem[] = [
  {
    title: 'Frontend application',
    detail:
      'Responsive web client built with a modern component framework (React + TypeScript recommended).',
  },
  {
    title: 'API layer',
    detail:
      'REST or RPC API with request validation, consistent errors, authentication, and rate limiting.',
  },
  {
    title: 'Data store',
    detail:
      'Relational database (PostgreSQL recommended) with migrations, indexes, and scheduled backups.',
  },
  {
    title: 'Hosting and delivery',
    detail:
      'Managed hosting with HTTPS, environment separation (development/staging/production), and CI deployment.',
  },
  {
    title: 'Integrations',
    detail:
      'Email/notification delivery and any confirmed third-party services, isolated behind adapters.',
  },
];

const baseSecurity: TemplateItem[] = [
  {
    title: 'Authentication',
    detail:
      'Secure sign-in with hashed passwords or a trusted identity provider; session expiry and revocation.',
  },
  {
    title: 'Authorisation',
    detail:
      'Role-based access control enforced on the server, not only in the interface.',
  },
  {
    title: 'Transport security',
    detail: 'HTTPS everywhere, HSTS, and secure cookie settings.',
  },
  {
    title: 'Input validation',
    detail:
      'Server-side validation and output encoding to prevent injection and malformed data.',
  },
  {
    title: 'Abuse protection',
    detail: 'Rate limiting, request-size limits, and audit logging for sensitive actions.',
  },
  {
    title: 'Secrets management',
    detail:
      'API keys and credentials stored server-side in environment/secret storage; never shipped to the browser.',
  },
  {
    title: 'Backups and recovery',
    detail:
      'Automated database backups with a documented restore procedure and retention period.',
  },
  {
    title: 'Privacy',
    detail:
      'Documented data retention, minimum collection, and a privacy notice appropriate to the client’s jurisdiction.',
  },
];

const baseNfr: TemplateItem[] = [
  {
    title: 'Performance',
    detail:
      'Define measurable targets. Proposed baseline: largest contentful paint ≤ 2.5s on a 4G connection and API p95 ≤ 300ms for common reads.',
  },
  {
    title: 'Accessibility',
    detail: 'Critical journeys meet WCAG 2.1 AA (keyboard access, contrast, labels, focus states).',
  },
  {
    title: 'Responsive layout',
    detail: 'Usable and readable from 360px mobile through tablet to 1440px desktop.',
  },
  {
    title: 'Reliability',
    detail: 'Target 99.5% monthly availability (to be agreed) with health checks and error monitoring.',
  },
  {
    title: 'Maintainability',
    detail:
      'Typed code, automated tests for critical flows, CI checks, and a documented local/production setup.',
  },
  {
    title: 'Browser support',
    detail: 'Latest two major versions of Chrome, Edge, Firefox, and Safari on supported platforms.',
  },
  {
    title: 'Observability',
    detail: 'Structured logs, error tracking, and alerting for failed background jobs.',
  },
];

const profiles: Record<ProjectProfile, ProfileTemplate> = {
  generic: {
    label: 'custom software project',
    modules: [
      { title: 'Accounts and access', detail: 'Registration/sign-in, profile, and role-aware access.' },
      { title: 'Core workflow', detail: 'The primary task the client requested, implemented end to end.' },
      { title: 'Notifications', detail: 'Transactional email or in-app notices for key events.' },
      { title: 'Administration', detail: 'Operational controls and configuration for staff.' },
      { title: 'Reporting', detail: 'Operational overview and export of core records.' },
    ],
    roles: [
      { title: 'End user', detail: 'Access to the core workflow and their own records.' },
      { title: 'Administrator', detail: 'Manage users, configuration, and all records.' },
      { title: 'Support staff', detail: 'Read and assist with records, without destructive access.' },
    ],
    workflow: [
      'User arrives at the product and signs in or starts the core task.',
      'User provides the required information with inline validation.',
      'The system processes the request and records the result.',
      'User receives confirmation and can review the outcome later.',
      'An administrator manages configuration, records, and exceptions.',
    ],
    entities: [
      { title: 'users', detail: 'Identity, email, password hash/SSO subject, status, timestamps.' },
      { title: 'roles / permissions', detail: 'Role definitions and server-enforced access rules.' },
      { title: 'core_records', detail: 'The primary records created by the core workflow.' },
      { title: 'notifications', detail: 'Queued/sent messages, channel, status, and timestamps.' },
      { title: 'audit_logs', detail: 'Who changed what and when, for sensitive actions.' },
    ],
    architecture: baseArchitecture,
    security: baseSecurity,
  },
  ecommerce: {
    label: 'e-commerce storefront',
    modules: [
      { title: 'Catalog and search', detail: 'Product listing, categories, filters, and search.' },
      { title: 'Product detail', detail: 'Images, variants, pricing, availability, and add-to-cart.' },
      { title: 'Cart and checkout', detail: 'Cart persistence, address capture, and order review.' },
      { title: 'Payments', detail: 'Provider-hosted card/UPI/wallet checkout — methods to be confirmed.' },
      { title: 'Order management', detail: 'Order status, fulfilment, cancellation, and refunds.' },
      { title: 'Customer accounts', detail: 'Profiles, addresses, and order history (to be confirmed).' },
      { title: 'Promotions', detail: 'Coupons and discounts (proposed; not confirmed).' },
      { title: 'Admin and inventory', detail: 'Product, stock, order, and content administration.' },
    ],
    roles: [
      { title: 'Customer', detail: 'Browse, purchase, view their own orders, and manage their profile.' },
      { title: 'Store administrator', detail: 'Full access to catalogue, orders, refunds, and staff.' },
      { title: 'Catalog/content editor', detail: 'Create and edit products, categories, and media only.' },
      { title: 'Support agent', detail: 'View orders and assist customers without changing payments.' },
    ],
    workflow: [
      'Customer lands on the storefront and browses or searches the catalogue.',
      'Customer opens a product, selects a variant, and adds it to the cart.',
      'Customer reviews the cart, enters delivery details, and chooses a payment method.',
      'Payment is completed through the confirmed provider and the order is recorded.',
      'Customer receives confirmation and order tracking; staff fulfil the order from admin.',
    ],
    entities: [
      { title: 'products / variants', detail: 'Name, description, media, SKU, price, tax, stock, status.' },
      { title: 'categories', detail: 'Hierarchy, slug, ordering, and SEO metadata.' },
      { title: 'inventory', detail: 'Stock levels, reservations, and movement history.' },
      { title: 'carts / cart_items', detail: 'Session/customer cart, product, variant, quantity, price snapshot.' },
      { title: 'orders / order_items', detail: 'Totals, tax, shipping, status, and immutable line snapshots.' },
      { title: 'payments / refunds', detail: 'Provider reference, amount, status, and audit timestamps.' },
      { title: 'customers / addresses', detail: 'Contact details, delivery/billing addresses, consent.' },
      { title: 'coupons', detail: 'Code, rule, validity window, and usage limits (if approved).' },
    ],
    architecture: [
      {
        title: 'Storefront',
        detail: 'Server-rendered or hybrid React storefront for SEO and fast first paint.',
      },
      ...baseArchitecture.filter((item) => item.title !== 'Frontend application'),
      {
        title: 'Payments',
        detail:
          'PCI-compliant payment provider with hosted checkout/webhooks; provider and methods to be confirmed.',
      },
      {
        title: 'Media delivery',
        detail: 'Object storage plus CDN with responsive image derivatives.',
      },
      {
        title: 'Search',
        detail: 'Database search initially; dedicated search service only if catalogue scale requires it.',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Payment data',
        detail:
          'Never store raw card data. Use the provider’s hosted fields and verify webhooks; PCI scope stays with the provider.',
      },
      {
        title: 'Order integrity',
        detail: 'Server-side price recalculation and idempotent payment confirmation.',
      },
    ],
    nfr: [
      {
        title: 'SEO and discoverability',
        detail: 'Semantic markup, metadata, canonical URLs, sitemap, and structured product data.',
      },
      {
        title: 'Media performance',
        detail: 'Responsive images, compression, and lazy loading for catalogue pages.',
      },
    ],
    risks: [
      'The payment provider, merchant account, currencies, and tax rules are not confirmed.',
      'Product content, photography, and copy ownership are not confirmed.',
      'Shipping, returns, and refund policy are not confirmed.',
    ],
  },
  marketplace: {
    label: 'multi-vendor marketplace',
    modules: [
      { title: 'Vendor onboarding', detail: 'Applications, verification, and store profiles.' },
      { title: 'Vendor catalogue', detail: 'Vendor-managed products, stock, and pricing.' },
      { title: 'Buyer storefront', detail: 'Search, product pages, cart, and checkout.' },
      { title: 'Orders and fulfilment', detail: 'Split orders per vendor with status tracking.' },
      { title: 'Commissions and payouts', detail: 'Commission rules, statements, and payout records.' },
      { title: 'Disputes and reviews', detail: 'Refund/dispute handling and moderated reviews.' },
      { title: 'Platform administration', detail: 'Vendor approval, categories, fees, and oversight.' },
    ],
    roles: [
      { title: 'Buyer', detail: 'Browse, purchase, track orders, and raise disputes.' },
      { title: 'Vendor', detail: 'Manage their catalogue, stock, orders, and payout statements.' },
      { title: 'Platform administrator', detail: 'Approve vendors, configure fees, and resolve disputes.' },
      { title: 'Finance operator', detail: 'Review commissions, refunds, and payout runs.' },
    ],
    workflow: [
      'Vendor applies, is verified, and publishes products.',
      'Buyer searches, adds items from one or more vendors, and checks out.',
      'The platform records a split order and routes each part to its vendor.',
      'Vendors fulfil their items; the platform tracks status and handles exceptions.',
      'Commission is calculated and payout statements are produced for finance.',
    ],
    entities: [
      { title: 'vendors', detail: 'Business profile, verification status, commission plan.' },
      { title: 'products / variants', detail: 'Vendor-owned catalogue, pricing, stock, and media.' },
      { title: 'orders / sub_orders', detail: 'Buyer order split per vendor with independent status.' },
      { title: 'payments / refunds', detail: 'Provider references, allocations, and dispute state.' },
      { title: 'commission_rules', detail: 'Rate, category, effective dates, and exceptions.' },
      { title: 'payouts', detail: 'Period, vendor, gross, commission, adjustments, and status.' },
      { title: 'reviews', detail: 'Rating, text, moderation state, and purchase link.' },
    ],
    architecture: [
      ...baseArchitecture,
      {
        title: 'Payments and split settlement',
        detail:
          'Marketplace-capable provider (split payments or separate transfers) — commercial model to be confirmed.',
      },
      {
        title: 'Search',
        detail: 'Dedicated search index once catalogue or vendor count exceeds database search comfort.',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Vendor isolation',
        detail: 'Strict tenant scoping so vendors cannot read or modify other vendors’ data.',
      },
      {
        title: 'Payout integrity',
        detail: 'Immutable ledgers and dual control for payout adjustments.',
      },
    ],
    risks: [
      'Commission, payout, and refund rules are not defined.',
      'Vendor verification and tax/KYC obligations are not confirmed.',
      'Marketplace payment model (split vs. separate transfers) is open.',
    ],
  },
  booking: {
    label: 'booking and scheduling system',
    modules: [
      { title: 'Service catalogue', detail: 'Services, durations, prices, and staff assignment.' },
      { title: 'Availability and scheduling', detail: 'Business hours, time off, buffers, and conflict prevention.' },
      { title: 'Booking flow', detail: 'Slot selection, customer details, and confirmation.' },
      { title: 'Deposits and payments', detail: 'Deposit or full payment — policy to be confirmed.' },
      { title: 'Reminders', detail: 'Email/SMS reminders and cancellation notices.' },
      { title: 'Staff calendar', detail: 'Day/week view, rescheduling, and manual bookings.' },
      { title: 'Administration', detail: 'Services, staff, policies, and reporting.' },
    ],
    roles: [
      { title: 'Customer', detail: 'View availability, book, reschedule/cancel within policy.' },
      { title: 'Service provider/staff', detail: 'View and manage their own schedule and bookings.' },
      { title: 'Administrator', detail: 'Configure services, staff, hours, policies, and payments.' },
    ],
    workflow: [
      'Customer chooses a service and views real availability for their timezone.',
      'Customer selects a slot and provides the required details.',
      'A deposit or payment is taken if the confirmed policy requires it.',
      'The booking is confirmed and a reminder is scheduled.',
      'Staff manage the appointment; customer can reschedule or cancel within policy.',
    ],
    entities: [
      { title: 'services', detail: 'Name, duration, buffer, price, and assigned staff.' },
      { title: 'staff / availability', detail: 'Working hours, time off, and service capabilities.' },
      { title: 'bookings', detail: 'Customer, service, staff, start/end, status, and notes.' },
      { title: 'customers', detail: 'Contact details and booking history/consent.' },
      { title: 'payments / deposits', detail: 'Amount, provider reference, refund policy, and status.' },
      { title: 'notifications', detail: 'Reminder/cancellation messages and delivery status.' },
    ],
    architecture: [
      ...baseArchitecture,
      {
        title: 'Scheduling engine',
        detail:
          'Server-side availability calculation with timezone handling and transactional slot locking.',
      },
      {
        title: 'Messaging',
        detail: 'Email now; SMS only if confirmed (sender registration and cost apply).',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Booking privacy',
        detail: 'Customers see only their own bookings; staff access is scoped to their schedule.',
      },
    ],
    nfr: [
      {
        title: 'Booking consistency',
        detail: 'Prevent double booking under concurrent requests using transactional checks.',
      },
      {
        title: 'Timezone correctness',
        detail: 'Store UTC and render in the customer’s and business’s configured timezones.',
      },
    ],
    risks: [
      'Business hours, buffers, cancellation, and deposit rules are not confirmed.',
      'SMS delivery, sender registration, and per-message cost are not confirmed.',
      'Timezone and multi-location behaviour are not specified.',
    ],
  },
  learning: {
    label: 'learning platform',
    modules: [
      { title: 'Course catalogue', detail: 'Courses, modules, lessons, and enrolment entry points.' },
      { title: 'Lesson delivery', detail: 'Text/video content, progress, and resume support.' },
      { title: 'Enrolment', detail: 'Free or paid enrolment — commercial model to be confirmed.' },
      { title: 'Assessments', detail: 'Quizzes/assignments and result tracking (if approved).' },
      { title: 'Progress and certificates', detail: 'Completion tracking and certificate generation.' },
      { title: 'Instructor tools', detail: 'Content authoring and learner oversight.' },
      { title: 'Administration', detail: 'Users, access, content, and reporting.' },
    ],
    roles: [
      { title: 'Learner', detail: 'Browse, enrol, consume lessons, and track progress.' },
      { title: 'Instructor', detail: 'Author content and view progress for their courses.' },
      { title: 'Administrator', detail: 'Manage users, catalogues, enrolments, and reports.' },
    ],
    workflow: [
      'Learner browses the catalogue and enrols in a course.',
      'Learner consumes lessons; progress is saved automatically.',
      'Learner completes assessments where configured.',
      'The platform records completion and issues a certificate if enabled.',
      'Instructors and administrators review progress and content.',
    ],
    entities: [
      { title: 'courses / modules / lessons', detail: 'Structure, ordering, content reference, and publication state.' },
      { title: 'enrollments', detail: 'Learner, course, status, start/completion timestamps.' },
      { title: 'progress', detail: 'Lesson completion, resume position, and last activity.' },
      { title: 'assessments / attempts', detail: 'Questions, answers, score, and attempt limits.' },
      { title: 'certificates', detail: 'Issued certificate id, learner, course, and issue date.' },
    ],
    architecture: [
      ...baseArchitecture,
      {
        title: 'Video delivery',
        detail:
          'Dedicated video host with signed playback URLs — provider and budget to be confirmed.',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Content protection',
        detail: 'Signed media URLs and access checks; DRM only if explicitly required.',
      },
      {
        title: 'Learner privacy',
        detail: 'Minimise learner data and restrict instructor access to their own cohorts.',
      },
    ],
    risks: [
      'Content production, ownership, and video volume are not confirmed.',
      'Paid enrolment, taxation, and refund policy are not defined.',
      'Assessment integrity requirements are not specified.',
    ],
  },
  mobile: {
    label: 'mobile application',
    modules: [
      { title: 'Onboarding and authentication', detail: 'Sign-up, sign-in, and account recovery.' },
      { title: 'Core feature module', detail: 'The primary task described in the request.' },
      { title: 'Progress and history', detail: 'User-visible history, summaries, and trends.' },
      { title: 'Notifications', detail: 'Push notifications and preferences.' },
      { title: 'Offline and sync', detail: 'Offline tolerance and conflict handling (proposed).' },
      { title: 'Settings and support', detail: 'Profile, privacy controls, and help.' },
      { title: 'Release pipeline', detail: 'Signed builds and App Store/Play Store submission.' },
    ],
    roles: [
      { title: 'End user', detail: 'Use the app and manage their own data and preferences.' },
      { title: 'Administrator', detail: 'Operate the backend, content, and support tooling.' },
      { title: 'Support', detail: 'Assist users with read-only access to diagnostics.' },
    ],
    workflow: [
      'User installs the app and completes onboarding.',
      'User creates an account or signs in.',
      'User performs the core task and the app syncs the result.',
      'The app shows progress/history and sends relevant notifications.',
      'User manages settings and support requests.',
    ],
    entities: [
      { title: 'users / profiles', detail: 'Identity, preferences, and account status.' },
      { title: 'core_records', detail: 'The primary activity data created in the app.' },
      { title: 'device_tokens', detail: 'Push tokens, platform, and revocation state.' },
      { title: 'activity_logs', detail: 'Sync events and diagnostic history.' },
    ],
    architecture: [
      {
        title: 'Mobile client',
        detail:
          'Cross-platform React Native (Expo) or Flutter client — final choice to be confirmed.',
      },
      ...baseArchitecture.filter((item) => item.title !== 'Frontend application'),
      {
        title: 'Push notifications',
        detail: 'APNs/FCM through a managed provider; permissions and deep links handled in-app.',
      },
      {
        title: 'Release management',
        detail: 'Signed builds, store listings, staged rollout, and crash reporting.',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Device storage',
        detail: 'Tokens and sensitive data in the OS secure store; no secrets embedded in the app.',
      },
      {
        title: 'Session handling',
        detail: 'Short-lived access tokens with refresh/revocation on lost devices.',
      },
    ],
    nfr: [
      {
        title: 'App stability',
        detail: 'Crash-free sessions target ≥ 99.5% (to be agreed).',
      },
      {
        title: 'Offline behaviour',
        detail: 'Clear offline states and safe retry/sync; no silent data loss.',
      },
    ],
    risks: [
      'App Store/Play Store review timelines and account ownership are not confirmed.',
      'Supported OS versions and device coverage are not specified.',
      'Push notification consent and provider setup are not confirmed.',
    ],
  },
  internal: {
    label: 'internal business dashboard',
    modules: [
      { title: 'Authentication and SSO', detail: 'Company sign-in and session policy (method to confirm).' },
      { title: 'Dashboard', detail: 'Role-aware overview of key metrics and queues.' },
      { title: 'Records and pipeline', detail: 'Search, filter, create, and update core records.' },
      { title: 'Reporting and export', detail: 'Filtered reports and CSV/PDF export.' },
      { title: 'Administration', detail: 'Users, roles, and configuration.' },
      { title: 'Audit trail', detail: 'Change history for sensitive records.' },
    ],
    roles: [
      { title: 'Team member', detail: 'Access records and tasks for their team.' },
      { title: 'Manager', detail: 'Team-wide reporting, assignment, and approvals.' },
      { title: 'Administrator', detail: 'User, role, integration, and configuration management.' },
    ],
    workflow: [
      'User signs in with company credentials.',
      'Dashboard shows the queues and metrics relevant to their role.',
      'User searches or opens a record and updates it.',
      'Managers review reports and export data.',
      'Administrators manage access and configuration.',
    ],
    entities: [
      { title: 'users / roles', detail: 'Identity, team, role, and access scope.' },
      { title: 'records', detail: 'Core business records, status, owner, and timestamps.' },
      { title: 'activities', detail: 'Notes, calls, tasks, and change history.' },
      { title: 'attachments', detail: 'Files, storage reference, and access scope.' },
      { title: 'audit_logs', detail: 'Access and change history for compliance.' },
    ],
    architecture: [
      ...baseArchitecture,
      {
        title: 'Identity provider',
        detail: 'Company SSO (e.g. Microsoft Entra ID or Google Workspace) — to be confirmed.',
      },
      {
        title: 'Reporting',
        detail: 'Read-optimised queries/views; a separate warehouse only if data volume requires it.',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Least privilege',
        detail: 'Team-scoped access, approval workflows, and export restrictions where required.',
      },
      {
        title: 'Audit and retention',
        detail: 'Immutable audit trails and retention aligned with company policy.',
      },
    ],
    nfr: [
      {
        title: 'Data volume',
        detail: 'Pagination and indexed queries for large record sets; targets to be agreed.',
      },
    ],
    risks: [
      'CRM/integration access and API limits are not confirmed.',
      'Existing data migration and quality are not assessed.',
      'Role and confidentiality rules are not specified.',
    ],
  },
  saas: {
    label: 'SaaS product',
    modules: [
      { title: 'Accounts and workspaces', detail: 'Sign-up, sign-in, workspace/tenant model.' },
      { title: 'Core product module', detail: 'The primary value-delivering workflow.' },
      { title: 'Billing and plans', detail: 'Subscription plans and payment provider (if paid).' },
      { title: 'Notifications', detail: 'Transactional email and in-app notices.' },
      { title: 'Admin and support', detail: 'Tenant administration and support tooling.' },
      { title: 'Reporting', detail: 'Usage and business reporting.' },
    ],
    roles: [
      { title: 'Workspace member', detail: 'Use the product within their workspace.' },
      { title: 'Workspace administrator', detail: 'Manage members, settings, and billing.' },
      { title: 'Platform administrator', detail: 'Operate tenants, plans, and support.' },
    ],
    workflow: [
      'User signs up and creates or joins a workspace.',
      'User completes the core product workflow.',
      'The product records results and surfaces them in dashboards.',
      'Administrators manage members, settings, and billing.',
    ],
    entities: [
      { title: 'workspaces', detail: 'Tenant, plan, settings, and lifecycle state.' },
      { title: 'users / memberships', detail: 'Identity, workspace role, and invitation state.' },
      { title: 'core_records', detail: 'Product data scoped to a workspace.' },
      { title: 'subscriptions', detail: 'Plan, provider reference, period, and status.' },
      { title: 'audit_logs', detail: 'Security-relevant workspace activity.' },
    ],
    architecture: [
      ...baseArchitecture,
      {
        title: 'Tenancy',
        detail: 'Workspace-scoped data access enforced in the API and database queries.',
      },
      {
        title: 'Billing',
        detail: 'Subscription provider with webhooks and dunning — only if a paid plan is confirmed.',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Tenant isolation',
        detail: 'Every query scoped to the authenticated workspace; automated tests for isolation.',
      },
    ],
    risks: [
      'Pricing, plans, trials, and billing provider are not confirmed.',
      'Tenant isolation and data residency requirements are not specified.',
      'Usage limits and fair-use policy are not defined.',
    ],
  },
  website: {
    label: 'marketing website',
    modules: [
      { title: 'Pages and content', detail: 'Structured pages, reusable sections, and media.' },
      { title: 'Navigation and search', detail: 'Primary navigation, footer, and content discovery.' },
      { title: 'Contact/enquiry', detail: 'Validated enquiry form with spam protection.' },
      { title: 'SEO foundation', detail: 'Metadata, sitemap, canonical URLs, and structured data.' },
      { title: 'Analytics and consent', detail: 'Privacy-aware analytics and cookie consent where required.' },
      { title: 'Content management', detail: 'Editor workflow for ongoing updates.' },
    ],
    roles: [
      { title: 'Visitor', detail: 'Browse public content and submit an enquiry.' },
      { title: 'Content editor', detail: 'Create and publish pages and media.' },
      { title: 'Administrator', detail: 'Manage editors, settings, and integrations.' },
    ],
    workflow: [
      'Visitor lands on a page and navigates the site.',
      'Visitor reads content and optionally submits an enquiry.',
      'The team receives and responds to the enquiry.',
      'Editors update content through the CMS.',
    ],
    entities: [
      { title: 'pages / sections', detail: 'Slug, content blocks, SEO fields, and publish state.' },
      { title: 'media', detail: 'Images, alt text, dimensions, and storage reference.' },
      { title: 'enquiries', detail: 'Contact details, message, source, and status.' },
      { title: 'redirects', detail: 'Legacy URL mapping to preserve SEO.' },
    ],
    architecture: [
      ...baseArchitecture.filter((item) => item.title !== 'Data store'),
      {
        title: 'Content management',
        detail: 'Headless CMS or a lightweight database-backed editor — final choice to be confirmed.',
      },
    ],
    security: [
      ...baseSecurity,
      {
        title: 'Form abuse',
        detail: 'Spam protection, rate limits, and email verification on enquiry forms.',
      },
    ],
    nfr: [
      {
        title: 'Core Web Vitals',
        detail: 'Target “good” LCP/CLS/INP on representative mobile hardware.',
      },
      {
        title: 'SEO',
        detail: 'Metadata, semantic headings, sitemap, robots policy, and structured data.',
      },
    ],
    risks: [
      'Content, copywriting, photography, and brand assets are not confirmed as supplied.',
      'CMS preference and editor workflow are not specified.',
      'Analytics, consent, and cookie requirements are not confirmed.',
    ],
  },
};

function detectProfile(text: string): ProjectProfile {
  const value = text.toLowerCase();
  if (/marketplace|multi-?vendor|vendors?|sellers?/.test(value)) return 'marketplace';
  if (/e-?commerce|online store|online shop|storefront|shopping|cart|checkout|products?/.test(value)) {
    return 'ecommerce';
  }
  if (/booking|reservation|appointment|schedul|salon|clinic/.test(value)) return 'booking';
  if (/course|learning|education|lms|student|training|lesson/.test(value)) return 'learning';
  if (/mobile app|android|ios|iphone|react native|flutter/.test(value)) return 'mobile';
  if (/dashboard|internal tool|crm|sales team|pipeline|admin panel/.test(value)) return 'internal';
  if (/saas|subscription|multi-tenant|workspace/.test(value)) return 'saas';
  if (/website|landing page|portfolio|blog|marketing site/.test(value)) return 'website';
  return 'generic';
}

function item(title: string, detail: string, status?: 'confirmed' | 'proposed'): Omit<ReportItem, 'id'> {
  return { title, detail, ...(status ? { status } : {}) };
}

function templateItems(items: TemplateItem[], status: 'confirmed' | 'proposed'): Omit<ReportItem, 'id'>[] {
  return items.map((entry) => item(entry.title, entry.detail, status));
}

function withIds<T extends object>(prefix: string, items: T[]): Array<T & { id: string }> {
  return items.map((entry, index) => ({ ...entry, id: `${prefix}-${index + 1}` }));
}

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const entry of items) {
    const normalized = key(entry).trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(entry);
  }
  return result;
}

function totalCount(analysis: Analysis): number {
  return analysis.requirements.length;
}

function confirmedRows(analysis: Analysis): ReportRequirement[] {
  return analysis.requirements
    .filter((requirement) => requirement.category === 'confirmed')
    .map((requirement) => ({
      id: `confirmed-${requirement.id}`,
      title: requirement.title,
      detail: requirement.description,
      priority: requirement.priority,
      evidence: requirement.evidence ?? '',
      reason: requirement.reason,
      source: 'confirmed' as const,
    }));
}

function missingRows(analysis: Analysis): ReportRequirement[] {
  return analysis.requirements
    .filter((requirement) => requirement.category === 'missing')
    .map((requirement) => ({
      id: `missing-${requirement.id}`,
      title: requirement.title,
      detail: requirement.description,
      priority: requirement.priority,
      evidence: '',
      reason: requirement.reason,
      source: 'missing' as const,
    }));
}

function clarifyRows(analysis: Analysis): ReportRequirement[] {
  return analysis.requirements
    .filter((requirement) => requirement.category === 'unclear')
    .map((requirement) => ({
      id: `clarify-${requirement.id}`,
      title: requirement.title,
      detail: requirement.description,
      priority: requirement.priority,
      evidence: requirement.evidence ?? '',
      reason: requirement.reason,
      source: 'clarify' as const,
    }));
}

function estimate(analysis: Analysis, moduleCount: number) {
  const functionalCount = confirmedRows(analysis).length;
  const base = Math.max(4, Math.ceil(2 + functionalCount * 0.35 + moduleCount * 0.5));
  const high = Math.ceil(base * 1.5);
  const lowHours = base * 40;
  const highHours = high * 40;
  const lowBudget = lowHours * 45;
  const highBudget = highHours * 60;
  const money = (value: number): string => `USD ${value.toLocaleString('en-US')}`;
  return {
    timeline: `${base}–${high} weeks after discovery and content readiness`,
    budget: `${money(lowBudget)}–${money(highBudget)}`,
    notes: [
      'Estimate only — not a quotation, guarantee, or commitment.',
      'Indicative effort assumes one small full-stack team, standard business hours, and a single language unless multilingual scope is confirmed.',
      'Blended planning rate of USD 45–60 per hour; final pricing requires the answers to the questions in Section 15.',
      'Excludes third-party licences, payment processing fees, SMS fees, content production, and ongoing maintenance.',
      'Assumes two review rounds per milestone and timely client feedback; additional rounds are a change request.',
      'Timeline assumes the confirmed scope in this report and no unplanned integrations or data migration.',
    ],
  };
}

function milestonePlan(): ReportMilestone[] {
  return withIds('milestone', [
    {
      phase: '1. Discovery and clarification',
      focus: 'Resolve open questions, confirm scope, success metrics, constraints, and ownership.',
      duration: '1 week',
    },
    {
      phase: '2. UX and technical design',
      focus: 'User flows, wireframes, data model, architecture decisions, and test strategy.',
      duration: '1–2 weeks',
    },
    {
      phase: '3. Build — core scope',
      focus: 'Deliver the confirmed core modules with review checkpoints.',
      duration: '2–3 weeks',
    },
    {
      phase: '4. Build — integrations and polish',
      focus: 'Remaining modules, integrations, content, responsive and accessibility passes.',
      duration: '2–3 weeks',
    },
    {
      phase: '5. QA, UAT, and launch',
      focus: 'Regression testing, client acceptance, fixes, deployment, and handover documentation.',
      duration: '1–2 weeks',
    },
  ]);
}

function buildExecutiveSummary(analysis: Analysis, profile: ProjectProfile): string {
  const counts = {
    confirmed: confirmedRows(analysis).length,
    clarify: clarifyRows(analysis).length,
    missing: missingRows(analysis).length,
  };
  const total = totalCount(analysis);
  const template = profiles[profile];
  const readiness =
    counts.missing > 0 || counts.clarify > 0
      ? 'The request is not ready for a fixed-price commitment until the open questions are answered.'
      : 'The request is sufficiently explicit to proceed to a written scope approval.';
  const firstMissing = missingRows(analysis)
    .slice(0, 3)
    .map((row) => row.title)
    .join(', ');

  return [
    `BriefReady analysed the client request for ${analysis.projectTitle}, a ${template.label}.`,
    `Of ${total} identified items, ${counts.confirmed} requirements are confirmed with verbatim client evidence, ${counts.clarify} are ambiguous and need clarification, and ${counts.missing} essential details are missing.`,
    firstMissing ? `The most material gaps are: ${firstMissing}.` : '',
    readiness,
    'This report separates client-confirmed facts from proposed architecture, recommendations, and estimates; only the confirmed requirements are agreed scope.',
  ]
    .filter(Boolean)
    .join(' ');
}

function buildProblemStatement(analysis: Analysis): string {
  const missing = missingRows(analysis);
  const unclear = clarifyRows(analysis);
  if (missing.length === 0 && unclear.length === 0) {
    return `${analysis.projectOverview} The request is explicit about the core scope. Remaining interpretation risk should still be reviewed before approval.`;
  }
  const gaps = [...missing, ...unclear]
    .slice(0, 5)
    .map((row) => row.title)
    .join(', ');
  return `${analysis.projectOverview} The request does not yet define ${gaps}. These gaps affect scope, cost, and delivery confidence, so they are recorded as clarification questions rather than treated as assumptions.`;
}

function buildFunctionalItems(analysis: Analysis): Omit<ReportItem, 'id'>[] {
  const confirmed = confirmedRows(analysis).map((row) =>
    item(row.title, row.detail, 'confirmed'),
  );
  const deliverables = analysis.deliverables.map((deliverable) =>
    item(
      deliverable.title,
      `${deliverable.description}${deliverable.status === 'proposed' ? ' (Proposed — pending client confirmation.)' : ''}`,
      deliverable.status === 'confirmed' ? 'confirmed' : 'proposed',
    ),
  );
  const priorityById = new Map(analysis.requirements.map((requirement) => [requirement.id, requirement.priority]));
  const requirementPriorityByTitle = new Map(
    confirmedRows(analysis).map((row) => [row.title, row.priority]),
  );

  return uniqueBy(
    [...confirmed, ...deliverables].map((entry) => ({
      ...entry,
      priority:
        requirementPriorityByTitle.get(entry.title) ??
        (analysis.deliverables.find((deliverable) => deliverable.title === entry.title)
          ? priorityById.get(
              analysis.deliverables.find((deliverable) => deliverable.title === entry.title)
                ?.sourceRequirementId ?? '',
            ) ?? 'medium'
          : 'medium'),
      status: entry.status ?? 'proposed',
    })),
    (entry) => entry.title,
  );
}

function buildRisks(analysis: Analysis): Omit<ReportItem, 'id'>[] {
  const fromRequirements = [...missingRows(analysis), ...clarifyRows(analysis)].map((row) => ({
    title:
      row.source === 'missing'
        ? `${row.title} is not defined`
        : `Ambiguity: ${row.title}`,
    detail:
      row.source === 'missing'
        ? `${row.detail} Until this is confirmed, scope, estimate, and acceptance cannot be finalised.`
        : `${row.detail} Until clarified, this item cannot be priced or accepted.`,
    priority: row.priority,
  }));

  const fromBrief = analysis.brief.risks.map((risk) => ({
    title: 'Identified project risk',
    detail: risk,
    priority: 'medium' as Priority,
  }));

  return uniqueBy([...fromBrief, ...fromRequirements], (entry) => `${entry.title}|${entry.detail}`).slice(
    0,
    12,
  );
}

function buildAcceptance(analysis: Analysis): string[] {
  const confirmed = confirmedRows(analysis);
  const perRequirement = confirmed.map(
    (row) => `Demonstrated delivery of the confirmed requirement: ${row.title}.`,
  );
  const generic = [
    'Every confirmed functional requirement is demonstrated in a client review before launch.',
    'No item marked unclear or missing is presented as delivered without written client confirmation.',
    'Responsive layouts are verified at 360px, 768px, and 1440px on supported browsers.',
    'Critical user journeys pass accessibility checks against WCAG 2.1 AA.',
    'Performance targets agreed during discovery are verified in a production-like environment.',
    'Security controls in Section 13 are verified, including authentication, authorisation, and backups.',
    'Deployment, rollback, and handover documentation are accepted by the client.',
  ];
  return confirmed.length === 0
    ? ['No confirmed requirement is available yet; acceptance criteria cannot be finalised until the client answers the clarification questions.']
    : [...perRequirement, ...generic];
}

function buildFinalBrief(analysis: Analysis): string {
  const confirmed = confirmedRows(analysis);
  const missing = missingRows(analysis);
  const questions = analysis.clientQuestions;
  const scope = confirmed.length
    ? confirmed.map((row) => row.title).join('; ')
    : 'No scope is confirmed yet.';
  const open = questions.length
    ? `${questions.length} clarification questions remain, including: ${questions
        .slice(0, 3)
        .map((question) => question.question)
        .join(' ')}`
    : 'No clarification questions were generated; a manual scope review is still recommended.';
  const gaps = missing.length
    ? `Missing information still includes: ${missing.map((row) => row.title).join(', ')}.`
    : 'No essential information was detected as missing.';

  return [
    `This report records the analysis of the client request for ${analysis.projectTitle}. ${analysis.projectOverview}`,
    `Confirmed scope: ${scope}`,
    gaps,
    open,
    'Recommended next step: send the clarification questions in Section 15, confirm the answers in writing, then approve the scope, acceptance criteria, and estimate before development begins. Proposed architecture and estimates are not client-confirmed requirements.',
  ].join('\n\n');
}

/** Creates the initial report draft from the analysis. Nothing is invented as confirmed. */
export function buildReportDraft(analysis: Analysis): ReportDraft {
  const profile = detectProfile(
    [analysis.projectTitle, analysis.projectOverview, analysis.requirements.map((r) => r.title).join(' ')].join(' '),
  );
  const template = profiles[profile];
  const functional = buildFunctionalItems(analysis);
  const estimateValues = estimate(analysis, template.modules.length);
  const mixedModules = uniqueBy(
    [
      ...templateItems(template.modules, 'proposed'),
      ...analysis.deliverables.map((deliverable) =>
        item(
          deliverable.title,
          deliverable.description,
          deliverable.status === 'confirmed' ? 'confirmed' : 'proposed',
        ),
      ),
    ],
    (entry) => entry.title,
  );
  const nfr = uniqueBy([...baseNfr, ...(template.nfr ?? [])], (entry) => entry.title).map((entry) =>
    item(entry.title, entry.detail, 'proposed'),
  );
  const security = uniqueBy([...baseSecurity, ...template.security], (entry) => entry.title).map(
    (entry) => item(entry.title, entry.detail, 'proposed'),
  );
  const architecture = uniqueBy(
    [...template.architecture, ...baseArchitecture],
    (entry) => entry.title,
  ).map((entry) => item(entry.title, entry.detail, 'proposed'));

  const scopeIn = analysis.brief.confirmedScope.length
    ? [...analysis.brief.confirmedScope]
    : confirmedRows(analysis).map((row) => row.title);
  const scopeOut = [
    'Any feature, integration, or content not listed in the confirmed scope above.',
    'Ongoing maintenance, hosting, support, and third-party subscription fees unless separately agreed.',
  ];
  const assumptions = uniqueBy(
    [
      ...analysis.brief.assumptions,
      ...(template.risks ?? []).slice(0, 2),
      'The client will provide timely feedback, content, and access to any required third-party accounts.',
      'Estimates assume one language (English) unless multilingual scope is confirmed in writing.',
      'Work outside the approved scope requires a written change request and re-estimate.',
    ],
    (entry) => entry,
  ).slice(0, 8);

  return {
    projectTitle: analysis.projectTitle,
    preparedFor: 'Client (name to be confirmed)',
    version: '1.0',
    projectOverview: analysis.projectOverview,
    objectives: analysis.brief.objectives.length
      ? [...analysis.brief.objectives]
      : ['Objectives to be agreed after clarification.'],
    executiveSummary: buildExecutiveSummary(analysis, profile),
    problemStatement: buildProblemStatement(analysis),
    confirmedRequirements: confirmedRows(analysis),
    missingRequirements: missingRows(analysis),
    clarifyRequirements: clarifyRows(analysis),
    functionalRequirements: withIds('functional', functional),
    nonFunctionalRequirements: withIds('nfr', nfr),
    userRoles: withIds('role', templateItems(template.roles, 'proposed')),
    architecture: withIds('architecture', architecture),
    technicalConstraints: [...analysis.brief.technicalRequirements],
    coreModules: withIds('module', mixedModules),
    userWorkflow: [...template.workflow],
    databaseRequirements: withIds('entity', templateItems(template.entities, 'proposed')),
    securityRequirements: withIds('security', security),
    risks: withIds('risk', buildRisks(analysis)),
    clientQuestions: withIds(
      'question',
      analysis.clientQuestions.map((question) => ({
        question: question.question,
        priority: question.priority,
        reason: question.reason,
      })),
    ),
    scopeIn,
    scopeOut,
    assumptions,
    acceptanceCriteria: buildAcceptance(analysis),
    milestones: milestonePlan(),
    timeline: estimateValues.timeline,
    budget: estimateValues.budget,
    estimateNotes: estimateValues.notes,
    finalBrief: buildFinalBrief(analysis),
  };
}

/**
 * Fills fields added by newer report versions without discarding user edits.
 * Stored values always win; missing fields come from the generated draft.
 */
export function normalizeReportDraft(
  draft: ReportDraft | undefined,
  analysis: Analysis,
): ReportDraft {
  const generated = buildReportDraft(analysis);
  if (!draft) return generated;

  const stringArray = (value: unknown, fallback: string[]): string[] =>
    Array.isArray(value) ? (value as string[]) : fallback;
  const itemArray = (value: unknown, fallback: ReportItem[]): ReportItem[] =>
    Array.isArray(value) ? (value as ReportItem[]) : fallback;
  const requirementArray = (
    value: unknown,
    fallback: ReportRequirement[],
  ): ReportRequirement[] =>
    Array.isArray(value) ? (value as ReportRequirement[]) : fallback;
  const questionArray = (value: unknown, fallback: ReportQuestion[]): ReportQuestion[] =>
    Array.isArray(value) ? (value as ReportQuestion[]) : fallback;
  const milestoneArray = (value: unknown, fallback: ReportMilestone[]): ReportMilestone[] =>
    Array.isArray(value) ? (value as ReportMilestone[]) : fallback;
  const scalar = (value: unknown, fallback: string): string =>
    typeof value === 'string' ? value : fallback;

  return {
    projectTitle: scalar(draft.projectTitle, generated.projectTitle),
    preparedFor: scalar(draft.preparedFor, generated.preparedFor),
    version: scalar(draft.version, generated.version),
    projectOverview: scalar(draft.projectOverview, generated.projectOverview),
    objectives: stringArray(draft.objectives, generated.objectives),
    executiveSummary: scalar(draft.executiveSummary, generated.executiveSummary),
    problemStatement: scalar(draft.problemStatement, generated.problemStatement),
    confirmedRequirements: requirementArray(
      draft.confirmedRequirements,
      generated.confirmedRequirements,
    ),
    missingRequirements: requirementArray(draft.missingRequirements, generated.missingRequirements),
    clarifyRequirements: requirementArray(
      draft.clarifyRequirements,
      generated.clarifyRequirements,
    ),
    functionalRequirements: itemArray(
      draft.functionalRequirements,
      generated.functionalRequirements,
    ),
    nonFunctionalRequirements: itemArray(
      draft.nonFunctionalRequirements,
      generated.nonFunctionalRequirements,
    ),
    userRoles: itemArray(draft.userRoles, generated.userRoles),
    architecture: itemArray(draft.architecture, generated.architecture),
    technicalConstraints: stringArray(draft.technicalConstraints, generated.technicalConstraints),
    coreModules: itemArray(draft.coreModules, generated.coreModules),
    userWorkflow: stringArray(draft.userWorkflow, generated.userWorkflow),
    databaseRequirements: itemArray(
      draft.databaseRequirements,
      generated.databaseRequirements,
    ),
    securityRequirements: itemArray(
      draft.securityRequirements,
      generated.securityRequirements,
    ),
    risks: itemArray(draft.risks, generated.risks),
    clientQuestions: questionArray(draft.clientQuestions, generated.clientQuestions),
    scopeIn: stringArray(draft.scopeIn, generated.scopeIn),
    scopeOut: stringArray(draft.scopeOut, generated.scopeOut),
    assumptions: stringArray(draft.assumptions, generated.assumptions),
    acceptanceCriteria: stringArray(draft.acceptanceCriteria, generated.acceptanceCriteria),
    milestones: milestoneArray(draft.milestones, generated.milestones),
    timeline: scalar(draft.timeline, generated.timeline),
    budget: scalar(draft.budget, generated.budget),
    estimateNotes: stringArray(draft.estimateNotes, generated.estimateNotes),
    finalBrief: scalar(draft.finalBrief, generated.finalBrief),
  };
}

/** Preserves all existing edits and only fills fields the user left empty. */
export function fillMissingReportFields(draft: ReportDraft, analysis: Analysis): ReportDraft {
  const generated = buildReportDraft(analysis);
  const keepText = (current: string, fallback: string): string =>
    current.trim().length > 0 ? current : fallback;
  const keepArray = <T,>(current: T[], fallback: T[]): T[] =>
    current.length > 0 ? current : fallback;

  return {
    projectTitle: keepText(draft.projectTitle, generated.projectTitle),
    preparedFor: keepText(draft.preparedFor, generated.preparedFor),
    version: keepText(draft.version, generated.version),
    projectOverview: keepText(draft.projectOverview, generated.projectOverview),
    objectives: keepArray(draft.objectives, generated.objectives),
    executiveSummary: keepText(draft.executiveSummary, generated.executiveSummary),
    problemStatement: keepText(draft.problemStatement, generated.problemStatement),
    confirmedRequirements: keepArray(draft.confirmedRequirements, generated.confirmedRequirements),
    missingRequirements: keepArray(draft.missingRequirements, generated.missingRequirements),
    clarifyRequirements: keepArray(draft.clarifyRequirements, generated.clarifyRequirements),
    functionalRequirements: keepArray(
      draft.functionalRequirements,
      generated.functionalRequirements,
    ),
    nonFunctionalRequirements: keepArray(
      draft.nonFunctionalRequirements,
      generated.nonFunctionalRequirements,
    ),
    userRoles: keepArray(draft.userRoles, generated.userRoles),
    architecture: keepArray(draft.architecture, generated.architecture),
    technicalConstraints: keepArray(draft.technicalConstraints, generated.technicalConstraints),
    coreModules: keepArray(draft.coreModules, generated.coreModules),
    userWorkflow: keepArray(draft.userWorkflow, generated.userWorkflow),
    databaseRequirements: keepArray(draft.databaseRequirements, generated.databaseRequirements),
    securityRequirements: keepArray(draft.securityRequirements, generated.securityRequirements),
    risks: keepArray(draft.risks, generated.risks),
    clientQuestions: keepArray(draft.clientQuestions, generated.clientQuestions),
    scopeIn: keepArray(draft.scopeIn, generated.scopeIn),
    scopeOut: keepArray(draft.scopeOut, generated.scopeOut),
    assumptions: keepArray(draft.assumptions, generated.assumptions),
    acceptanceCriteria: keepArray(draft.acceptanceCriteria, generated.acceptanceCriteria),
    milestones: keepArray(draft.milestones, generated.milestones),
    timeline: keepText(draft.timeline, generated.timeline),
    budget: keepText(draft.budget, generated.budget),
    estimateNotes: keepArray(draft.estimateNotes, generated.estimateNotes),
    finalBrief: keepText(draft.finalBrief, generated.finalBrief),
  };
}

export { detectProfile };
