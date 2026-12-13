import type {
  Analysis,
  Category,
  ClientQuestion,
  Confidence,
  Deliverable,
  Priority,
  Requirement,
} from '../validators/analysis.js';
import { priorityRank } from '../validators/analysis.js';

/* -------------------------------------------------------------------------- */
/* Sentence utilities                                                          */
/* -------------------------------------------------------------------------- */

interface Sentence {
  text: string;
  start: number;
  end: number;
}

export function splitSentences(input: string): Sentence[] {
  const sentences: Sentence[] = [];
  const pattern = /[^\n.!?]+[.!?]*/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(input)) !== null) {
    const raw = match[0];
    const leading = raw.length - raw.trimStart().length;
    const text = raw.trim();
    if (!text) continue;
    const start = match.index + leading;
    sentences.push({ text, start, end: start + text.length });
  }
  return sentences;
}

function findSentence(
  sentences: Sentence[],
  pattern: RegExp,
): { sentence: Sentence; match: RegExpExecArray } | null {
  for (const sentence of sentences) {
    const regex = new RegExp(pattern.source, pattern.flags.replace('g', ''));
    const match = regex.exec(sentence.text);
    if (match) return { sentence, match };
  }
  return null;
}

function toTitleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function articleFor(value: string): string {
  return /^[aeiou]/i.test(value) ? 'an' : 'a';
}

/* -------------------------------------------------------------------------- */
/* Project profiles                                                            */
/* -------------------------------------------------------------------------- */

export type ProjectKey =
  | 'ecommerce'
  | 'booking'
  | 'marketplace'
  | 'mobile'
  | 'saas'
  | 'webapp'
  | 'website'
  | 'app'
  | 'generic';

interface ProjectProfile {
  key: ProjectKey;
  /** Lower-case noun phrase used in prose. */
  label: string;
  /** Display title used for the project title. */
  titleLabel: string;
  pattern: RegExp;
  deliverableTitle?: string;
}

const PROJECT_PROFILES: ProjectProfile[] = [
  {
    key: 'ecommerce',
    label: 'e-commerce website',
    titleLabel: 'E-commerce Website',
    pattern: /\b(?:e[-\s]?commerce|online\s+store|online\s+shop|webshop|web\s+shop|shopify|online\s+marketplace)\b/i,
    deliverableTitle: 'Online store website',
  },
  {
    key: 'booking',
    label: 'booking system',
    titleLabel: 'Booking System',
    pattern: /\b(?:booking\s+(?:system|website|app|platform)|reservation\s+(?:system|website|app)|appointment\s+(?:system|booking|app))\b/i,
    deliverableTitle: 'Booking system',
  },
  {
    key: 'marketplace',
    label: 'online marketplace',
    titleLabel: 'Online Marketplace',
    pattern: /\bmarketplace\b/i,
    deliverableTitle: 'Marketplace platform',
  },
  {
    key: 'mobile',
    label: 'mobile application',
    titleLabel: 'Mobile Application',
    pattern: /\b(?:mobile\s+app(?:lication)?|android\s+app|ios\s+app|iphone\s+app)\b/i,
    deliverableTitle: 'Mobile application',
  },
  {
    key: 'saas',
    label: 'SaaS web application',
    titleLabel: 'SaaS Web Application',
    pattern: /\b(?:saas|software\s+as\s+a\s+service)\b/i,
    deliverableTitle: 'SaaS web application',
  },
  {
    key: 'webapp',
    label: 'web application',
    titleLabel: 'Web Application',
    pattern: /\b(?:web\s+app(?:lication)?|platform|dashboard|portal)\b/i,
    deliverableTitle: 'Web application',
  },
  {
    key: 'website',
    label: 'website',
    titleLabel: 'Website',
    pattern: /\b(?:website|web\s+site|landing\s+page|portfolio\s+site|blog)\b/i,
    deliverableTitle: 'Website',
  },
  {
    key: 'app',
    label: 'application',
    titleLabel: 'Application',
    pattern: /\b(?:app|application)\b/i,
    deliverableTitle: 'Application',
  },
  {
    key: 'generic',
    label: 'project',
    titleLabel: 'Project Brief',
    pattern: /$^/,
  },
];

/* -------------------------------------------------------------------------- */
/* Vague terminology catalogue                                                 */
/* -------------------------------------------------------------------------- */

interface VagueDefinition {
  topic: string;
  title: string;
  pattern: RegExp;
  priority: Priority;
  description: string;
  reason: string;
  question: string;
  questionReason: string;
}

