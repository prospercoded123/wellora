# **Eunoia**

**Product Requirements Document**

Nigeria-first digital mental healthcare \| Version 1.2 \| 8 December 2026

This PRD defines what Eunoia will build first, who it serves, how success will be measured, and the safety and privacy conditions required to launch.

## **Document status**

| Field | Definition |
| :---- | :---- |
| Product | Eunoia |
| Initial market | Nigeria, starting with adults and licensed practitioners |
| Document owner | SRHIN Creativity and Innovation team |
| Status | Working PRD for product, clinical governance, and delivery planning |
| Planning assumption | Digital-first service; launch geography and clinical operating model require validation |

# **1\. Executive summary**

Eunoia is a Nigeria-first digital mental healthcare platform. It connects clients with professionals who have been selected and onboarded by Eunoia administrators. Clients can access psychology, occupational therapy, and psychologist-administered online tests delivered through Eunoia's platform, subject to practitioner scope and service suitability. Sessions take place by video through a third-party provider, and clients can message their practitioner through in-app text chat. Eunoia supports professional care; it does not diagnose users or present automated tools as therapists.

The first release must support a complete client journey: understand available services, choose an eligible practitioner or test service, review price and availability, book and pay, attend, and return for follow-up care. Only practitioners approved through Eunoia’s in-house onboarding process may be listed. Safety, privacy, accessibility, and reliable operations are launch requirements.

# **2\. Problem and opportunity**

People seeking support can struggle to know whom to trust, whether care fits their budget, how to choose a practitioner, and what happens after booking. Practitioners need dependable scheduling, payments, and secure communication. Employers and institutions may want access for their communities while protecting individual confidentiality.

## **Product opportunity**

* Reduce uncertainty at the first step with clear explanations and guided matching.  
* Make availability, session format, fees, and cancellation terms visible before commitment.  
* Support continuity through reminders, session notes controlled by the client, and agreed goals.  
* Build trust through verified professional profiles, clear privacy choices, and responsive support.  
* Design for Nigerian connectivity, payment preferences, language needs, and variable affordability.

# **3\. Vision, mission, and principles**

Vision: Make quality mental healthcare easier to find and sustain in Nigeria.

Mission: Help people connect with the right human support, with clarity, dignity, and control.

* Human-led care: clinical decisions belong to qualified professionals and clients.  
* Clarity: explain credentials, fees, policies, and data use in plain language.  
* Choice: support different budgets, formats, languages, and care preferences.  
* Privacy by design: collect only what is needed and make sharing explicit.  
* Safety: identify urgent risk and route people to appropriate human or emergency help.  
* Respect: use culturally aware, inclusive language and avoid stigma.

# **4\. Goals and non-goals**

| Goals for initial product | Not goals for initial product |
| :---- | :---- |
| Complete a safe, understandable booking-to-session journey | Diagnose conditions or replace emergency services |
| Enable qualified practitioners to manage profiles and schedules | Promise clinical outcomes or guaranteed matching |
| Improve first appointment attendance and continuity | Build an AI therapist or autonomous clinical decision system |
| Earn trust through visible policies and data controls | Launch every institutional partnership on day one |
| Offer optional Eunoia AI-assisted matching based on a user’s description and preferences, with transparent reasons and user control. | Diagnose, assess clinical risk, recommend treatment, or present an AI suggestion as clinical judgment. |
| Onboard psychologists and occupational therapists only through an in-house, invitation-based admin workflow with documented credential and scope checks. | Allow practitioners to self-register, publish an unverified profile, or appear in search before administrator approval. |
| Offer psychology, occupational therapy, and online administration and interpretation of approved psychological tests by eligible psychologists. | Offer self-scored psychological tests as a diagnosis or provide test administration outside the psychologist’s competence, test licence, or approved remote-use conditions. |
| Provide Regular and Premium practitioner subscriptions with clear benefits and transparent, labelled paid placements. | Let payment change a practitioner’s qualification status, rating, clinical fit, or eligibility for a service. |

