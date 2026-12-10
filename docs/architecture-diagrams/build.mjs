// Builds the architecture diagrams PDF straight from prd/04-architecture.md.
// Every Mermaid block is rendered as written; only styling is added here.
//
//   MERMAID_JS=<path to mermaid.min.js> node docs/architecture-diagrams/build.mjs
//
// Needs Playwright (global @playwright/cli is enough) and mermaid@11's dist/mermaid.min.js.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const SRC = path.join(ROOT, 'prd', '04-architecture.md');
const OUT = path.join(HERE, 'wellora-architecture-diagrams');
const SHOTS = process.env.SHOTS_DIR;
const MERMAID_JS = process.env.MERMAID_JS;
if (!MERMAID_JS || !fs.existsSync(MERMAID_JS)) throw new Error('Set MERMAID_JS to mermaid.min.js (npm i mermaid@11).');

// ---------------------------------------------------------------- markdown helpers
const md = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) =>
  esc(s.replace(/<a id="[^"]*"><\/a>/g, ''))
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

/** Text of the section that starts with this exact heading line, up to the next heading of the same or higher level. */
function section(heading) {
  const lines = md.split('\n');
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) throw new Error(`Heading not found: ${heading}`);
  const level = heading.match(/^#+/)[0].length;
  let end = lines.findIndex((l, i) => i > start && /^#+ /.test(l) && l.match(/^#+/)[0].length <= level);
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end).join('\n');
}
const mermaidIn = (text) => {
  const m = text.match(/```mermaid\n([\s\S]*?)```/);
  if (!m) throw new Error('No mermaid block');
  return m[1];
};
/** First markdown table in text whose header starts with `firstHeader`. Returns [header, ...rows]. */
function table(text, firstHeader) {
  const lines = text.split('\n');
  const i = lines.findIndex((l) => l.startsWith(`| ${firstHeader}`));
  if (i < 0) throw new Error(`Table not found: ${firstHeader}`);
  const rows = [];
  for (let j = i; j < lines.length && lines[j].startsWith('|'); j++) {
    if (/^\|\s*:?-+/.test(lines[j])) continue;
    rows.push(lines[j].slice(1, -1).split(' | ').map((c) => c.replace(/^\s*\|?\s*|\s*\|?\s*$/g, '')));
  }
  return rows;
}
const tableHtml = (rows, cls = '') =>
  `<table class="${cls}"><thead><tr>${rows[0].map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .slice(1)
    .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
const ruleLine = (label) => {
  const line = md.split('\n').find((l) => l.startsWith(`**${label}:**`));
  if (!line) throw new Error(`Rule not found: ${label}`);
  return inline(line);
};

// Other PRD files, for the context pages before the diagrams and the caveats after them.
const readMd = (f) => fs.readFileSync(path.join(ROOT, 'prd', f), 'utf8').replace(/\r\n/g, '\n');
const stackMd = readMd('02-tech-stack.md');
const reqMd = readMd('03-requirements.md');
const riskMd = readMd('06-assumptions-risks-questions.md');
/** Every anchored table row in a file, keyed by its ID (FR-12, NFR-3, Q-9 ...). */
const rowsById = (text) =>
  Object.fromEntries(
    text
      .split('\n')
      .filter((l) => /^\| <a id="/.test(l))
      .map((l) => {
        const cells = l.slice(1, -1).split(' | ').map((c) => c.trim());
        return [cells[0].replace(/<a id="[^"]*"><\/a>/, '').trim(), cells];
      }),
  );
const boldLine = (text, label) => {
  const line = text.split('\n').find((l) => l.startsWith(`**${label}:**`));
  if (!line) throw new Error(`Line not found: ${label}`);
  return inline(line);
};
const plain = (rows) => tableHtml(rows);
const status = (s) => {
  const cls = /^Contradicted/.test(s) ? 'bad' : /^(Unverified|Partly|Assumed|Open)/.test(s) ? 'warn' : 'ok';
  return `<span class="st ${cls}">${s}</span>`;
};
/** Table whose cells may hold trusted HTML (used for status chips). */
const htmlTable = (rows, cls = '') =>
  `<table class="${cls}"><thead><tr>${rows[0].map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .slice(1)
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;

// ---------------------------------------------------------------- pages
const high = section('## High-level architecture');
const cpTable = table(section('## Critical path views'), 'Path');
const cpMeta = Object.fromEntries(cpTable.slice(1).map(([p, req, comp]) => [p.match(/CP-\d+/)[0], { req: inline(req), comp: inline(comp) }]));

const pages = [];

// ---------- front: stack, research, decisions, requirements
pages.push({
  section: 'Context',
  title: 'Tech stack',
  meta: `<span>${boldLine(stackMd, 'Constraints that shape every choice')} Full rationale in prd/02-tech-stack.md.</span>`,
  html: tableHtml(table(stackMd, 'Layer'), 'stack'),
});

pages.push({
  section: 'Context',
  title: 'Provider research: video and payments',
  meta: 'Options compared before choosing. Prices checked 8 December 2026 from vendor pages unless marked.',
  html: `
  <div class="caption"><b>Video</b> (sessions run inside Wellora through the provider's SDK)</div>
  ${plain([
    ['Option', 'Pricing', 'Fit', 'Caveats'],
    ['Daily (chosen)', '10,000 free participant-min/month, then ~$0.004/min', 'Private room per booking via API; embeddable call screen and React SDK; per-person expiring tokens; attendance webhooks', 'Overage rate from third-party pages; no African media region'],
    ['Whereby Embedded', 'Free 2,000 min; $9.99/month + $0.004/min', 'Rooms by API, embeddable', 'Free tier covers only ~20 sessions a month'],
    ['Zoom Video SDK', '10,000 free min, then $0.0035/min', 'SDK only: we build the call screen', 'Web SDK quality complaints (360p default); reports of US routing despite EU settings'],
    ['Zoom Meetings API', '~$14–17 per licensed host per month', 'Familiar to users; meetings by API', 'Paid seat per practitioner (10 ≈ $150+/month, over budget); clients may need the Zoom app'],
  ])}
  <div class="caption gap"><b>Payments</b></div>
  ${plain([
    ['Option', 'Pricing', 'Fit', 'Caveats'],
    ['Paystack (chosen)', 'Local cards 1.5% + ₦100, capped at ₦2,000; international 3.9% + ₦100; transfers ₦10–50 + ₦50 stamp duty at ₦10,000+', 'Checkout, reusable card authorization, refunds API, manual payouts, Transfers API', 'Transfers need a registered business, manual payouts on and transfer OTP off'],
    ['Flutterwave', 'Reported ~2% local; cap disputed', 'Recurring charges and transfers exist', 'Pricing conflicts across sources; generally higher than Paystack locally'],
  ])}
  <div class="caption gap"><b>Does Daily work from Nigeria?</b></div>
  <div class="facts">
    <p><b>Reviews:</b> G2 4.5/5 (64 reviews), SaaSworthy 4.7/5 (55). Praised for a simple SDK and reliable calls; complaints are occasional audio issues and slow support.</p>
    <p><b>Reliability:</b> high uptime; one review counted two incidents in six months, each under 18 minutes. Automatic failover to backup domains added in 2026.</p>
    <p><b>Servers:</b> ~10 AWS regions including Frankfurt; no African region. The room's <code>geo</code> setting can pin a region.</p>
    <p><b>Latency:</b> a measured Lagos→London hop was ~93 ms round trip, so expect roughly 100–150 ms each way. No Nigeria-specific reviews were found.</p>
    <p><b>Pilot sizing:</b> a 50-minute two-person session uses 100 participant-minutes, so the free tier covers ~100 sessions a month; ~$0.40 per session above that.</p>
    <p><b>Verdict:</b> good enough for the pilot, unproven from Nigeria. Real calls from Lagos on MTN, Airtel and Glo are tested before building on it; <code>VideoProvider</code> allows a switch.</p>
  </div>`,
});

pages.push({
  section: 'Context',
  title: 'Other services and running cost',
  meta: 'Supporting services, then the monthly estimate at pilot size (15 practitioners, 150 sessions) and at 10x.',
  html: `
  ${plain([
    ['Service', 'Purpose', 'Pricing', 'Watch out for'],
    ['Railway Pro', 'Web, API, worker, Postgres, Redis', '$20/month incl. $20 usage; RAM ~$10/GB-month, CPU ~$20/vCPU-month', 'Regions: US West, US East, EU West (Amsterdam), Singapore. None in Africa'],
    ['Railway Storage Buckets', 'Practitioner documents, certificates, chat voice notes', '$0.015 per GB-month; bucket egress and S3 API calls free', 'No server-side encryption, versioning or object lock yet'],
    ['Resend', 'Transactional email', 'Free 3,000/month, max 100/day; $20/month for 50,000', 'Upgrade before daily reminders approach 100'],
    ['Termii (proposed)', 'Transactional SMS and phone verification codes', 'About $0.011 per SMS in Nigeria (third-party figure)', 'Sender ID and DND route needed; Africa\'s Talking is the planned fallback'],
    ['OpenRouter', 'LLM for needs extraction and crisis check', 'Pass-through model pricing (model not yet chosen)', 'Every request must send zdr: true and data_collection: "deny"'],
    ['Gemini gemini-embedding-001', 'Embeddings for descriptions and profiles', '$0.15 per 1M input tokens', 'Paid tier only (free tier may use content); max 2,048 input tokens'],
    ['Sentry, PostHog (EU)', 'Errors, product analytics', 'Free tiers', 'Free-tier limits not re-verified; never capture health or chat content'],
  ])}
  <div class="caption gap"><b>Estimated running cost, USD per month</b></div>
  ${tableHtml(table(stackMd, 'Item'))}
  <p class="note">${inline(stackMd.split('\n').find((l) => l.startsWith('At 10x')))}</p>`,
});

pages.push({
  section: 'Context',
  title: 'Decision records',
  meta: 'The architecture decisions: DR-1 to DR-10 approved 8 December 2026; DR-11 and the payment fallback proposed 10 December 2026. Full context and consequences are in prd/02-tech-stack.md.',
  html: plain([
    ['DR', 'Decision', 'Options considered', 'Main consequence'],
    ['DR-1', 'Next.js web + Fastify API + shared package, one TypeScript monorepo', 'Single Next.js app; NestJS API', 'Two deployables; the web app never touches the database'],
    ['DR-2', 'Self-hosted chat: Socket.IO, messages in Postgres', 'Ably; Pusher', 'No vendor sees chat; voice notes go to the private bucket; more than one API instance needs the Socket.IO Redis adapter'],
    ['DR-3', 'Daily for video', 'Whereby; Zoom', 'Webhooks need a card on file; room creation behind VideoProvider'],
    ['DR-4', 'Paystack; all payments land in Wellora\'s balance; no subaccounts or split payments', 'Flutterwave', 'We store only authorization codes, never card data; Flutterwave is the planned fallback behind PaymentProvider, not built for the MVP'],
    ['DR-5', 'Better Auth: email + password, email verification, admin 2FA', 'Clerk; Supabase Auth', 'We own security patches and rate limiting; no per-user cost'],
    ['DR-6', 'Railway Pro, EU West (Amsterdam), for every service', 'Vercel + Railway; Fly.io; AWS Cape Town', 'One bill and dashboard; hosting outside Nigeria needs legal clearance'],
    ['DR-7', 'OpenRouter (LLM) + Gemini Embedding, pgvector in our Postgres, 768 dimensions', 'Local embedding model; direct model APIs', 'Health text leaves our servers: consent, Gemini paid tier, zero-retention routing, legal sign-off'],
    ['DR-8', 'Railway Storage Buckets for the beta; Google Cloud Storage with encryption before public launch', 'Cloudflare R2; Google Cloud Storage now', 'The move is a launch gate; FileStorage (S3 API) makes it config plus a data copy'],
    ['DR-9', 'BullMQ on one Redis, also the cache and rate-limit store', 'pg-boss; both', 'noeviction + persistence; every cache key expires; outbox for jobs that must not be lost'],
    ['DR-10', 'Payouts from Wellora\'s Paystack balance by Transfers, released by our ledger', 'Subaccounts + split; own wallet (likely needs a CBN licence)', 'Registered business, manual payouts, OTP off; approval URL and daily cap as safeguards'],
    ['DR-11', 'Termii for opt-in SMS behind SmsProvider (proposed)', 'Africa\'s Talking (planned fallback); Twilio', 'No health or practitioner details in any SMS; email and in-app still sent if SMS fails'],
  ]),
});

const fr = rowsById(reqMd);
const frRow = (area, id, summary) => {
  const r = fr[id];
  if (!r) throw new Error(`Missing ${id}`);
  return [area, id, summary, inline(r[2]), inline(r[3])];
};
const frRows = [
    frRow('Accounts', 'FR-1', 'Email + password sign-up, 18+ confirmation, email verified before booking'),
    frRow('Accounts', 'FR-3', 'Exactly one role per user: client, practitioner or admin'),
    frRow('Accounts', 'FR-4', 'Admins must use two-factor authentication'),
    frRow('Discovery', 'FR-9', 'Directory lists only verified, active practitioners'),
    frRow('Discovery', 'FR-11', 'Published ranking: language, preferences, weighted rating, availability'),
    frRow('Booking', 'FR-12', 'Book a session or test; slot held 10 minutes during checkout'),
    frRow('Booking', 'FR-14', 'Payments into Wellora\'s Paystack balance; commission and share recorded'),
    frRow('Booking', 'FR-15', 'Confirmed only after server-side payment verification'),
    frRow('Booking', 'FR-16', 'Cancel or reschedule: 24h+ full refund, under 24h none'),
    frRow('Recurring', 'FR-20', 'Charged monthly to the saved card, 3 days before the period\'s first session'),
    frRow('Recurring', 'FR-21', 'Failed charge: notify, at most two retries (24h, 48h), then cancel and pause'),
    frRow('Video', 'FR-24', 'Private Daily room per booking; personal tokens for the session window'),
    frRow('Video', 'FR-26', 'Attendance sets the session outcome automatically'),
    frRow('Video', 'FR-28', 'Sessions never recorded or transcribed'),
    frRow('Chat', 'FR-29', 'Chat opens after a paid booking and stays open after sessions'),
    frRow('Chat', 'FR-87', 'Practitioner can close and reopen a chat; history stays readable'),
    frRow('Chat', 'FR-88', 'Voice notes up to 2 minutes, never transcribed'),
    frRow('Chat', 'FR-30', 'Delivered within 2 s when both online; on return when offline'),
    frRow('Chat', 'FR-33', 'Notifications never include message content'),
    frRow('Testing', 'FR-37', 'Scores visible only to the psychologist'),
    frRow('Payouts', 'FR-43', 'Bank account verified through Paystack, saved as a transfer recipient'),
    frRow('Payouts', 'FR-79', 'Share moves Upcoming, In refund window, Available, Paid out'),
    frRow('Payouts', 'FR-82', 'Withdraw at or above the minimum; one payout in progress at a time'),
    frRow('Admin', 'FR-45', 'Practitioners join by admin invite only'),
    frRow('Admin', 'FR-48', 'Licence expiry tracked; expired practitioners hidden'),
    frRow('Admin', 'FR-49', 'Suspension cancels future bookings with full refunds'),
    frRow('Admin', 'FR-51', 'Append-only audit log of sensitive reads and admin actions'),
    frRow('AI', 'FR-64', 'Explicit consent before any text goes to an AI service'),
    frRow('AI', 'FR-65', 'Crisis check before matching; crisis contacts shown first'),
    frRow('AI', 'FR-68', 'Raw description not stored; only zero-retention providers'),
];
const frHead = ['Area', 'ID', 'Requirement', 'Pri', 'Acceptance criteria'];
const frSplit = frRows.findIndex((r) => r[0] === 'Video');
[frRows.slice(0, frSplit), frRows.slice(frSplit)].forEach((rows, i) =>
  pages.push({
    section: 'Requirements',
    title: `Primary functional requirements (${i + 1} of 2)`,
    meta: 'The requirements the architecture is shaped around. Summaries are ours; priority (M must, S should) and acceptance criteria are verbatim from prd/03-requirements.md.',
    html: htmlTable([frHead, ...rows], 'fr'),
  }),
);

pages.push({
  section: 'Requirements',
  title: 'Non-functional requirements',
  meta: 'Verbatim from prd/03-requirements.md. Each has a named way to verify it.',
  html: tableHtml(table(reqMd, 'ID | Category'), 'nfr'),
});

// ---------- system and diagrams
pages.push({
  section: 'System',
  title: 'High-level architecture',
  meta: 'Every service, data store and external provider. All Wellora services run on Railway, EU West (Amsterdam).',
  diagram: mermaidIn(high),
});
pages.push({
  section: 'System',
  title: 'Components and boundary rules',
  meta: 'What each box in the high-level diagram owns, and the two rules every money and session flow relies on.',
  html: `${tableHtml(table(high, 'Component'), 'components')}
    <div class="rules"><p>${ruleLine('Job outbox rule')}</p><p>${ruleLine('Webhook processing rule')}</p></div>`,
});

const cps = [
  ['CP-1', '### CP-1 Practitioner onboarding and verification'],
  ['CP-2', '### CP-2 Discover, book and pay'],
  ['CP-3', '### CP-3 Video session and attendance'],
  ['CP-4', '### CP-4 Chat'],
  ['CP-5', '### CP-5 Cancel and refund'],
  ['CP-6', '### CP-6 Monthly recurring charge'],
  ['CP-7', '### CP-7 Online test to certificate'],
  ['CP-8', '### CP-8 AI recommendation'],
  ['CP-9', '### CP-9 Practitioner payout'],
];
for (const [id, heading] of cps) {
  const text = section(heading);
  const page = {
    section: 'Critical paths',
    title: heading.replace(/^### /, ''),
    meta: `<span>Requirements: ${cpMeta[id].req}</span><span>Components: ${cpMeta[id].comp}</span>`,
    diagram: mermaidIn(text),
  };
  if (id === 'CP-3') page.after = `<div class="caption"><b>Session outcome rules</b>, applied by the worker at scheduled end + 15 minutes</div>${tableHtml(table(text, 'What the attendance events show'), 'outcomes')}`;
  pages.push(page);
}

const dm = section('## Data model');
const conventions = inline(dm.split('\n').find((l) => l.startsWith('Conventions:')));
pages.push({ section: 'Data model', title: 'Domain map', meta: `How the six areas connect. ${conventions}`, diagram: mermaidIn(section('### Domain map')) });
for (const area of ['Accounts and practitioners', 'Booking and money', 'Sessions and chat', 'Testing and reviews', 'AI recommendations', 'Payouts']) {
  pages.push({
    section: 'Data model',
    title: area,
    meta: 'Key columns only (keys, statuses, money and anything a rule depends on). Entities from other areas appear as stubs with just their id.',
    diagram: mermaidIn(section(`### ${area}`)),
  });
}

// ---------- back: caveats and open questions
const caveatHead = ['Caveat', 'Status', 'What we do about it', 'Ref'];
const cav = (text, s, action, ref) => [esc(text), status(s), esc(action), esc(ref)];
pages.push({
  section: 'Caveats',
  title: 'Caveats: vendors, hosting and AI',
  meta: 'Things that are true today but limit the design, or that we have not yet confirmed. Status comes from the assumption ledger in prd/06-assumptions-risks-questions.md.',
  html: htmlTable([
    caveatHead,
    cav('Daily has no African media region; Lagos calls route through Europe', 'Contradicted (A-25)', 'Measure real calls from Lagos on MTN, Airtel, Glo first; pin the best region; switch via VideoProvider if poor', 'A-25, A-26, R-12'),
    cav('Call latency from Nigeria (~100–150 ms each way) is an estimate', 'Unverified (A-26)', 'Same one-week test; low-bandwidth settings and camera-off option', 'A-26'),
    cav('Daily attendance webhooks exist only on the pay-as-you-go plan', 'Verified (A-19)', 'Card on file from the start; fallback participant query if events are missing', 'A-19, UP-35'),
    cav('No mainstream PaaS has an African region, so all data is hosted in the EU', 'Verified (A-15)', 'Legal review of cross-border transfer under NDPA 2023 / GAID 2025 before real client data', 'A-7, R-2, Q-9'),
    cav('Railway buckets have no server-side encryption yet', 'Assumed by decision (A-34)', 'Small invite-only beta, least-privilege keys; Google Cloud Storage with encryption is a launch gate', 'A-34, R-16'),
    cav('Gemini free tier may use content and says not to send personal data', 'Verified (A-28)', 'Paid tier only; consent before any text is sent', 'A-28, R-13'),
    cav('OpenRouter data_collection: "deny" alone still reached non-ZDR hosts in a third-party test', 'Verified (A-29)', 'Adapter sends zdr: true and "deny" on every call; a test asserts both', 'A-29, UP-47'),
    cav('Gemini 768-dimension output not confirmed (default is 3,072)', 'Unverified (A-31)', 'Fallback: halfvec(3072), within pgvector\'s 4,000-dimension index limit', 'A-30, A-31'),
    cav('Matching quality for Pidgin, Yoruba, Igbo and Hausa descriptions is unknown', 'Unverified (A-32)', 'Client edits extracted needs; local-language examples in the evaluation set', 'A-32, R-15'),
    cav('Sending health text to US AI services needs a lawful basis and consent wording', 'Open (Q-16)', 'Legal sign-off before AI matching goes live; admin kill switch', 'R-13, Q-16'),
  ], 'wrap1'),
});
pages.push({
  section: 'Caveats',
  title: 'Caveats: payments and infrastructure',
  meta: 'Payment-provider requirements, money-handling edge cases and infrastructure limits.',
  html: htmlTable([
    caveatHead,
    cav('Paystack Transfers need a registered business with compliance approved, manual payouts switched on, and transfer OTP disabled', 'Verified (A-39, A-44)', 'Request early; transfer approval URL approves only ledger-matched payouts; daily payout cap; key only in API and worker', 'A-39, A-44, R-20, R-21'),
    cav('Funds may stay in the balance only if a transfer is made every 60 days; that rule comes from a Kenya post', 'Partly verified (A-41)', 'Weekly payouts keep it met; confirm with Paystack; fallback is charging recurring schedules every 2 weeks', 'A-41, R-19, Q-18'),
    cav('Paystack does not retry charge-authorization calls; retries are ours', 'Verified (A-38)', 'Tested table mapping each decline reason to retry or don\'t retry', 'A-38, FR-73'),
    cav('Paystack webhook signature scheme (HMAC-SHA512) not yet checked in docs', 'Unverified (A-21)', 'Confirm during build; every transaction is also re-verified via the API before acting', 'A-21'),
    cav('A transfer cannot be pulled back', 'By design (DR-10)', 'Refunds only inside the refund window; an admin exception after payout becomes an owed amount', 'R-6, FR-84'),
    cav('Wellora receives the full session price, not just its commission', 'Open (DR-10)', 'Check VAT and reporting with an accountant', 'DR-10'),
    cav('BullMQ needs noeviction, but it shares Redis with the cache', 'Verified (A-36)', 'Every cache key has an expiry; alert at 70% memory; split the cache out if it grows', 'A-36, R-17'),
    cav('A booking (Postgres) and its job (Redis) cannot commit in one transaction', 'By design (DR-9)', 'Outbox table in the same transaction; relay into BullMQ; reconciliation jobs', 'DR-9, UP-48'),
    cav('Resend free tier caps at 100 emails a day', 'Verified (A-14)', 'Alert at 80% of the cap; move to the $20 plan before launch if needed', 'A-14, R-10'),
    cav('Railway daily backups with 14-day retention not yet confirmed', 'Unverified (A-24)', 'Check Railway docs; weekly logical dump to the bucket; restore drill before launch', 'A-24'),
    cav('One API instance holds all Socket.IO connections', 'Open (R-11)', 'Load test at 10x; add the Socket.IO Redis adapter and a second instance if needed', 'R-11'),
    cav('Psychologists have no single statutory register to verify against', 'Contradicted (A-5)', 'Evidence checklist agreed with the clinical governance lead', 'A-5, R-3, Q-2'),
  ], 'wrap1'),
});

const q = rowsById(riskMd);
pages.push({
  section: 'Caveats',
  title: 'Open questions that affect the build',
  meta: 'Unanswered questions with an engineering impact. Verbatim from prd/06-assumptions-risks-questions.md.',
  html: tableHtml([
    ['ID', 'Question', 'Why it matters', 'Owner / evidence path'],
    ...['Q-3', 'Q-9', 'Q-11', 'Q-14', 'Q-16', 'Q-17', 'Q-18', 'Q-19'].map((id) => {
      if (!q[id]) throw new Error(`Missing ${id}`);
      return [id, q[id][1], q[id][2], q[id][3]];
    }),
  ], 'wrap2'),
});

// ---------------------------------------------------------------- html
const G = { green: '#1B6B45', deep: '#12301F', mid: '#3F6B55', soft: '#E9F4EE', softer: '#F5FAF7', line: '#CFE3D7', lime: '#7FB539', limeSoft: '#F1F8E6', grey: '#5E6B63' };
const css = `
@page { size: 297mm 210mm; margin: 0 }
@page portrait { size: 210mm 297mm; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
html, body { font-family: 'Segoe UI', Arial, sans-serif; color: ${G.deep}; -webkit-print-color-adjust: exact; print-color-adjust: exact }
.page { position: relative; width: 1123px; height: 794px; padding: 30px 40px 34px; display: flex; flex-direction: column; break-after: page; overflow: hidden; background: #fff }
.page.portrait { page: portrait; width: 794px; height: 1123px }
.page::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 6px; background: ${G.green} }
header { border-bottom: 1px solid ${G.line}; padding-bottom: 8px; margin-bottom: 12px; flex: none }
.sec { font-size: 9.5px; letter-spacing: .12em; text-transform: uppercase; color: ${G.green} }
h1 { font-size: 19px; font-weight: 400; margin-top: 2px }
.meta { font-size: 10.5px; color: ${G.grey}; margin-top: 3px; line-height: 1.45; display: flex; flex-wrap: wrap; gap: 2px 18px }
.fig { flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center }
.fig svg { display: block }
.after { flex: none; margin-top: 10px }
footer { position: absolute; left: 40px; right: 40px; bottom: 12px; display: flex; justify-content: space-between; font-size: 9px; color: ${G.grey} }
.body { flex: none; font-size: 10.5px }
table { width: 100%; border-collapse: collapse; font-size: 1em; line-height: 1.38 }
.after table { font-size: 10.5px }
table.wrap1 td:first-child, table.fr td:nth-child(3), table.wrap2 td:nth-child(2) { white-space: normal; font-weight: 400 }
table.wrap1 td:first-child { width: 34% }
table.stack td:nth-child(2) { width: 30% }
table.fr td:nth-child(2) { white-space: nowrap; color: ${G.green} }
table.fr td:nth-child(4) { text-align: center }
.st { display: inline-block; white-space: nowrap; font-size: .9em; padding: 0 6px; border-radius: 8px }
.st.ok { background: ${G.soft}; color: ${G.green} }
.st.warn { background: #FFF4DA; color: #7A5300 }
.st.bad { background: #FBE7E6; color: #9B1C17 }
.caption.gap { margin-top: 12px }
.facts { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px }
.facts p, .note { font-size: 1em; line-height: 1.45 }
.facts p { background: ${G.softer}; border-left: 3px solid ${G.green}; padding: 6px 9px }
.note { margin-top: 8px; color: ${G.grey} }
th { background: ${G.green}; color: #fff; font-weight: 500; text-align: left; padding: 5px 8px }
td { padding: 5px 8px; border-bottom: 1px solid ${G.line}; vertical-align: top }
tbody tr:nth-child(even) td { background: ${G.softer} }
td:first-child { white-space: nowrap; font-weight: 500 }
code { font-family: Consolas, monospace; font-size: .95em; background: ${G.soft}; padding: 0 3px; border-radius: 3px }
.rules { margin-top: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px }
.rules p { font-size: 1em; line-height: 1.5; background: ${G.limeSoft}; border-left: 3px solid ${G.lime}; padding: 8px 10px }
.caption { font-size: 1.05em; margin-bottom: 5px }
.cover { justify-content: center; padding-left: 80px }
.cover h1 { font-size: 34px }
.cover .sub { font-size: 13px; color: ${G.grey}; margin: 6px 0 26px }
.tocs { display: grid; grid-template-columns: 1fr 1fr; gap: 0 36px; width: 960px }
.toc { width: 100%; font-size: 11px }
.toc td { padding: 3px 8px }
.toc td:first-child { font-weight: 400; color: ${G.green}; width: 110px }
.toc td:last-child { text-align: right; width: 40px; color: ${G.grey} }
.legend { margin-top: 22px; width: 560px; font-size: 10.5px; line-height: 1.5; background: ${G.softer}; border-left: 3px solid ${G.green}; padding: 8px 12px }
`;

const mermaidConfig = {
  startOnLoad: false,
  theme: 'base',
  securityLevel: 'strict',
  fontFamily: "'Segoe UI', Arial, sans-serif",
  themeVariables: {
    fontFamily: "'Segoe UI', Arial, sans-serif",
    fontSize: '12px',
    primaryColor: G.soft,
    primaryBorderColor: G.green,
    primaryTextColor: G.deep,
    secondaryColor: G.limeSoft,
    tertiaryColor: '#ffffff',
    lineColor: G.mid,
    textColor: G.deep,
    clusterBkg: G.softer,
    clusterBorder: G.line,
    edgeLabelBackground: '#ffffff',
    actorBkg: G.soft,
    actorBorder: G.green,
    actorTextColor: G.deep,
    actorLineColor: '#A9C9B6',
    signalColor: G.deep,
    signalTextColor: G.deep,
    labelBoxBkgColor: G.soft,
    labelBoxBorderColor: G.green,
    labelTextColor: G.deep,
    loopTextColor: G.green,
    noteBkgColor: G.limeSoft,
    noteBorderColor: G.lime,
    noteTextColor: G.deep,
    sequenceNumberColor: '#ffffff',
    activationBkgColor: G.soft,
    activationBorderColor: G.green,
    attributeBackgroundColorOdd: '#ffffff',
    attributeBackgroundColorEven: G.softer,
  },
  flowchart: { useMaxWidth: false, htmlLabels: true, curve: 'basis', nodeSpacing: 28, rankSpacing: 60, padding: 10 },
  sequence: { useMaxWidth: false, mirrorActors: false, actorFontSize: 11, messageFontSize: 11, noteFontSize: 10.5, boxMargin: 5, messageMargin: 22, actorMargin: 24, width: 140, height: 66, wrap: true, wrapPadding: 6 },
  er: { useMaxWidth: false, fontSize: 11, entityPadding: 10 },
};

const total = pages.length + 1;
const pageHtml = (p, i) => `
<section class="page" data-n="${i + 2}">
  <header><div class="sec">${p.section}</div><h1>${p.title}</h1><div class="meta">${p.meta}</div></header>
  ${p.diagram ? `<div class="fig"><pre class="mermaid">${esc(p.diagram)}</pre></div>` : `<div class="body">${p.html}</div>`}
  ${p.after ? `<div class="after">${p.after}</div>` : ''}
  <footer><span>Wellora · Architecture and tech stack · sources: prd/02, 03, 04, 06</span><span>${i + 2} / ${total}</span></footer>
</section>`;
const cover = `
<section class="page cover">
  <div class="sec">Wellora</div>
  <h1>Architecture and tech stack</h1>
  <div class="sub">Stack and research, primary requirements, architecture diagrams, then caveats. Built from the PRD (prd/02, 03, 04, 06); stack approved 8 December 2026.</div>
  <div class="tocs">${[0, 1].map((h) => { const half = Math.ceil(pages.length / 2); return `<table class="toc"><tbody>${pages.slice(h * half, (h + 1) * half).map((p, i) => `<tr><td>${p.section}</td><td>${p.title}</td><td>${h * half + i + 2}</td></tr>`).join('')}</tbody></table>`; }).join('')}</div>
  <div class="legend">Sequence diagrams: steps are numbered in time order; solid arrows are requests, dashed arrows are responses or events that arrive later (webhooks, socket pushes). Only the failure branch that matters most is drawn in each path.</div>
  <footer><span>Wellora · Architecture and tech stack</span><span>1 / ${total}</span></footer>
</section>`;
const doc = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>Wellora architecture and tech stack</title><style>${css}</style></head><body>${cover}${pages.map(pageHtml).join('')}</body></html>`;

// ---------------------------------------------------------------- render
function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
  for (const name of ['playwright-core', 'playwright', `${root}/playwright-core`, `${root}/playwright`, `${root}/@playwright/cli/node_modules/playwright-core`]) {
    try {
      return require(name);
    } catch {
      // next
    }
  }
  throw new Error('Playwright not found.');
}
const { chromium } = loadPlaywright();
let browser;
for (const opt of [{ channel: 'chrome' }, { channel: 'msedge' }, {}]) {
  try {
    browser = await chromium.launch(opt);
    break;
  } catch {
    // next
  }
}
const view = await browser.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 2 });
await view.setContent(doc, { waitUntil: 'load' });
await view.addScriptTag({ path: MERMAID_JS });
await view.evaluate(async (config) => {
  window.mermaid.initialize(config);
  await window.mermaid.run({ querySelector: 'pre.mermaid' });
}, mermaidConfig);

// Fit each diagram: try landscape and portrait, keep the one that draws it larger (landscape on near ties).
const fits = await view.evaluate(() => {
  const MAX = 1.3;
  return [...document.querySelectorAll('section.page')].map((pg) => {
    const svg = pg.querySelector('.fig svg');
    if (!svg) return null;
    const [, , w, h] = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    svg.removeAttribute('style');
    const measure = (portrait) => {
      pg.classList.toggle('portrait', portrait);
      svg.setAttribute('width', 0);
      svg.setAttribute('height', 0);
      const fig = pg.querySelector('.fig');
      return Math.min(MAX, fig.clientWidth / w, fig.clientHeight / h);
    };
    const land = measure(false);
    const port = measure(true);
    const usePortrait = port > land * 1.12;
    const s = measure(usePortrait);
    svg.setAttribute('width', Math.floor(w * s));
    svg.setAttribute('height', Math.floor(h * s));
    // keep the rendered svg, drop the source block wrapper styling
    return { n: pg.dataset.n, title: pg.querySelector('h1').textContent, scale: +s.toFixed(2), portrait: usePortrait };
  });
});
// Shrink dense text pages until they clear the footer.
const shrunk = await view.evaluate(() =>
  [...document.querySelectorAll('section.page')].flatMap((pg) => {
    const body = pg.querySelector('.body');
    if (!body) return [];
    const limit = () => pg.querySelector('footer').getBoundingClientRect().top - 8;
    let size = 10.5;
    while (body.getBoundingClientRect().bottom > limit() && size > 7.5) {
      size -= 0.25;
      body.style.fontSize = `${size}px`;
    }
    const over = body.getBoundingClientRect().bottom > limit();
    return [{ n: pg.dataset.n, title: pg.querySelector('h1').textContent, size, over }];
  }),
);
await view.evaluate(() => document.querySelectorAll('script').forEach((s) => s.remove()));

fs.writeFileSync(`${OUT}.html`, await view.content());
await view.pdf({ path: `${OUT}.pdf`, preferCSSPageSize: true, printBackground: true });
if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const handles = await view.$$('section.page');
  for (let i = 0; i < handles.length; i++) await handles[i].screenshot({ path: path.join(SHOTS, `p${String(i + 1).padStart(2, '0')}.png`) });
}
await browser.close();

console.log(`${total} pages -> ${OUT}.pdf`);
for (const t of shrunk) console.log(`p${t.n} text ${t.size}px${t.over ? '  OVERFLOWS' : ''}  ${t.title}`);
for (const f of fits.filter(Boolean)) console.log(`p${f.n} ${f.portrait ? 'portrait ' : 'landscape'} scale ${f.scale}  ${f.title}`);