const VAGUE_DEFINITIONS: VagueDefinition[] = [
  {
    topic: 'design',
    title: 'Design direction',
    pattern: /\b(?:modern|beautiful|attractive|sleek|stylish|minimalist|aesthetic|nice[- ]looking|good[- ]looking|professional[- ]looking|clean\s+design|visual\s+style)\b/i,
    priority: 'medium',
    description: 'The request describes the design in subjective terms, but does not define a concrete visual direction.',
    reason:
      'The wording is subjective. Without examples or measurable criteria, the design cannot be evaluated or approved consistently.',
    question: 'Can you share two or three websites or designs whose visual style matches what you want?',
    questionReason: 'Design references turn a subjective preference into an actionable direction.',
  },
  {
    topic: 'performance',
    title: 'Performance expectations',
    pattern: /\b(?:fast|quick|blazing|lightning[- ]fast|high[- ]performance|load(?:s|ing)?\s+quickly|speed)\b/i,
    priority: 'high',
    description: 'The request asks for a fast experience but provides no measurable performance target.',
    reason:
      'Performance affects architecture, hosting, and acceptance testing. Without a target, "fast" cannot be verified.',
    question: 'What performance targets should the solution meet, such as page load time, response time, and expected traffic?',
    questionReason: 'Measurable targets are required to design and test performance.',
  },
  {
    topic: 'usability',
    title: 'Usability expectations',
    pattern: /\b(?:user[- ]friendly|easy[- ]to[- ]use|intuitive|simple[- ]to[- ]use|easy\s+navigation|seamless|smooth\s+experience)\b/i,
    priority: 'medium',
    description: 'The request asks for an easy experience but does not define which user tasks must be simple.',
    reason:
      'Usability is subjective until key user journeys and success criteria are defined.',
    question: 'Which user tasks must be especially easy, and how would you like usability to be evaluated?',
    questionReason: 'Specific user journeys make usability requirements testable.',
  },
  {
    topic: 'deadline',
    title: 'Deadline',
    pattern: /\b(?:as\s+soon\s+as\s+possible|asap|soon|quickly|urgent(?:ly)?|immediately|right\s+away)\b/i,
    priority: 'high',
    description: 'The request asks for fast delivery but does not state a concrete launch date.',
    reason:
      'An open-ended deadline makes planning, scope control, and resource allocation unreliable.',
    question: 'What is your target launch date, and are there any fixed deadlines or events we must work towards?',
    questionReason: 'A concrete date is needed to plan scope and delivery.',
  },
  {
    topic: 'quality',
    title: 'Quality expectations',
    pattern: /\b(?:high[- ]quality|world[- ]class|best|great|amazing|excellent|robust|reliable|good|professional)\b/i,
    priority: 'medium',
    description: 'The request uses a broad quality descriptor without acceptance criteria.',
    reason:
      'Broad quality words are not measurable and can lead to disagreement about when the work is complete.',
    question: 'What acceptance criteria or quality standard should the final deliverable meet?',
    questionReason: 'Clear acceptance criteria protect both the client and the delivery team.',
  },
  {
    topic: 'security',
    title: 'Security and compliance',
    pattern: /\b(?:secure|security|compliant|gdpr|hipaa|pci)\b/i,
    priority: 'high',
    description: 'The request mentions security or compliance without defining the required standard.',
    reason:
      'Security and compliance requirements can change architecture, vendors, and legal obligations.',
    question: 'What security or compliance requirements must be met, for example around payments, personal data, or industry regulations?',
    questionReason: 'Security obligations must be identified before architecture is chosen.',
  },
  {
    topic: 'scalability',
    title: 'Scalability expectations',
    pattern: /\b(?:scalable|scale|high\s+traffic|grow(?:th)?)\b/i,
    priority: 'medium',
    description: 'The request mentions growth or scale but does not state expected volumes.',
    reason:
      'Without expected traffic or data volumes, architecture and infrastructure cannot be sized correctly.',
    question: 'What traffic, user, or data volumes should the solution be able to support?',
    questionReason: 'Expected volumes determine architecture and infrastructure decisions.',
  },
  {
    topic: 'responsiveness',
    title: 'Device support',
    pattern: /\b(?:responsive|mobile[- ]friendly|works?\s+on\s+all\s+devices|all\s+screen\s+sizes)\b/i,
    priority: 'medium',
    description: 'The request requires multi-device support but does not list the devices or breakpoints.',
    reason:
      'Device coverage affects design, testing, and scope. The supported devices must be explicit.',
    question: 'Which devices and screen sizes must be supported, and how will responsive behaviour be tested?',
    questionReason: 'A defined device list makes responsive scope measurable.',
  },
  {
    topic: 'integrations',
    title: 'Integration requirements',
    pattern: /\b(?:integrat(?:e|ed|ion|ions)|connect(?:ed|ion)?|sync(?:ed|hronis(?:e|ation))?)\b/i,
    priority: 'medium',
    description: 'The request mentions integrations but does not name the systems or data flows.',
    reason:
      'Unnamed integrations create unknown technical effort and hidden dependencies.',
    question: 'Which specific systems or services should be integrated, and what data needs to move between them?',
    questionReason: 'Naming the systems and data flows is necessary to estimate integration work.',
  },
];

/* -------------------------------------------------------------------------- */
/* Missing-information templates                                               */
/* -------------------------------------------------------------------------- */

interface MissingTemplate {
  topic: string;
  title: string;
  description: string;
  priority: Priority;
  reason: string;
  question: string;
  questionReason: string;
}

const ECOMMERCE_MISSING: MissingTemplate[] = [
  {
    topic: 'budget',
    title: 'Budget',
    description: 'No budget or budget range is stated in the request.',
    priority: 'high',
    reason: 'Budget determines the feasible scope, platform choices, and delivery approach.',
    question: 'What is the approximate budget range for this project?',
    questionReason: 'Budget is required before scope and solution options can be recommended.',
  },
  {
    topic: 'deadline',
    title: 'Launch date',
    description: 'No target launch date or delivery milestone is stated in the request.',
    priority: 'high',
    reason: 'The launch date drives planning, scope trade-offs, and resourcing.',
    question: 'What is your target launch date, and are there any fixed deadlines?',
    questionReason: 'A launch date is required to plan delivery.',
  },
  {
    topic: 'payments',
    title: 'Payment methods',
    description: 'No payment methods, currencies, or checkout requirements are stated in the request.',
    priority: 'high',
    reason: 'Payment requirements directly affect checkout scope, compliance, and integration work.',
    question: 'Which payment methods and currencies should the store support?',
    questionReason: 'Payment options must be agreed before checkout work can be estimated.',
  },
  {
    topic: 'product-catalogue',
    title: 'Product catalogue',
    description: 'The number of products and the product categories are not stated in the request.',
    priority: 'high',
    reason: 'Catalogue size and structure determine data modelling, navigation, and content effort.',
    question: 'How many products will be listed, and what product categories should the store have?',
    questionReason: 'Catalogue size and structure are core scope drivers.',
  },
  {
    topic: 'shipping',
    title: 'Shipping and fulfilment',
    description: 'No shipping regions, delivery methods, or fulfilment rules are stated in the request.',
    priority: 'high',
    reason: 'Shipping rules affect checkout, pricing, tax, and operational integrations.',
    question: 'What shipping regions, delivery methods, and fulfilment requirements should the store support?',
    questionReason: 'Shipping and fulfilment rules are required to scope checkout and operations.',
  },
  {
    topic: 'audience',
    title: 'Target audience',
    description: 'The target customers and their locations are not stated in the request.',
    priority: 'medium',
    reason: 'The audience influences design, content, payment options, and market requirements.',
    question: 'Who is the target customer for this store, and where are they located?',
    questionReason: 'Audience and location affect design and commerce requirements.',
  },
  {
    topic: 'content',
    title: 'Product content and photography',
    description: 'Ownership of product descriptions, images, and other content is not stated in the request.',
    priority: 'medium',
    reason: 'Content readiness affects launch timing and the amount of production support required.',
    question: 'Who will provide product descriptions, images, and other launch content?',
    questionReason: 'Content ownership must be clear to plan the launch.',
  },
  {
    topic: 'integrations',
    title: 'Business system integrations',
    description: 'Any required inventory, accounting, or marketing integrations are not stated in the request.',
    priority: 'medium',
    reason: 'Unknown integrations can add significant technical effort and external dependencies.',
    question: 'Do you need integrations with inventory, accounting, marketing, or other existing systems?',
    questionReason: 'Integrations must be identified early to avoid hidden scope.',
  },
];