# **5\. Target users**

| User | Needs and context |
| :---- | :---- |
| People seeking care | May be new to therapy; need privacy, fit, affordability, convenient times, and reassurance about what to expect. |
| Returning clients | Need easy rebooking, continuity with their practitioner, and control over personal records and reminders. |
| Therapists | Invited psychologists and occupational therapists need an approved profile, usable calendar, secure session tools, clear subscription terms, and reliable payout information. |
| Support operations | Need tools to handle booking issues, refunds, complaints, safety escalations, and account verification with auditability. |
| Organizational sponsors | Need a simple way to sponsor access and understand aggregate utilization without access to private session content. |
| Psychologists | Invited professionals whose identity, qualifications, current registration where applicable, experience, and service scope are reviewed in-house before activation; may administer and interpret tests only when appropriately qualified and authorized. |
| Occupational therapists | Invited professionals with verified credentials and current registration/licence where applicable; provide occupational therapy within verified scope, delivery format, and clinical suitability. |

# **6\. Product scope**

## **MVP scope**

* Responsive web app; mobile-first layouts and low-bandwidth behavior.  
* Public education pages, care pathways, transparent pricing and policies.  
* Directory and profiles for approved psychologists and occupational therapists, with service, specialty, language, availability, format, fee filters, and guided preference-based discovery.  
* Account creation, consent, booking, payment, cancellation, rescheduling, and notifications.  
* Single bookings paid per session, and recurring session schedules chosen on a calendar and charged monthly.  
* Video sessions through a third-party provider (proposed: Zoom), with a unique, access-controlled meeting created for each booking, subject to vendor/security review.  
* Secure in-app text chat between a client and their booked practitioner, delivered in real time over WebSocket. Text only in the MVP.  
* Client portal with upcoming and past bookings, recurring schedules, rebooking, chat, refund requests, support, and optional check-ins.  
* Admin-controlled practitioner onboarding and verification, plus a practitioner portal for invited psychologists and occupational therapists to manage approved profile details, availability, bookings, subscription plan, and payout information.  
* Operations console for verification, support cases, booking intervention, and audit logs.  
* Crisis guidance and escalation pathways available throughout relevant user journeys.  
* Psychology and occupational therapy service listings, booking, and remote-session support, with modality determined by practitioner scope and client suitability.  
* Psychologist-led online tests delivered through Eunoia's platform: booking, consent, secure administration, scoring controls, psychologist interpretation, delivery of results by the psychologist, and a proof-of-completion certificate for the client.  
* Admin console for practitioner sourcing, invitation, document collection, verification checklist, approval, suspension, renewal reminders, and audit history.  
* Regular and Premium practitioner subscriptions with plan management and clearly labelled Premium paid placements.  
* Ranked discovery that uses service fit and user-selected preferences, availability, and eligible client ratings, with paid placement disclosed and controlled.

## **Later scope**

* Native mobile apps; moderated group programs; couples workflows; advanced testing instruments and automated scoring integrations.  
* Employer, campus, HMO and community-sponsored access.  
* Client-controlled progress tracking, therapist-approved exercises, and secure document exchange.  
* Chat beyond text: voice notes, images, and file attachments.  
* Additional languages and in-person/hybrid listings where vetted supply exists.  
* An optional AI-assisted matching pilot may help users find therapists. Launch it only after privacy, safety, quality, and clinical governance reviews; users must always be able to browse without AI.

# **7\. Core user journeys**