const WEBSITE_MISSING: MissingTemplate[] = [
  ...ECOMMERCE_MISSING.filter((item) =>
    ['budget', 'deadline', 'audience', 'content', 'integrations'].includes(item.topic),
  ),
  {
    topic: 'page-structure',
    title: 'Page structure and sitemap',
    description: 'The required pages and site structure are not stated in the request.',
    priority: 'high',
    reason: 'The sitemap defines content scope, navigation, and design effort.',
    question: 'Which pages should the website include, and how should they be organised?',
    questionReason: 'A page list and sitemap are needed to scope the website.',
  },
  {
    topic: 'design',
    title: 'Design references',
    description: 'No visual references or brand guidelines are provided.',
    priority: 'medium',
    reason: 'Without references or brand assets, the design direction is open to interpretation.',
    question: 'Do you have brand guidelines or examples of websites whose look and feel you like?',
    questionReason: 'Design references reduce subjective interpretation.',
  },
  {
    topic: 'hosting',
    title: 'Hosting and domain',
    description: 'Hosting, domain ownership, and deployment expectations are not stated in the request.',
    priority: 'medium',
    reason: 'Hosting and domain decisions affect delivery, cost, and launch responsibilities.',
    question: 'Who owns the domain and hosting, and are there any platform requirements?',
    questionReason: 'Hosting responsibilities must be agreed before launch.',
  },
];

const APP_MISSING: MissingTemplate[] = [
  {
    topic: 'purpose',
    title: 'Application purpose',
    description: 'The problem the application should solve is not clearly stated in the request.',
    priority: 'high',
    reason: 'Without a clear purpose, features and priorities cannot be defined.',
    question: 'What problem should the application solve, and what should users be able to accomplish?',
    questionReason: 'The core purpose is the foundation of the entire scope.',
  },
  {
    topic: 'audience',
    title: 'Target users',
    description: 'The intended users of the application are not stated in the request.',
    priority: 'high',
    reason: 'The target users determine the workflows, accessibility needs, and design direction.',
    question: 'Who will use the application, and what are their main goals?',
    questionReason: 'Target users shape the product requirements.',
  },
  {
    topic: 'features',
    title: 'Core features',
    description: 'The essential features and user journeys are not stated in the request.',
    priority: 'high',
    reason: 'Core features define the minimum viable scope and delivery effort.',
    question: 'Which core features must the first version include?',
    questionReason: 'Core features are required to define a deliverable MVP.',
  },
  {
    topic: 'platforms',
    title: 'Supported platforms',
    description: 'The required platforms (web, iOS, Android, or desktop) are not stated in the request.',
    priority: 'high',
    reason: 'Platform choice has a major impact on architecture, design, and cost.',
    question: 'Which platforms should the application support first (web, iOS, Android, or desktop)?',
    questionReason: 'Platform scope must be agreed before technical design.',
  },
  {
    topic: 'budget',
    title: 'Budget',
    description: 'No budget or budget range is stated in the request.',
    priority: 'high',
    reason: 'Budget determines the feasible scope and delivery approach.',
    question: 'What is the approximate budget range for this project?',
    questionReason: 'Budget is required before scope can be recommended.',
  },
  {
    topic: 'deadline',
    title: 'Launch date',
    description: 'No target launch date or delivery milestone is stated in the request.',
    priority: 'high',
    reason: 'The launch date drives planning and scope trade-offs.',
    question: 'What is your target launch date, and are there any fixed deadlines?',
    questionReason: 'A launch date is required to plan delivery.',
  },
  {
    topic: 'design',
    title: 'Design references',
    description: 'No visual references or brand guidelines are provided.',
    priority: 'medium',
    reason: 'Without references, the visual direction remains subjective.',
    question: 'Can you share examples of applications whose design you like?',
    questionReason: 'References make the design direction concrete.',
  },
  {
    topic: 'success',
    title: 'Success criteria',
    description: 'The measures of success for the application are not stated in the request.',
    priority: 'medium',
    reason: 'Success criteria are needed to evaluate whether the application meets its goal.',
    question: 'How will you measure whether the application is successful?',
    questionReason: 'Success measures guide prioritisation and acceptance.',
  },
];

const WEBAPP_MISSING: MissingTemplate[] = [
  ...APP_MISSING.filter((item) =>
    ['purpose', 'audience', 'features', 'budget', 'deadline', 'success'].includes(item.topic),
  ),
  {
    topic: 'roles',
    title: 'User roles and permissions',
    description: 'The user roles and access rules are not stated in the request.',
    priority: 'medium',
    reason: 'Roles and permissions affect the data model, security, and interface design.',
    question: 'Which user roles will use the system, and what should each role be allowed to do?',
    questionReason: 'Roles and permissions must be defined to design secure access.',
  },
  {
    topic: 'data',
    title: 'Data and integrations',
    description: 'The core data entities and external systems are not stated in the request.',
    priority: 'high',
    reason: 'The data model and integrations are fundamental architecture decisions.',
    question: 'What core data will the application manage, and which external systems must it connect to?',
    questionReason: 'Data and integrations determine architecture and effort.',
  },
  {
    topic: 'auth',
    title: 'Authentication requirements',
    description: 'Login, account, and authentication requirements are not stated in the request.',
    priority: 'medium',
    reason: 'Authentication affects security, user experience, and implementation scope.',
    question: 'Should users have accounts, and what sign-in methods should be supported?',
    questionReason: 'Authentication requirements must be agreed before building access control.',
  },
];

const BOOKING_MISSING: MissingTemplate[] = [
  ...APP_MISSING.filter((item) =>
    ['audience', 'budget', 'deadline', 'design'].includes(item.topic),
  ),
  {
    topic: 'services',
    title: 'Bookable services and availability',
    description: 'The services, staff, and availability rules are not stated in the request.',
    priority: 'high',
    reason: 'Availability rules define the core scheduling logic and user experience.',
    question: 'What services can be booked, and what availability rules apply?',
    questionReason: 'Services and availability rules are the core of a booking system.',
  },
  {
    topic: 'payments',
    title: 'Booking payments',
    description: 'Whether bookings require payment or deposits is not stated in the request.',
    priority: 'high',
    reason: 'Payment requirements affect checkout, cancellation policy, and integrations.',
    question: 'Should customers pay when booking, and which payment methods are required?',
    questionReason: 'Payment rules must be agreed before checkout work is estimated.',
  },
  {
    topic: 'notifications',
    title: 'Notifications and reminders',
    description: 'Confirmation and reminder requirements are not stated in the request.',
    priority: 'medium',
    reason: 'Notifications affect integration and messaging scope.',
    question: 'What confirmation and reminder messages should be sent, and by email or SMS?',
    questionReason: 'Notification channels and timing must be agreed.',
  },
];

function missingTemplatesFor(profile: ProjectProfile): MissingTemplate[] {
  switch (profile.key) {
    case 'ecommerce':
      return ECOMMERCE_MISSING;
    case 'booking':
      return BOOKING_MISSING;
    case 'marketplace':
      return [...ECOMMERCE_MISSING, ...WEBAPP_MISSING.filter((item) => item.topic === 'roles')];
    case 'mobile':
      return [
        ...APP_MISSING.filter((item) => item.topic !== 'design'),
        {
          topic: 'platforms',
          title: 'Target platforms',
          description: 'The required mobile platforms (iOS, Android, or both) are not stated in the request.',
          priority: 'high',
          reason: 'Platform choice affects architecture, design, testing, and release effort.',
          question: 'Should the app support iOS, Android, or both platforms?',
          questionReason: 'Mobile platform scope is a major cost and architecture driver.',
        },
        {
          topic: 'auth',
          title: 'Authentication',
          description: 'Account and sign-in requirements are not stated in the request.',
          priority: 'medium',
          reason: 'Authentication affects security and the user experience.',
          question: 'Should users create accounts, and which sign-in methods should be supported?',
          questionReason: 'Authentication requirements must be agreed early.',
        },
      ];
    case 'saas':
    case 'webapp':
      return WEBAPP_MISSING;
    case 'website':
      return WEBSITE_MISSING;
    case 'app':
    case 'generic':
      return APP_MISSING;
    default:
      return APP_MISSING;
  }
}

/* -------------------------------------------------------------------------- */
/* Analyzer                                                                    */
/* -------------------------------------------------------------------------- */

const FEATURE_PATTERNS = [
  /\b(?:must|should|will|needs?\s+to|has\s+to|have\s+to)\s+(?:include|support|have|allow|let|provide|offer)\s+(.+)/i,
  /\b(?:includes?|including|with|featuring)\s+(.+)/i,
];

const CONCRETE_FEATURE_WORDS =
  /\b(?:payment|payments|checkout|cart|catalog(?:ue)?|product|products|shipping|delivery|login|account|accounts|dashboard|search|filter|inventory|notification|notifications|api|integration|integrations|report|reports|admin|booking|calendar|email|sms|upload|download|export|import|map|chat|review|reviews|rating|ratings|subscription|subscriptions|invoice|invoices|order|orders|customer|customers|profile|profiles|analytics|roles|permissions|authentication|database|mobile|ios|android|payment gateway|discount|coupon|coupons|wishlist|tax|taxes)\b/i;

const TECHNOLOGY_PATTERN =
  /\b(React|Next\.js|Vue(?:\.js)?|Angular|Svelte|Node\.js|Express|Django|Flask|Laravel|Ruby on Rails|WordPress|WooCommerce|Shopify|Stripe|PayPal|AWS|Azure|Google Cloud|Firebase|Supabase|PostgreSQL|MySQL|MongoDB|GraphQL|REST)\b/i;

function detectProfile(sentences: Sentence[]): {
  profile: ProjectProfile;
  sentence: Sentence | null;
} {
  for (const profile of PROJECT_PROFILES) {
    if (profile.key === 'generic') continue;
    const found = findSentence(sentences, profile.pattern);
    if (found) return { profile, sentence: found.sentence };
  }
  return { profile: PROJECT_PROFILES[PROJECT_PROFILES.length - 1]!, sentence: null };
}