1. Discover: visitor understands care options, pricing, privacy, and urgent-help limitations.  
2. Choose: client selects needs, preferred language, availability, format, and budget; reviews ranked profiles and why each may fit.  
3. Book: client selects a single slot, or sets a recurring schedule on a calendar (for example every Tuesday at 7pm); reviews the total charge (per session, or per month for a recurring schedule), refund policy and other policies; consents, pays, and receives confirmation.  
4. Attend: both parties receive reminders and join the private video meeting created for that booking; support is available if connection fails.  
5. Continue: client can message their practitioner in chat, rebook, change or cancel a recurring schedule, switch practitioner, request a refund, records or support, and optionally record a private check-in.  
6. Practitioner onboarding: an Eunoia administrator identifies and invites a psychologist or occupational therapist, collects and verifies required identity, qualification, registration/licence and scope-of-practice evidence, records the review, and activates the profile only after approval. There is no public practitioner registration or self-service application.  
7. Online testing: client reviews the purpose, fee, consent, and preparation instructions; books an eligible psychologist; completes the approved test securely on Eunoia's platform; receives interpretation and results from the psychologist through a session or secure chat; and receives a proof-of-completion certificate.  
8. Chat: a client and a practitioner they have a booking with exchange text messages in the app between sessions. The practitioner's reply hours and a "not for emergencies" notice with crisis resources are always visible.

# **8\. Functional requirements**

| ID | Requirement | Priority / acceptance |
| :---- | :---- | :---- |
| F-01 | Guided intake asks only necessary questions; users can skip sensitive questions and edit preferences. | P0; no clinical diagnosis or forced disclosure. |
| F-02 | Directory filters by specialty, language, format, availability, fee range, and relevant population experience. | P0; filters combine and remain usable on mobile. |
| F-03 | Profile shows verified status, credentials, languages, approach, specialties, session duration/format, fee, availability, and cancellation terms. | P0; verification status cannot be self-asserted. |
| F-04 | Matching explains its factors and lets users browse alternatives or change preferences. | P0; transparent preference-based ranking, no clinical suitability claim or opaque automated decision. |
| F-04a | With explicit consent, AI may summarize a user’s stated preferences and suggest practitioners using approved profile information; show the reasons and let users edit preferences or browse without AI. | P1 pilot; no diagnosis, urgency scoring, treatment advice, or inferred sensitive traits. No model training on descriptions without separate explicit consent. Record model version and recommendation basis; provide report and disable controls. |
| F-05 | Booking displays slot timezone, total price, payment state, cancellation terms, refund policy, and confirmation status. | P0; no ambiguous pending booking. |
| F-06 | Clients can cancel, request a change, or request a refund under a published refund policy. Administrators review and process refund requests; refunds and wallet credits are traceable. | P0; refund policy is visible before payment; request status and expected timing visible to the client. |
| F-07 | Each booking creates its own meeting with the third-party video provider (proposed: Zoom). Join links are not publicly guessable, use a passcode or waiting room, are shown only to the booked client and practitioner, and session privacy expectations are stated. | P0; vendor assessment and access tests required before launch; sessions are not recorded by default. |
| F-08 | Client can manage contact details, consent, notification preferences, and account deletion request. | P0; no sensitive content in lock-screen message previews by default. |
| F-09 | Practitioner can set availability, block time, manage booking status and recurring schedules, set chat reply hours, and see payout records. | P0; actions logged. |
| F-10 | Operations can verify credentials, suspend listings, resolve cases, issue approved refunds, and audit actions. | P0; least-privilege access. |
| F-11 | Optional check-in and notes are private by default; sharing with practitioner requires explicit user action. | P1; sharing scope and revoke controls visible. |
| F-12 | Support pathways show crisis resources and explain platform limits. | P0; reviewed for launch locations and monitored for accuracy. |
| F-13 | Only an administrator may create a practitioner account or issue an onboarding invitation. Public users cannot register as psychologists or occupational therapists. | P0; unauthenticated and practitioner users cannot self-create or activate practitioner listings. |
| F-14 | Admin onboarding must collect identity, qualifications, professional body/regulator registration and current licence where applicable, references/experience, scope, service modalities, and required declarations. | P0; required evidence checklist is configurable by profession and jurisdiction. |
| F-15 | An administrator must record verification outcomes, reviewer, evidence checked, dates, expiry, decision reason, and next review date; only approved practitioners can be published or booked. | P0; pending, rejected, suspended, or expired practitioners are hidden from discovery and booking. |
| F-16 | Administrators must be able to invite, approve, return for more evidence, reject, suspend, reactivate, and set profile publication status, with auditable reasons. | P0; every transition is permission-checked and logged. |
| F-17 | The service catalogue must distinguish psychology, occupational therapy, and psychologist-administered online testing, with eligibility, modality, duration, fee, preparation, and cancellation rules. | P0; a service can be booked only with an eligible, active practitioner. |
| F-18 | Online testing must support test-specific consent, identity/session checks appropriate to the instrument, approved delivery conditions, secure response capture on Eunoia's platform, restricted scoring, psychologist interpretation, confidential result delivery, and a proof-of-completion certificate issued to the client once the psychologist marks the test complete. | P0 for a limited test pilot; test use must be approved for the practitioner, population, language, and online format. No automated diagnosis. |
| F-19 | Practitioners must be assigned a Regular or Premium subscription. The system must show plan, price, billing period, renewal date, status, benefits, cancellation and refund terms to the practitioner. | P1; access to clinical services depends on active practitioner approval, not subscription tier. |
| F-20 | Premium may receive a capped, clearly labelled sponsored placement in designated main-page slots. Organic results must remain available and paid placement must not be presented as a quality score. | P1; label is visible; placement rules, inventory, and rotation are auditable. |
| F-21 | The directory may display client ratings on a 1–10 scale and an aggregated score with rating count, subject to verified-session eligibility, moderation, and anti-manipulation controls. | P1; show scale and count; do not treat a rating as a clinical outcome or professional credential. |
| F-22 | Organic ranking must prioritize the selected service and relevant preferences, then availability and rating signals; sponsored Premium placements are a separate, labelled module and cannot override practitioner eligibility. | P1; publish a plain-language ranking explanation and preserve non-sponsored discovery. |
| F-23 | Clients must be able to report a review; administrators can investigate, moderate, and document review actions without silently changing the numeric score. | P1; actions are logged and the moderation policy is visible. |
| F-24 | Clients can set a recurring schedule on a calendar (day, time, frequency) with a practitioner, using only the practitioner's available slots. Clients can pause, change, or cancel the schedule. | P0; recurring slots are reserved so they cannot be double-booked; changes follow the published cancellation policy. |
| F-25 | Recurring schedules are charged monthly for that month's sessions, with the amount, sessions covered, and next charge date shown before the client agrees. Clients receive a receipt for each charge. | P0; failed charges notify the client and do not silently cancel sessions; handling of failed charges is defined before launch. |
| F-26 | A client and a practitioner they have a booking with can exchange text messages in real time over WebSocket. Messages are delivered when the recipient is offline and shown when they return. | P0; text only; chat is available only between a client and their booked practitioner. |
| F-27 | Chat shows the practitioner's reply hours and a permanent "not for emergencies" notice with crisis resources. Either party can report a message or conversation. | P0; message content never appears in push notifications or lock-screen previews. |

# **9\. Safety and clinical governance**

* Paid placement and ratings must not be used to imply clinical superiority. Display sponsored placements distinctly from organic results, explain the 1–10 rating scale and number of ratings, moderate reviews consistently, and prevent staff or practitioners from manipulating ratings.  
* Online psychological testing is a professional service, not a self-service quiz. Before launch, the clinical governance lead must approve each instrument, its language and population suitability, online administration conditions, test-security controls, scoring rights, interpretation process, result-delivery method, and escalation pathway. A qualified psychologist must review and explain results; results must not be generated as a standalone diagnosis.  
* Occupational therapy must be provided only by practitioners whose current registration/licence and scope are verified for the relevant location. Remote care must be offered only where the practitioner confirms it is appropriate for the client and service.  
* Practitioner eligibility is an internal Eunoia decision based on verified evidence and applicable professional requirements. Eunoia administrators must not treat self-attested profile information as verification. Re-check time-limited licences and suspend booking when required evidence expires or a material concern is unresolved.  
* AI suggestions are navigation support, not clinical assessment or endorsement. A governance owner reviews matching criteria, quality, exclusions, and complaints before any pilot.

Eunoia is a connection and care-support service, not an emergency response provider. The service must make this distinction visible before and during use. A clinical governance lead should approve intake language, practitioner standards, escalation procedures, complaints handling, and any user-facing screening content.