function detectBusiness(sentences: Sentence[]): { business: string; sentence: Sentence } | null {
  const patterns = [
    /\bfor\s+(?:my|our|a|an)\s+([a-z][a-z0-9 &'’\-]{1,50}?)\s+(?:business|company|brand|store|shop|startup|organization|organisation|practice|studio)\b/i,
    /\b(?:my|our)\s+([a-z][a-z0-9 &'’\-]{1,50}?)\s+(?:business|company|brand|store|shop|startup|organization|organisation|practice|studio)\b/i,
    /\bfor\s+([a-z][a-z0-9 &'’\-]{2,50}?)\s+(?:business|company|brand|store|shop|startup|organization|organisation|practice|studio)\b/i,
  ];
  for (const sentence of sentences) {
    for (const pattern of patterns) {
      const match = new RegExp(pattern.source, pattern.flags.replace('g', '')).exec(sentence.text);
      const captured = match?.[1]?.trim();
      if (captured && captured.length >= 2) {
        return { business: captured, sentence };
      }
    }
  }
  return null;
}

function normalizeTitle(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function cleanFeatureItem(value: string): string {
  return value
    .replace(/^[\s,;:-]+/, '')
    .replace(/[\s,;:.!?]+$/, '')
    .replace(/^(?:a|an|the)\s+/i, '')
    .replace(/\s+for\s+(?:my|our|a|an)\s+[a-z0-9 &'’\-]{1,50}\s+(?:business|company|brand|store|shop|startup|organization|organisation)\s*$/i, '')
    .trim();
}

function isVagueOnly(value: string): boolean {
  const hasVague = VAGUE_DEFINITIONS.some((definition) => {
    const pattern = new RegExp(definition.pattern.source, definition.pattern.flags.replace('g', ''));
    return pattern.test(value);
  });
  return hasVague && !CONCRETE_FEATURE_WORDS.test(value);
}

function splitFeatureList(value: string): string[] {
  return value
    .split(/\s*(?:,|;|\band\b|\bor\b|\bplus\b|\balso\b)\s*/i)
    .map(cleanFeatureItem)
    .filter((item) => item.length >= 2 && item.length <= 100);
}

function markTopicsFromText(text: string, topics: Set<string>): void {
  if (/\b(?:payment|payments|checkout|stripe|paypal|card|cards)\b/i.test(text)) topics.add('payments');
  if (/\b(?:shipping|delivery|fulfil(?:l)?ment|courier)\b/i.test(text)) topics.add('shipping');
  if (/\b(?:product\s+catalog(?:ue)?|catalog(?:ue)?|products?|inventory)\b/i.test(text)) {
    topics.add('product-catalogue');
  }
  if (/\b(?:target\s+(?:audience|users?|customers?)|audience)\b/i.test(text)) topics.add('audience');
  if (/\b(?:content|copy|photography|images?|product\s+photos?)\b/i.test(text)) topics.add('content');
  if (/\b(?:design|brand|visual|logo)\b/i.test(text)) topics.add('design');
  if (/\b(?:ios|android|mobile|desktop|platform)\b/i.test(text)) topics.add('platforms');
  if (/\b(?:login|sign[- ]?in|authentication|account|accounts|user\s+roles?|permissions?)\b/i.test(text)) {
    topics.add('auth');
  }
  if (/\b(?:integration|integrations|integrate|api|webhook|sync)\b/i.test(text)) {
    topics.add('integrations');
  }
  if (/\b(?:hosting|domain|deploy(?:ment)?)\b/i.test(text)) topics.add('hosting');
  if (/\b(?:success\s+criteria|measure\s+success|kpi|metrics?)\b/i.test(text)) topics.add('success');
  if (/\b(?:page|pages|sitemap|navigation)\b/i.test(text)) topics.add('page-structure');
}

interface ConflictDefinition {
  topic: string;
  title: string;
  description: string;
  reason: string;
  question: string;
  questionReason: string;
  test: (text: string) => boolean;
}

const CONFLICTS: ConflictDefinition[] = [
  {
    topic: 'page-structure',
    title: 'Conflicting page structure',
    description:
      'The request asks for a single page while also asking for a separate page for each product.',
    reason:
      'These statements describe incompatible page structures. One approach must be chosen before design and development can proceed.',
    question: 'Should the site use a single-page layout or a separate page for each product?',
    questionReason: 'The page structure must be resolved before navigation and design can be finalised.',
    test: (text) =>
      /\b(?:one|single|only\s+one)\s+page\b/i.test(text) &&
      /\b(?:separate|individual|dedicated|its\s+own)\s+pages?\b/i.test(text) &&
      /\bproducts?\b/i.test(text),
  },
  {
    topic: 'page-structure',
    title: 'Conflicting scope size',
    description:
      'The request describes the project as small or single-page while also listing a large, multi-section scope.',
    reason:
      'The stated scope size conflicts with the requested features. This affects budget, timeline, and what can realistically be delivered.',
    question: 'Should we prioritise a small first release, or is the larger scope required for launch?',
    questionReason: 'Scope size must be agreed to plan a realistic delivery.',
    test: (text) =>
      /\b(?:one|single|only\s+one)\s+page\b/i.test(text) &&
      /\b(?:every|all)\s+(?:product|category|user)\b/i.test(text),
  },
];

export interface RuleAnalysisResult {
  analysis: Analysis;
  meta: {
    mode: 'rules';
    provider: 'rules';
    model: string;
    disclaimer: string;
  };
}

export function analyzeWithRules(input: string): RuleAnalysisResult {
  const text = input.trim();
  const sentences = splitSentences(text);
  const requirements: Requirement[] = [];
  const questions: ClientQuestion[] = [];
  const deliverables: Deliverable[] = [];
  const coveredTopics = new Set<string>();
  const requirementByTitle = new Map<string, Requirement>();
  const missingByTopic = new Map<string, Requirement>();
  const questionKeys = new Set<string>();
  const deliverableTitles = new Set<string>();

  let requirementCounter = 0;
  let questionCounter = 0;
  let deliverableCounter = 0;

  const addRequirement = (
    data: Omit<Requirement, 'id' | 'evidenceStatus' | 'sourcePosition'>,
  ): Requirement => {
    const key = `${data.category}:${normalizeTitle(data.title)}`;
    const existing = requirementByTitle.get(key);
    if (existing) return existing;

    requirementCounter += 1;
    const requirement: Requirement = {
      ...data,
      id: `req-${requirementCounter}`,
      flags: [...(data.flags ?? [])],
    };
    requirementByTitle.set(key, requirement);
    requirements.push(requirement);
    // Only verified-scope statements may imply covered topics. Descriptions are
    // intentionally excluded: they contain explanatory words (e.g. "delivery")
    // that must not suppress genuine missing-information findings.
    if (data.category === 'confirmed' && data.evidence) {
      markTopicsFromText(data.evidence, coveredTopics);
    }
    return requirement;
  };

  const addQuestion = (
    requirement: Requirement,
    question: string,
    reason: string,
    priority: Priority,
  ): void => {
    const key = normalizeTitle(question);
    if (questionKeys.has(key)) return;
    questionKeys.add(key);
    questionCounter += 1;
    questions.push({
      id: `question-${questionCounter}`,
      question,
      relatedRequirementId: requirement.id,
      priority,
      reason,
    });
  };

  const addDeliverable = (data: Omit<Deliverable, 'id'>): Deliverable | null => {
    const key = normalizeTitle(data.title);
    if (deliverableTitles.has(key)) return null;
    deliverableTitles.add(key);
    deliverableCounter += 1;
    const deliverable: Deliverable = { ...data, id: `deliverable-${deliverableCounter}` };
    deliverables.push(deliverable);
    return deliverable;
  };

  /* ---------------------------------------------------------------------- */
  /* 1. Project type and business domain                                     */
  /* ---------------------------------------------------------------------- */

  const { profile, sentence: projectSentence } = detectProfile(sentences);
  let projectTypeRequirement: Requirement | null = null;

  if (projectSentence && profile.key !== 'generic') {
    projectTypeRequirement = addRequirement({
      title: `Project type: ${profile.titleLabel}`,
      description: `The client explicitly requested ${articleFor(profile.label)} ${profile.label}.`,
      category: 'confirmed',
      evidence: projectSentence.text,
      confidence: 'high',
      priority: 'high',
      reason: 'The project type is explicitly stated in the request.',
      flags: ['explicit'],
    });
  }

  const businessMatch = detectBusiness(sentences);
  if (businessMatch) {
    addRequirement({
      title: `Business domain: ${toTitleCase(businessMatch.business)}`,
      description: `The client identified the business or organisation as a ${businessMatch.business} business.`,
      category: 'confirmed',
      evidence: businessMatch.sentence.text,
      confidence: 'high',
      priority: 'medium',
      reason: 'The business domain is explicitly stated in the request.',
      flags: ['explicit'],
    });
  }

  /* ---------------------------------------------------------------------- */
  /* 2. Explicit conflicts                                                   */
  /* ---------------------------------------------------------------------- */

  for (const conflict of CONFLICTS) {
    if (!conflict.test(text)) continue;
    const evidenceSentence =
      findSentence(sentences, /\b(?:one|single|only\s+one)\s+page\b/i)?.sentence ??
      findSentence(sentences, /\b(?:separate|individual|dedicated)\s+pages?\b/i)?.sentence ??
      sentences[0];

    if (!evidenceSentence) continue;

    const requirement = addRequirement({
      title: conflict.title,
      description: conflict.description,
      category: 'unclear',
      evidence: evidenceSentence.text,
      confidence: 'low',
      priority: 'high',
      reason: conflict.reason,
      flags: ['conflict'],
    });
    addQuestion(requirement, conflict.question, conflict.questionReason, 'high');
    coveredTopics.add(conflict.topic);
  }

  /* ---------------------------------------------------------------------- */
  /* 3. Vague terminology                                                    */
  /* ---------------------------------------------------------------------- */

  for (const definition of VAGUE_DEFINITIONS) {
    if (coveredTopics.has(definition.topic)) continue;
    const found = findSentence(sentences, definition.pattern);
    if (!found) continue;

    const matchedText = found.match[0];
    const requirement = addRequirement({
      title: `${definition.title} ("${matchedText}")`,
      description: definition.description,
      category: 'unclear',
      evidence: found.sentence.text,
      confidence: 'low',
      priority: definition.priority,
      reason: definition.reason,
      flags: ['vague-requirement'],
    });
    addQuestion(requirement, definition.question, definition.questionReason, definition.priority);
    coveredTopics.add(definition.topic);
  }

  /* ---------------------------------------------------------------------- */
  /* 4. Explicitly stated features                                           */
  /* ---------------------------------------------------------------------- */

  for (const sentence of sentences) {
    for (const pattern of FEATURE_PATTERNS) {
      const match = new RegExp(pattern.source, pattern.flags.replace('g', '')).exec(sentence.text);
      if (!match) continue;

      const captured = match[1];
      if (!captured) continue;

      for (const item of splitFeatureList(captured)) {
        if (isVagueOnly(item)) continue;
        if (item.length < 3) continue;
        if (TECHNOLOGY_PATTERN.test(item)) {
          addRequirement({
            title: `Technical requirement: ${toTitleCase(item)}`,
            description: `The request explicitly mentions ${item} as part of the implementation.`,
            category: 'confirmed',
            evidence: sentence.text,
            confidence: 'high',
            priority: 'medium',
            reason: 'The technology is explicitly stated in the request.',
            flags: ['explicit', 'technology'],
          });
          coveredTopics.add('technology');
          continue;
        }

        addRequirement({
          title: `Feature: ${toTitleCase(item)}`,
          description: `The request explicitly mentions "${item}" as part of the scope.`,
          category: 'confirmed',
          evidence: sentence.text,
          confidence: 'high',
          priority: 'medium',
          reason: 'This feature is explicitly stated in the request.',
          flags: ['explicit'],
        });
        markTopicsFromText(item, coveredTopics);
      }
    }
  }

  /* ---------------------------------------------------------------------- */
  /* 5. Explicit budget, deadline, audience and platforms                    */
  /* ---------------------------------------------------------------------- */

  const budgetSentence = findSentence(
    sentences,
    /(?:budget(?:\s*(?:is|of|:))?\s*(?:around|about|approximately|up\s+to|under|max(?:imum)?)?\s*)?([$€£₹]\s?\d[\d,.]*(?:\s?(?:k|thousand|million))?)/i,
  );
  const numericBudgetSentence = findSentence(
    sentences,
    /\bbudget\b[^.!?\n]{0,30}?\b(\d[\d,.]*)\s*(?:usd|eur|gbp|inr|dollars?|euros?|pounds?)?/i,
  );
  const budgetMatch = budgetSentence ?? numericBudgetSentence;
  if (budgetMatch && !coveredTopics.has('budget')) {
    const amount = budgetMatch.match[1]?.trim();
    if (amount) {
      addRequirement({
        title: `Budget: ${amount}`,
        description: `The request explicitly states a budget of ${amount}.`,
        category: 'confirmed',
        evidence: budgetMatch.sentence.text,
        confidence: 'high',
        priority: 'high',
        reason: 'A budget figure is explicitly stated in the request.',
        flags: ['explicit'],
      });
      coveredTopics.add('budget');
    }
  }

  const deadlineSentence = findSentence(
    sentences,
    /\b(?:deadline|launch(?:ing)?|go[-\s]?live|deliver(?:y)?)\b[^.!?\n]{0,50}?\b(?:by|on|is|in)\b\s*([^.!?\n]+)/i,
  );
  const explicitDateSentence = findSentence(
    sentences,
    /\b(?:by|on|before)\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|q[1-4]|\d{4})\b/i,
  );
  if (!coveredTopics.has('deadline')) {
    const deadlineMatch = deadlineSentence ?? explicitDateSentence;
    if (deadlineMatch) {
      addRequirement({
        title: 'Deadline',
        description: `The request references a deadline or delivery timing: "${deadlineMatch.sentence.text}".`,
        category: 'confirmed',
        evidence: deadlineMatch.sentence.text,
        confidence: 'medium',
        priority: 'high',
        reason: 'A timing reference is explicitly present, though the exact commitment should be confirmed.',
        flags: ['explicit'],
      });
      coveredTopics.add('deadline');
    }
  }

  const audienceMatch = findSentence(
    sentences,
    /\btarget(?:ed)?\s+(?:audience|users?|customers?)\s+(?:is|are|:)\s*([^.!?\n]+)/i,
  );
  if (audienceMatch) {
    const audience = audienceMatch.match[1]?.trim();
    if (audience) {
      addRequirement({
        title: `Target audience: ${toTitleCase(audience).slice(0, 120)}`,
        description: `The request explicitly identifies the target audience as ${audience}.`,
        category: 'confirmed',
        evidence: audienceMatch.sentence.text,
        confidence: 'high',
        priority: 'medium',
        reason: 'The target audience is explicitly stated in the request.',
        flags: ['explicit'],
      });
      coveredTopics.add('audience');
    }
  }

  const platformMatch = findSentence(
    sentences,
    /\b(?:ios|android|windows|macos|desktop|web|mobile)\b[^.!?\n]{0,40}\b(?:and|&|\/)\b[^.!?\n]{0,40}\b(?:ios|android|windows|macos|desktop|web|mobile)\b/i,
  );
  if (platformMatch && !coveredTopics.has('platforms')) {
    addRequirement({
      title: 'Supported platforms',
      description: `The request explicitly mentions platform support: "${platformMatch.sentence.text}".`,
      category: 'confirmed',
      evidence: platformMatch.sentence.text,
      confidence: 'medium',
      priority: 'high',
      reason: 'Platform support is explicitly mentioned in the request.',
      flags: ['explicit'],
    });
    coveredTopics.add('platforms');
  }

  // Explicitly named technology anywhere in the request.
  const technologyMatch = findSentence(sentences, TECHNOLOGY_PATTERN);
  if (technologyMatch && !coveredTopics.has('technology')) {
    const technology = technologyMatch.match[0]?.trim();
    if (technology) {
      addRequirement({
        title: `Technical requirement: ${technology}`,
        description: `The request explicitly names ${technology} as part of the solution.`,
        category: 'confirmed',
        evidence: technologyMatch.sentence.text,
        confidence: 'high',
        priority: 'medium',
        reason: 'The technology is explicitly stated in the request.',
        flags: ['explicit', 'technology'],
      });
      coveredTopics.add('technology');
    }
  }

  /* ---------------------------------------------------------------------- */
  /* 6. Missing information from project-aware templates                     */
  /* ---------------------------------------------------------------------- */

  for (const template of missingTemplatesFor(profile)) {
    if (coveredTopics.has(template.topic)) continue;
    const requirement = addRequirement({
      title: template.title,
      description: template.description,
      category: 'missing',
      evidence: null,
      confidence: null,
      priority: template.priority,
      reason: template.reason,
      flags: ['not-stated'],
    });
    addQuestion(requirement, template.question, template.questionReason, template.priority);
    missingByTopic.set(template.topic, requirement);
    coveredTopics.add(template.topic);
  }

  /* ---------------------------------------------------------------------- */
  /* 7. Deliverables                                                         */
  /* ---------------------------------------------------------------------- */

  if (profile.deliverableTitle && projectTypeRequirement) {
    addDeliverable({
      title: profile.deliverableTitle,
      description: `The primary deliverable explicitly requested by the client: ${profile.deliverableTitle.toLowerCase()}.`,
      status: 'confirmed',
      priority: 'high',
      sourceRequirementId: projectTypeRequirement.id,
    });
  }

  const proposedFromMissing: Array<{ topics: string[]; title: string; description: string; priority: Priority }> = [
    {
      topics: ['payments'],
      title: 'Payment integration',
      description: 'Checkout and payment processing, pending confirmation of providers and currencies.',
      priority: 'high',
    },
    {
      topics: ['product-catalogue'],
      title: 'Product catalogue structure',
      description: 'Product data model, categories, and catalogue pages, pending catalogue size and structure.',
      priority: 'high',
    },
    {
      topics: ['shipping'],
      title: 'Shipping and fulfilment setup',
      description: 'Shipping rules and fulfilment configuration, pending delivery requirements.',
      priority: 'high',
    },
    {
      topics: ['design'],
      title: 'Design direction and UI concept',
      description: 'Visual direction and interface concept, pending approved references.',
      priority: 'medium',
    },
    {
      topics: ['content'],
      title: 'Content preparation',
      description: 'Copy, imagery, and product content migration, pending content ownership.',
      priority: 'medium',
    },
    {
      topics: ['integrations'],
      title: 'Third-party integrations',
      description: 'Connections to external systems, pending a confirmed integration list.',
      priority: 'medium',
    },
    {
      topics: ['auth'],
      title: 'User authentication',
      description: 'Account and sign-in functionality, pending agreed authentication requirements.',
      priority: 'medium',
    },
    {
      topics: ['features', 'purpose'],
      title: 'Core feature specification',
      description: 'Defined MVP feature set, pending the client\'s core workflows and priorities.',
      priority: 'high',
    },
  ];

  for (const proposed of proposedFromMissing) {
    if (!proposed.topics.some((topic) => coveredTopics.has(topic))) continue;
    const source = proposed.topics
      .map((topic) => missingByTopic.get(topic))
      .find((requirement): requirement is Requirement => Boolean(requirement));
    addDeliverable({
      title: proposed.title,
      description: proposed.description,
      status: 'proposed',
      priority: proposed.priority,
      sourceRequirementId: source?.id ?? null,
    });
  }

  /* ---------------------------------------------------------------------- */
  /* 8. Order requirements and questions                                     */
  /* ---------------------------------------------------------------------- */

  const categoryOrder: Record<Category, number> = { confirmed: 0, unclear: 1, missing: 2 };
  requirements.sort((a, b) => {
    if (a.category !== b.category) return categoryOrder[a.category] - categoryOrder[b.category];
    return priorityRank[a.priority] - priorityRank[b.priority];
  });

  questions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  /* ---------------------------------------------------------------------- */
  /* 9. Brief                                                                */
  /* ---------------------------------------------------------------------- */

  const confirmed = requirements.filter((requirement) => requirement.category === 'confirmed');
  const unclear = requirements.filter((requirement) => requirement.category === 'unclear');
  const missing = requirements.filter((requirement) => requirement.category === 'missing');
  const businessLabel = businessMatch ? `${toTitleCase(businessMatch.business)} business` : null;

  const projectTitle = businessMatch
    ? `${profile.titleLabel} for a ${toTitleCase(businessMatch.business)} Business`
    : profile.titleLabel;

  const overview = [
    `The client is requesting ${articleFor(profile.label)} ${profile.label}${businessLabel ? ` for a ${businessLabel}` : ''}.`,
    `${unclear.length} requirement${unclear.length === 1 ? '' : 's'} remain unclear and ${missing.length} item${missing.length === 1 ? '' : 's'} are missing from the request.`,
    'These points must be clarified before the brief can be treated as a final scope. No missing details have been assumed.',
  ].join(' ');

  const targetUsers = confirmed
    .filter((requirement) => requirement.title.toLowerCase().startsWith('target audience'))
    .map((requirement) => requirement.description);

  const technicalRequirements = confirmed
    .filter(
      (requirement) =>
        requirement.flags?.includes('technology') ||
        requirement.title.toLowerCase().startsWith('technical requirement'),
    )
    .map((requirement) => requirement.title.replace(/^Technical requirement:\s*/i, ''));

  const constraints = confirmed
    .filter((requirement) =>
      /^(?:budget|deadline)/i.test(requirement.title),
    )
    .map((requirement) => `${requirement.title}: ${requirement.description}`);

  const risks = [...unclear, ...missing]
    .filter((requirement) => requirement.priority === 'high')
    .slice(0, 6)
    .map(
      (requirement) =>
        `${requirement.title} is not yet defined, which may block accurate estimation, architecture, or delivery planning.`,
    );

  const pendingDecisions = [...unclear, ...missing].map(
    (requirement) => `${requirement.title} — awaiting client confirmation.`,
  );

  const analysis: Analysis = {
    projectTitle,
    projectOverview: overview,
    requirements,
    clientQuestions: questions,
    deliverables,
    brief: {
      objectives: [
        `Define and confirm the scope for the ${profile.label}${businessLabel ? ` for the ${businessLabel}` : ''}.`,
        'Resolve unclear requirements and missing information before estimation and implementation.',
        'Keep confirmed facts, interpretations, and pending decisions clearly separated.',
      ],
      targetUsers,
      confirmedScope: confirmed.map((requirement) => requirement.title),
      technicalRequirements,
      constraints,
      dependencies: [],
      risks,
      pendingDecisions,
      assumptions: [],
    },
  };

  return {
    analysis,
    meta: {
      mode: 'rules',
      provider: 'rules',
      model: 'briefready-rules-v1',
      disclaimer:
        'Rule-based development mode. This deterministic analysis detects explicit facts and common gaps; it is not a full LLM assessment. Configure an AI provider for deeper analysis.',
    },
  };
}