* Create a documented risk escalation protocol covering imminent harm, abuse disclosures, and practitioner concerns. Define staffed hours, responsible roles, escalation time targets, and local emergency referral options before launch.  
* Use direct, non-alarming language and avoid implying continuous monitoring of check-ins or messages. State response hours and emergency alternatives.  
* Chat is not monitored continuously. Define what a practitioner must do when a client discloses risk of harm in chat, including outside their reply hours.  
* A proof-of-completion certificate confirms only that the client completed the test. It must not state a score, result, or diagnosis.  
* Do not use automated screening scores to diagnose, determine eligibility, or rank clinical urgency without validated clinical governance and human review.  
* Provide report-a-concern and practitioner complaint routes; protect against retaliation and preserve relevant records under policy.  
* Set practitioner credentialing, scope-of-practice, conduct, supervision, and renewal requirements with documented review.  
* Review crisis resource accuracy for each supported geography and refresh it on a defined schedule.

# **10\. Privacy, security, and compliance**

* Only the assigned psychologist and explicitly authorized support roles may access identifiable test responses or interpretation reports. Employer, HMO, or campus sponsors must not receive individual test results unless a lawful basis and explicit, specific client authorization are confirmed.  
* Practitioner identity documents, credentials, registration evidence, test responses, scoring records, and reports are sensitive; define purpose, access roles, retention, deletion, and secure storage separately for each data class.  
* For AI matching, send only the minimum user-provided preferences needed; disclose processing and vendors, limit prompt retention, and prohibit secondary model training absent separate explicit consent.

Treat mental-health information as highly sensitive. Before launch, obtain qualified Nigerian legal and security review for applicable data-protection, health, consumer, payment, and professional requirements. This PRD is product guidance, not legal advice.

* Map data flows and purposes; minimize intake and analytics collection.  
* Separate clinical content from operational metadata and restrict access by role.  
* Encrypt data in transit and at rest; manage keys, secrets, backups, and deletion securely.  
* Provide plain-language privacy notice, consent records, retention rules, access/correction processes, and deletion workflows.  
* Do not sell personal health data or expose individual use to sponsors; report only sufficiently aggregated metrics under a defined minimum cohort.  
* Assess vendors for data location, subprocessors, access controls, incident response, retention, and contract terms.  
* Use audit logs for sensitive access and administrative changes; monitor unusual access.  
* Prepare incident response, breach assessment, user communication, and recovery procedures.  
* Keep sensitive message content out of analytics, customer support tooling, and push notifications unless necessary and explicitly designed.
* Chat messages are sensitive content. Only the client and practitioner in a conversation can read them; any staff access (for example a complaint or safety investigation) must be exceptional, logged, and covered by policy. Define message retention and deletion.  
* Configure the video provider so cloud recording is off by default, meetings are unique per booking, and data location and subprocessors are assessed.  
* Store payment cards for recurring billing only through the payment provider's tokenization; Eunoia never stores card numbers.

# **11\. Accessibility and localization**

* Mobile-first responsive design, readable typography, screen-reader labels, keyboard navigation, and accessible contrast.  
* Optimize pages, chat, and session setup for limited bandwidth.  
* Use plain English initially; validate Yoruba, Igbo, Hausa, and Nigerian Pidgin terminology with fluent reviewers before adding language claims.  
* Support local time display and clear currency formatting; validate payment methods and settlement operations with providers.  
* Avoid assumptions about device ownership, shared phones, privacy at home, literacy, or ability to pay.

# **12\. Business model and pricing**

Revenue may come from client session and assessment fees, sponsored access, group programs, and two practitioner subscriptions: Regular and Premium. Practitioners are invited and approved before they can subscribe. Premium may include clearly labelled paid placement on the main discovery page; subscription status must not alter clinical eligibility, user ratings, or the stated fit score. Define plan prices, benefits, billing, renewal, cancellation, refunds, and payout economics before launch. Show clients the full service price and any sponsor coverage before booking. Practitioner subscriptions do not determine whether clients can access core care.

Clients pay per service: once per single booking or test, or monthly for a recurring schedule covering that month's sessions. Refunds follow a published refund policy and are reviewed and processed by administrators.

# **13\. Success metrics**

| Metric | Definition / guardrail |
| :---- | :---- |
| Activation | Share of new visitors who complete a profile view or guided match; segment by acquisition path. |
| Booking conversion | Share of qualified users who complete a paid or sponsored booking. |
| Time to confirmed care | Median time from first intent to confirmed appointment; report pending and failed cases. |
| Attendance | Completed sessions / confirmed sessions, with cancellation and connectivity failure separated. |
| Continuity | Share of clients who book a follow-up within a clinically appropriate window chosen with governance input. |
| Trust | Post-booking clarity and privacy confidence; complaints and reported confusion. |
| Practitioner health | Verified active supply, booking fill, payout timeliness, and practitioner satisfaction. |
| Safety | Escalation handling compliance, complaint resolution time, and audited access events. Never optimize away reports. |
| Equity | Conversion, availability, and affordability differences by region, language, device, and sponsored access where lawful and appropriately collected. |

Set numeric targets after baseline research and pilot data. Do not treat session volume or conversion as success if safety, trust, or practitioner quality deteriorates.

# **14\. Roadmap**

| Phase | Focus | Exit criteria |
| :---- | :---- | :---- |
| 0\. Discovery and governance | User and practitioner research; legal/privacy review; clinical governance; pricing and supply validation; vendor evaluation. Confirm psychologist and occupational therapist onboarding evidence; define Regular/Premium benefits, rating and sponsored-placement policy; approve online tests and delivery conditions. | Approved service model, risk protocol, data map, initial practitioner cohort, and testable prototypes. |
| 1\. MVP foundation | Responsive directory, verified profiles, guided preferences, single and recurring booking, per-session and monthly payment, third-party video sessions, in-app text chat, notifications, practitioner portal, operations console with refund handling. Admin-managed invitation and verification; Regular/Premium plan controls; psychology and occupational therapy booking; limited psychologist-led online testing where governance approves. | End-to-end pilot with verified practitioners, support coverage, reconciled payments, and no critical safety/security gaps. No practitioner can self-register or appear before admin approval; eligible test workflow passes clinical governance. |
| 2\. Continuity | Rebooking, optional private check-ins, consent-based sharing, low-bandwidth session improvements, feedback loops.; gated AI-assisted matching pilot with explanation, opt-out, and human-independent browsing. | Improved attendance/continuity with trust and safety guardrails maintained. AI pilot requires privacy, safety, quality, and bias review. |
| 3\. Access expansion | Group programs and sponsored access for selected employers/campuses; aggregate reporting; broader language support. | Operational readiness, equitable access evidence, partner safeguards, and tested reporting privacy. |
| 4\. Scale and ecosystem | Native apps if justified, additional regions, broader practitioner supply, carefully evaluated care navigation tools. | Sustainable unit economics, governance capacity, reliable support, and region-by-region launch readiness. |

# **15\. Dependencies and risks**

| Dependency or risk | Mitigation |
| :---- | :---- |
| Practitioner supply and credential verification | Pilot with a small verified cohort; define evidence standards and renewal cadence. |
| Payment failure, refunds, and payout delays | Test reconciliation end-to-end; publish timing and exception handling. |
| Connectivity and session reliability | Measure failure rates; provide clear rejoin steps and free rebooking when a session fails for technical reasons. |
| Failed recurring charges | Notify the client, retry on a defined schedule, and define when unpaid sessions are released. |
| Risk disclosed in chat | Permanent emergency notice in chat; practitioner escalation protocol; report-a-concern route. |
| Sensitive-data exposure | Threat model, vendor review, least privilege, audit logs, incident drills. |
| Crisis response expectations | Prominent service limits; staffed process and locally reviewed referral pathways. |
| Trust and stigma | Co-design language and flows with users and practitioners; avoid overpromising. |
| Unsustainable affordability | Research price sensitivity and sponsor pathways; model practitioner economics. |
| Brand and name availability | Before public launch, check trademark, company registry, domains, and linguistic associations for Eunoia. |
| AI match errors, bias, or sensitive-data use | Keep AI optional and non-clinical; use approved profile fields; evaluate suggestions across user groups; disclose limitations; preserve browse-only choice; disable quickly if quality or privacy issues emerge. |
| Unverified or expired practitioner credentials | Invitation-only onboarding; profession-specific checks, expiry reminders, re-verification, suspension, and complete audit history. |
| Online test misuse, insecure content, or misinterpretation | Approve each instrument, remote conditions, test permissions, and client population; restrict access; require psychologist interpretation and controlled result delivery. |
| Premium placement mistaken for clinical endorsement | Separate and label sponsored placements; cap inventory; explain organic ranking; keep clinical eligibility and rating independent of payment. |
| Ratings manipulation or unfair ranking | Use verified-session reviews, show rating count and scale, moderate consistently, audit changes, and monitor for anomalous patterns. |

# **16\. Launch readiness checklist**

* Clinical governance lead and escalation owner named; protocols approved and practiced.  
* Invitation-only onboarding, credential verification, expiry monitoring, suspension, and complaint workflows are operational for both professions.  
* Privacy notice, consent, retention, deletion, and data access paths reviewed.  
* Payment reconciliation, monthly recurring charges, refunds, cancellations, and payouts tested.  
* Refund policy written, approved, and published.  
* Support coverage and response expectations published.  
* Crisis content verified for launch geography.  
* Security review, vendor assessment, backups, and incident response completed.  
* Usability tested with people using low-end phones, assistive technology, and varied connectivity.  
* Metrics and guardrails instrumented without collecting unnecessary sensitive content.

# **17\. Open decisions**

* Initial launch cities and whether remote psychology, occupational therapy, and online testing will be available nationwide from day one.  
* In-house verification checklist, responsible approvers, re-verification cadence, and credential evidence for psychologists and occupational therapists; confirm requirements against current professional rules before launch.  
* Confirm Zoom as the video provider: integration model (meetings created by API and opened in Zoom, or embedded with Zoom's SDK), licensing, and how many sessions can run at the same time.  
* Payment provider and supported payment methods, including saved cards for monthly recurring charges, and practitioner settlement cadence.  
* Refund policy content: cancellation windows, no-shows, practitioner cancellations, technical failures, and refund timing.  
* How practitioner relevance, rating, availability, and clearly labelled Premium placements combine in the MVP ranking.  
* Clinical governance ownership, staffing hours, and crisis escalation coverage.  
* Client service pricing, Regular and Premium practitioner subscription prices and benefits, sponsor eligibility, and any reduced-fee pathway.  
* Whether adults-only launch is appropriate; requirements for minors, guardians, and online psychological testing for minors need separate design and review.

# **18\. Glossary**

| Term | Meaning |
| :---- | :---- |
| Client | Person seeking or receiving care through Eunoia. |
| Practitioner | A professional approved to provide services on the platform within their verified scope. |
| Guided match | A transparent set of filters and preference signals that helps users browse practitioners. |
| Sponsored access | A session or program paid partly or fully by an employer, school, HMO, or other sponsor. |
| Sensitive content | Health-related details, session communications, chat messages, check-ins, and other information that could reveal a person’s care. |
| Recurring schedule | A repeating set of sessions with one practitioner (for example every Tuesday at 7pm), charged monthly. |
| Proof-of-completion certificate | A document confirming a client completed an online test. It contains no score, result, or diagnosis. |

