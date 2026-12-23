export type FeatureSlug =
  | "smart-room-qr"
  | "digital-guest-experience"
  | "ai-concierge"
  | "in-room-dining"
  | "hotel-operations"
  | "guest-communication"
  | "smart-wifi"
  | "location-intelligence";

export interface FeatureSpec {
  slug: FeatureSlug;
  name: string;
  kicker: string;
  tagline: string;
  summary: string;
  sandboxTab: "qr" | "dining" | "wifi" | "requests" | "chat" | "explore" | "folio";
  adminRoute: string;
  adminRouteLabel: string;
  businessProblem: string;
  workflowSteps: Array<{ step: string; actor: string; detail: string }>;
  adminControls: string[];
  staffIntegration: string[];
  guestBenefits: string[];
  securitySafeguards: string[];
  supportedCapabilities: string[];
  scopeNotes: string[];
  relatedSlugs: FeatureSlug[];
  seo: {
    title: string;
    description: string;
    keywords: string;
  };
}

export const FEATURE_PAGES: FeatureSpec[] = [
  {
    slug: "smart-room-qr",
    name: "Smart Room QR",
    kicker: "In-Room Entry · Zero App Required",
    tagline: "Every guest room receives a cryptographically signed QR identifier bound to the live stay lifecycle.",
    summary:
      "Scanning a bedside acrylic or welcome card opens the property-branded guest web portal over HTTPS. Public browsing shows general hotel information; private Wi-Fi, folio billing, room ordering, and messaging unlock only after active check-in verification and revoke automatically at checkout.",
    sandboxTab: "qr",
    adminRoute: "/rooms",
    adminRouteLabel: "Open Room QR Studio",
    businessProblem:
      "Static printed flyers and unauthenticated URLs go stale when menus or Wi-Fi passwords change—or worse, expose sequential room URLs (`/room/101`) that outsiders or departed guests can abuse.",
    workflowSteps: [
      {
        step: "01 · Token Generation",
        actor: "Hotel Admin (/rooms)",
        detail:
          "Generates a 128-bit random public code (`room_qr_codes`) plus SHA-256 token hash and 4-to-6 digit room verifier PIN for printable tent cards.",
      },
      {
        step: "02 · Scan & Preview",
        actor: "Guest Browser (/r/$qrToken)",
        detail:
          "Displays public hotel branding, facilities overview, and room label without leaking private guest names, Wi-Fi passwords, or folio balances.",
      },
      {
        step: "03 · Stay Verification",
        actor: "API (/api/room-qr/verify)",
        detail:
          "Checks active checked-in reservation on that physical room ID against the PIN, guest surname, or booking reference and sets a signed HMAC HttpOnly session cookie.",
      },
      {
        step: "04 · Auto-Revocation",
        actor: "Front Desk Checkout",
        detail:
          "Checking out, cancelling, or rotating a room QR immediately invalidates active `guest_access_sessions` so prior guests cannot place post-stay charges.",
      },
    ],
    adminControls: [
      "Single-room and batch QR generation & rotation in /rooms",
      "Room verifier PIN issuance and one-click reset",
      "Immediate QR revocation / disable toggle per room",
      "Print-ready tent card view with property logo & Wi-Fi note",
      "Live scan attempt telemetry (`room_qr_scan_logs`)",
    ],
    staffIntegration: [
      "Front desk check-in activates stay verification automatically for the assigned room",
      "Room moves and stay extensions stay synchronized with reservation lifecycle hooks",
      "Checkout in /reservations or /rooms revokes all active room sessions",
    ],
    guestBenefits: [
      "Instant access on iOS and Android browsers with zero app store download",
      "Unified hub for food ordering, Wi-Fi QR, housekeeping, directions, and bill view",
      "Multilingual interface selector across English, Hindi, Spanish, French, German, Arabic, and Japanese",
    ],
    securitySafeguards: [
      "128-bit non-sequential tokens prevent room ID enumeration",
      "5 failed verification attempts trigger a 15-minute IP + QR lockout (`qr_verify_rate_limits`)",
      "HMAC-signed HttpOnly cookies expire cleanly at checkout or QR rotation",
      "Search engine indexing disabled via `noindex, nofollow` and robots directives",
    ],
    supportedCapabilities: [
      "Batch QR provisioning & rotation",
      "Rate-limited stay verification (PIN / last name / booking ref)",
      "Session audit logs & scan analytics",
      "Real-time portal kill-switch in /settings/concierge",
    ],
    scopeNotes: [
      "Guest stay verification requires the reservation in PMS to have status `checked_in` for that room.",
    ],
    relatedSlugs: ["digital-guest-experience", "smart-wifi", "in-room-dining"],
    seo: {
      title: "Smart Room QR Concierge — Stay-Verified Hotel Guest Portal | AI Hotel OS",
      description:
        "Cryptographic Smart Room QR codes connect each guest room to live in-room dining, encrypted Wi-Fi QR, service dispatch, and automatic checkout revocation.",
      keywords:
        "hotel QR code room service, smart room QR hotel, contactless guest portal, stay-verified hotel QR",
    },
  },
  {
    slug: "digital-guest-experience",
    name: "Digital Guest Experience 360",
    kicker: "Stay-Lifecycle Guest Journey",
    tagline: "Unify dining, housekeeping, facilities, nearby discovery, folio review, and checkout in one responsive interface.",
    summary:
      "Smart Guest Experience 360 gives every guest a calm, resort-grade web experience connected directly to your hotel’s backend menu, service teams, and accounting ledger—eliminating isolated third-party tablet apps.",
    sandboxTab: "folio",
    adminRoute: "/dashboard/guest-experience",
    adminRouteLabel: "Open Guest Experience Command Center",
    businessProblem:
      "Disjointed PDF menus, WhatsApp numbers, paper spa brochures, and surprise checkout bills create friction for guests and duplicate data entry for reception teams.",
    workflowSteps: [
      {
        step: "01 · Arrival Ready",
        actor: "PMS + Housekeeping",
        detail: "Clean room state & active reservation unlock the room’s tailored portal modules.",
      },
      {
        step: "02 · Self-Service Stay",
        actor: "Guest Portal (/r/$qrToken)",
        detail: "Guest orders meals, requests amenities, checks facilities, and explores verified nearby spots.",
      },
      {
        step: "03 · Live Ledger Sync",
        actor: "Folio & Billing",
        detail: "Room-charged orders post idempotently to `folio_charges` so guests see transparent running balances.",
      },
      {
        step: "04 · Express Checkout",
        actor: "Guest + Reception (/concierge/inbox)",
        detail: "Guest requests luggage assistance and checkout slot; reception closes the folio and archives feedback.",
      },
    ],
    adminControls: [
      "Portal branding (welcome headline, hero note, toggleable guest modules)",
      "Hotel facilities catalog (`property_facilities`) with booking flags & hours",
      "Live Guest Experience KPI dashboard (`/dashboard/guest-experience`)",
      "Guest stay review & rating moderation (`/concierge/inbox`)",
    ],
    staffIntegration: [
      "Reception views incoming checkout requests and open stay reviews in `/concierge/inbox`",
      "Kitchen, housekeeping, maintenance, and billing read from canonical reservation records",
    ],
    guestBenefits: [
      "Real-time visibility into current folio items before arriving at the lobby desk",
      "1-tap requests for drinking water, extra pillows, laundry, spa slots, or airport drops",
      "Multilingual experience accessible on mobile, tablet, or laptop",
    ],
    securitySafeguards: [
      "Strict property + room isolation so guests only ever see their own stay session",
      "Admin disablement immediately removes deactivated facilities or menu items from the portal",
    ],
    supportedCapabilities: [
      "Property-configurable facility listings & hours",
      "Live folio charge breakdown & checkout request queue",
      "1-to-5 star post-stay feedback capture",
      "Synchronized admin command center analytics",
    ],
    scopeNotes: [
      "Facility bookings raise tracked concierge service tickets when `booking_required` is enabled.",
    ],
    relatedSlugs: ["smart-room-qr", "in-room-dining", "hotel-operations"],
    seo: {
      title: "Digital Guest Experience 360 — AI Hotel OS Guest Experience Platform",
      description:
        "Connected digital guest experience platform unifying QR room service, live folios, hotel facilities, requests, and digital checkout requests.",
      keywords:
        "hotel guest experience platform, digital guest journey software, contactless hotel checkout",
    },
  },
  {
    slug: "ai-concierge",
    name: "AI Concierge",
    kicker: "Grounded Answers · Strict Boundaries",
    tagline: "Instant multilingual assistance grounded in your property knowledge base—with guardrails and human takeover.",
    summary:
      "Powered by Gemini with property-specific knowledge entries (`property_knowledge_base`), live facilities, and verified local attractions, the AI Concierge answers guest questions accurately while blocking prompt injection, cross-room leaks, and unauthorized financial promises.",
    sandboxTab: "chat",
    adminRoute: "/settings/concierge",
    adminRouteLabel: "Manage AI Knowledge Base",
    businessProblem:
      "Generic chatbots invent wrong pool hours, hallucinate nearby restaurant distances, or fall for prompt injections—creating liability or embarrassing reception teams.",
    workflowSteps: [
      {
        step: "01 · Grounded Context",
        actor: "concierge-ai.server.ts",
        detail:
          "Loads active property knowledge items, enabled facilities, verified nearby attractions, and non-secret Wi-Fi SSID (never plaintext passwords).",
      },
      {
        step: "02 · Guardrail Filter",
        actor: "Safety Classifier",
        detail:
          "Scans input for prompt-injection attempts, cross-guest PII queries, and financial/refund commitments; escalates sensitive actions to human staff.",
      },
      {
        step: "03 · Labelled Reply",
        actor: "AI Concierge",
        detail:
          "Responds clearly marked as AI assistance (`sender_type = 'AI'`), honoring the guest’s selected portal language.",
      },
      {
        step: "04 · Human Takeover",
        actor: "Staff (/concierge/inbox)",
        detail:
          "Reception can pause AI for any conversation at any time with 1 click and reply directly or add internal staff notes.",
      },
    ],
    adminControls: [
      "Curate custom property Q&A entries in `/settings/concierge` (`property_knowledge_base`)",
      "Toggle AI Auto-Reply per property or pause per guest thread (`ai_paused`)",
      "Inspect full conversation traces alongside human escalation flags",
    ],
    staffIntegration: [
      "Automatic escalation banners alert reception when billing, refunds, complaints, or rate overrides are requested",
      "Staff messages in `/concierge/inbox` switch the thread seamlessly to human handling",
    ],
    guestBenefits: [
      "Immediate answers on breakfast timings, spa hours, nearby places, and hotel services 24/7",
      "Natural communication in the guest’s preferred language without translation friction",
    ],
    securitySafeguards: [
      "Wi-Fi passwords, private staff notes, and other rooms’ data are stripped from AI system prompts",
      "Refunds, compensation, and rate changes are forbidden to the AI and routed to authorized staff",
      "AI-generated messages are visibly labelled so guests know when an assistant vs staff replied",
    ],
    supportedCapabilities: [
      "Property Knowledge Base CRUD",
      "Prompt-injection & cross-tenant privacy blocking",
      "Financial-action escalation lock",
      "Per-conversation AI Pause & Human Takeover",
    ],
    scopeNotes: [
      "When Gemini API keys are unconfigured in an environment, deterministic grounded fallback responses handle common hotel queries safely.",
    ],
    relatedSlugs: ["guest-communication", "location-intelligence", "smart-room-qr"],
    seo: {
      title: "AI Hotel Concierge — Grounded Multilingual Guest Assistant | AI Hotel OS",
      description:
        "Deploy a property-grounded AI hotel concierge with multilingual replies, strict privacy/financial guardrails, and instant front-desk human takeover.",
      keywords:
        "digital guest concierge, AI hotel concierge, multilingual hotel chatbot, human takeover guest chat",
    },
  },
  {
    slug: "in-room-dining",
    name: "Digital Menu & In-Room Dining",
    kicker: "Live Kitchen Display & Folio Sync",
    tagline: "From room scan to Kitchen Display ticket to folio posting—synchronized on one canonical order state.",
    summary:
      "Manage multi-outlet menus (`pos_outlets`, `pos_menu_categories`, `pos_menu_items`) with dietary tags, allergens, variants/add-ons, prep times, and instant 86 availability toggles that update the guest phone immediately.",
    sandboxTab: "dining",
    adminRoute: "/fnb/menu",
    adminRouteLabel: "Open F&B Menu & Kitchen Display",
    businessProblem:
      "Outdated room-service binders force kitchen teams to apologize for sold-out items, manually re-key paper tickets into POS terminals, and chase missed folio postings at checkout.",
    workflowSteps: [
      {
        step: "01 · Live Menu Browse",
        actor: "Guest Portal",
        detail: "Shows only active outlets, categories within service hours, available items, prices, taxes, and allergens.",
      },
      {
        step: "02 · Order Validation",
        actor: "guest-portal.server.ts",
        detail:
          "Verifies item availability server-side, computes subtotal + GST tax cleanly, enforces idempotency keys, and inserts `pos_orders` + `pos_order_lines`.",
      },
      {
        step: "03 · Kitchen Ticket",
        actor: "Kitchen Display (/fnb/menu)",
        detail:
          "Creates a linked `kitchen_tickets` record routed by station (`HOT_LINE`, `BAR`, etc.) and updates live as chefs advance `Queued -> Preparing -> Ready -> Served`.",
      },
      {
        step: "04 · Folio Posting",
        actor: "Supabase Accounting",
        detail: "Room-charge orders post an idempotent charge directly to `folio_charges` for the active reservation.",
      },
    ],
    adminControls: [
      "Create/edit categories, items, prices, tax rates, allergens & dietary tags in `/fnb/menu`",
      "1-click availability toggle immediately hides or marks items unavailable in rooms",
      "Live Kitchen Display Queue status progression (`Placed`, `Preparing`, `Ready`, `Served`)",
    ],
    staffIntegration: [
      "Kitchen, room service runners, and front desk read the exact same `pos_orders` state",
      "Every room-service delivery automatically reflects on reception’s stay folio view",
    ],
    guestBenefits: [
      "Visual mobile menu with filters, add-on modifiers, special allergy instructions, and live prep ETA tracker",
      "Transparent itemized tax and instant folio confirmation",
    ],
    securitySafeguards: [
      "Server-side price calculation prevents client price tampering",
      "Idempotency key prevents accidental duplicate orders from repeated taps or network retries",
      "Checked-in stay verification required before room-charging is permitted",
    ],
    supportedCapabilities: [
      "Menu categories & modifier options",
      "Real-time item stock toggle",
      "Live Kitchen Display Queue tracking",
      "Idempotent folio charge synchronization",
    ],
    scopeNotes: [
      "Orders placed with `PAY_NOW_UPI` / `PAY_NOW_CARD` record payment intent status on the order; card/UPI capture completes via hotel payment settlement.",
    ],
    relatedSlugs: ["hotel-operations", "digital-guest-experience", "smart-room-qr"],
    seo: {
      title: "QR-Based Hotel Food Ordering & Kitchen Display System | AI Hotel OS",
      description:
        "Connect in-room QR menus directly to your Kitchen Display System and reservation folio with live availability toggles and duplicate-order protection.",
      keywords:
        "QR-based hotel food ordering, hotel room service QR menu, hotel KDS kitchen display, folio charge integration",
    },
  },
  {
    slug: "hotel-operations",
    name: "Hotel Operations & Service Dispatch",
    kicker: "Automated Department Routing",
    tagline: "Turn every guest request into a prioritized operational ticket routed to Housekeeping, Maintenance, Kitchen, or Front Desk.",
    summary:
      "When a guest asks for extra towels, reports AC trouble, or flags slow Wi-Fi, AI Hotel OS classifies the request via deterministic department routing rules, computes SLA deadlines, and spawns linked operational tickets.",
    sandboxTab: "requests",
    adminRoute: "/concierge/inbox",
    adminRouteLabel: "Open Operations Dispatch Inbox",
    businessProblem:
      "Phone calls to the front desk turn into sticky notes and missed handoffs across shifts, leaving urgent AC or housekeeping issues unresolved until an angry review at checkout.",
    workflowSteps: [
      {
        step: "01 · Request Capture",
        actor: "Guest / Concierge",
        detail: "Guest submits structured amenity or custom request (`guest_service_requests`) with priority and notes.",
      },
      {
        step: "02 · Smart Department Routing",
        actor: "routing.server.ts",
        detail:
          "`classifyServiceRequest()` maps intent keywords cleanly to `HOUSEKEEPING`, `MAINTENANCE`, `KITCHEN`, `IT_WIFI`, `BELL_DESK`, `CONCIERGE`, or `FRONT_DESK` with SLA minutes.",
      },
      {
        step: "03 · Cross-System Sync",
        actor: "Supabase Operational Queues",
        detail:
          "Housekeeping & maintenance requests also create corresponding records in `/housekeeping` (`housekeeping_tasks`) and `/maintenance` (`maintenance_tickets`).",
      },
      {
        step: "04 · Live Guest Tracking",
        actor: "Guest Portal Status",
        detail: "Guests watch ticket progression (`Open -> Assigned -> In Progress -> Resolved`) without calling the desk.",
      },
    ],
    adminControls: [
      "Department queue filtering, staff assignment, and SLA status tracking in `/concierge/inbox`",
      "Direct sync with existing `/housekeeping` and `/maintenance` operational boards",
      "Room status & outage controls inside `/rooms`",
    ],
    staffIntegration: [
      "Housekeeping staff see towel, turn-down, and cleaning tasks alongside scheduled turn-overs",
      "Engineering teams receive linked maintenance tickets with priority & room context",
    ],
    guestBenefits: [
      "Clear acknowledgement and live status updates in the palm of their hand",
      "1-tap requests for water, laundry, luggage pickup, wake-up calls, or room upgrades",
    ],
    securitySafeguards: [
      "Role-based access controls ensure housekeeping, maintenance, and reception edit only authorized queues",
      "Tickets remain pinned to `property_id`, `room_id`, and `reservation_id` for auditability",
    ],
    supportedCapabilities: [
      "Deterministic 7-department auto-routing",
      "SLA target calculation by category & priority",
      "Linked Supabase `housekeeping_tasks` and `maintenance_tickets` creation",
      "Real-time ticket status progression",
    ],
    scopeNotes: [
      "SLA countdown metadata is tracked on tickets; external SMS/pager alerts depend on configured messaging webhooks.",
    ],
    relatedSlugs: ["guest-communication", "digital-guest-experience", "in-room-dining"],
    seo: {
      title: "Hotel Operations & Automated Guest Service Dispatch | AI Hotel OS",
      description:
        "Route guest requests automatically to housekeeping, engineering, kitchen, IT, or front desk with SLA tracking and unified operational boards.",
      keywords:
        "hotel housekeeping dispatch software, automated guest request routing, AI hotel operations",
    },
  },
  {
    slug: "guest-communication",
    name: "Real-Time Guest Communication",
    kicker: "Unified Inbox · Internal Staff Notes",
    tagline: "Room-specific messaging connecting guests, reception, and AI assistance with zero cross-room leakage.",
    summary:
      "Replace scattered personal WhatsApp threads and missed desk extensions with a unified room inbox (`/concierge/inbox`) featuring AI auto-replies, one-click human takeover, delivery timestamps, and hidden internal team notes.",
    sandboxTab: "chat",
    adminRoute: "/concierge/inbox",
    adminRouteLabel: "Open Guest Messaging Inbox",
    businessProblem:
      "Using personal staff phones creates privacy compliance risks, hides guest context during shift changes, and prevents managers from supervising response quality.",
    workflowSteps: [
      {
        step: "01 · Room Thread",
        actor: "Guest Conversation",
        detail: "Each active stay opens a private `guest_conversations` record isolated strictly to that reservation.",
      },
      {
        step: "02 · Hybrid AI / Human Flow",
        actor: "AI Concierge + Reception",
        detail:
          "Routine queries get instant grounded AI help; sensitive topics escalate automatically, or staff click Take Over to respond directly.",
      },
      {
        step: "03 · Internal Collaboration",
        actor: "is_internal_note Flag",
        detail:
          "Staff exchange private shift context (`is_internal_note = true`) inside the same thread—never returned by public or guest APIs.",
      },
    ],
    adminControls: [
      "Unified multi-room thread list with escalation status & unread counters",
      "Reply as Staff, add Private Internal Staff Note, or Pause/Resume AI per conversation",
      "Guest CRM communication log visibility across stays",
    ],
    staffIntegration: [
      "Reception, concierge, and duty managers share one persistent conversation timeline across shifts",
      "Escalation flags surface unresolved billing or complaint messages first",
    ],
    guestBenefits: [
      "Fast written communication in their chosen language right from the room QR",
      "Complete history of requests, orders, and concierge tips in one place",
    ],
    securitySafeguards: [
      "Server API filters strictly exclude `is_internal_note = true` rows from all guest endpoints",
      "Session cookie scopes every query to `guest.reservationId`, blocking cross-room reads",
    ],
    supportedCapabilities: [
      "Room-isolated conversations",
      "AI + Staff hybrid messaging",
      "Hidden internal shift notes",
      "One-click AI Pause / Human Takeover",
    ],
    scopeNotes: [
      "Browser polling refreshes live threads cleanly on `/concierge/inbox` and `/r/$qrToken`; outbound SMS/WhatsApp relays require connected channel credentials.",
    ],
    relatedSlugs: ["ai-concierge", "hotel-operations", "smart-room-qr"],
    seo: {
      title: "Hotel Guest Messaging Software & Unified Staff Inbox | AI Hotel OS",
      description:
        "Manage room-specific guest chat, internal shift notes, escalation alerts, and AI-to-human takeover in one unified hospitality inbox.",
      keywords:
        "hotel guest messaging software, unified hotel inbox, hotel reception chat platform",
    },
  },
  {
    slug: "smart-wifi",
    name: "Smart Wi-Fi Intelligence",
    kicker: "AES-256-GCM Encrypted Credentials",
    tagline: "Floor-scoped SSIDs, one-tap copy, and native scan-to-join Wi-Fi QR codes—revealed only to verified in-house guests.",
    summary:
      "Store property and floor-specific Wi-Fi credentials encrypted at rest (`property_wifi_profiles`) using AES-256-GCM. Passwords remain masked in admin lists, excluded from public QR previews, omitted from AI prompts, and unlocked only during an active stay.",
    sandboxTab: "wifi",
    adminRoute: "/settings/concierge",
    adminRouteLabel: "Configure Wi-Fi Profiles",
    businessProblem:
      "Taping Wi-Fi passwords to desk tent cards leaks network access to non-guests, forces manual re-printing on password rotation, and provides zero help when a guest is on a different floor band.",
    workflowSteps: [
      {
        step: "01 · Encrypted Storage",
        actor: "Admin (/settings/concierge)",
        detail: "Enters SSID, security protocol (WPA2/WPA3), floor scope, and password—encrypted via AES-256-GCM before DB persistence.",
      },
      {
        step: "02 · Floor Resolution",
        actor: "guest-portal.server.ts",
        detail: "Matches the active guest room’s floor against `floor_scope` or falls back to the property default profile.",
      },
      {
        step: "03 · Native Join QR",
        actor: "Guest Phone",
        detail: "Renders standard `WIFI:T:WPA;S:...;P:...;;` QR payload plus click-to-copy credentials and optional support button.",
      },
      {
        step: "04 · IT Dispatch Fallback",
        actor: "IT Support Request",
        detail: "If connectivity drops, guest submits a 1-tap Wi-Fi support ticket routed automatically to `IT_WIFI`.",
      },
    ],
    adminControls: [
      "Create/edit multiple floor-scoped Wi-Fi profiles in `/settings/concierge`",
      "Rotate passwords once and update every checked-in room immediately",
      "Masked secret display even inside admin views",
    ],
    staffIntegration: [
      "Connectivity issue reports create prioritized `IT_WIFI` tickets in `/concierge/inbox`",
      "Reception never needs to write passwords on paper key sleeves",
    ],
    guestBenefits: [
      "One-tap credential copy and instant Wi-Fi QR scan without typing complex passphrases",
      "Instant network troubleshooting ticket if signal drops",
    ],
    securitySafeguards: [
      "AES-256-GCM symmetric encryption at rest via `crypto.server.ts`",
      "Zero plaintext passwords in public `/api/room-qr/preview` or AI system prompts",
      "Access ends when `guest_access_sessions` revokes on checkout",
    ],
    supportedCapabilities: [
      "AES-256-GCM encrypted password vault",
      "Floor-scoped Wi-Fi profile matching",
      "Standard `WIFI:` QR payload generation",
      "1-tap IT connectivity support dispatch",
    ],
    scopeNotes: [
      "Software access control revokes portal credential viewing at checkout; automated router/RADIUS firewall de-authentication requires external NAC/router hardware integration.",
    ],
    relatedSlugs: ["smart-room-qr", "hotel-operations", "ai-concierge"],
    seo: {
      title: "Encrypted Hotel Wi-Fi QR & Floor-Scoped Access | AI Hotel OS",
      description:
        "Deliver AES-256-GCM encrypted hotel Wi-Fi credentials and scan-to-join Wi-Fi QR codes exclusively to stay-verified guests.",
      keywords:
        "hotel wifi QR code, encrypted guest wifi portal, smart hotel wifi management",
    },
  },
  {
    slug: "location-intelligence",
    name: "Location Intelligence & Demand Radar",
    kicker: "Property-Origin Distance & Travel Brain",
    tagline: "Verified property-to-attraction distances for guests—paired with Demand Radar 3.0 event forecasting for revenue teams.",
    summary:
      "Using your property’s verified latitude/longitude origin, AI Hotel OS computes real Haversine + optional Google Distance Matrix walking and driving times for curated nearby spots—while Demand Radar 3.0 monitors regional festivals and summits up to 180 days ahead.",
    sandboxTab: "explore",
    adminRoute: "/settings/concierge",
    adminRouteLabel: "Curate Nearby Places & Coordinates",
    businessProblem:
      "AI chatbots often fabricate drive times and stale opening hours for guests, while static rate shoppers react to local demand surges only after competitors raise prices.",
    workflowSteps: [
      {
        step: "01 · Verified Property Origin",
        actor: "Admin (/settings/concierge)",
        detail: "Sets exact property GPS coordinates (`properties.latitude`, `properties.longitude`).",
      },
      {
        step: "02 · Distance Calculation",
        actor: "geo.server.ts",
        detail:
          "Computes deterministic Haversine distance & walk/drive ETA estimates—or live Google Distance Matrix when API credentials are configured—tagging `distance_source` transparently.",
      },
      {
        step: "03 · Guest Exploration",
        actor: "Guest Portal (/r/$qrToken)",
        detail:
          "Lets guests filter beaches, restaurants, hospitals, temples, and transit hubs by category or radius and open real turn-by-turn Maps links.",
      },
      {
        step: "04 · Commercial Demand Sync",
        actor: "Demand Radar 3.0",
        detail:
          "Revenue teams monitor catchment events (Walking 2.5 km, Driving 15 km, Destination 60 km) with simulated rate recommendations and dual-control approval.",
      },
    ],
    adminControls: [
      "Curate verified attractions (`nearby_attractions`) with category, concierge tip, hours, and coordinates",
      "Update property coordinates and automatically recompute attraction distances",
      "Disable closed destinations so guests never visit outdated venues",
    ],
    staffIntegration: [
      "Concierge teams embed house tips inside curated cards, reducing repetitive direction questions",
      "GM/Owner approves Demand Radar rate suggestions before live BAR adjustments publish",
    ],
    guestBenefits: [
      "Reliable walking & driving ETAs and one-tap Maps directions without typing hotel addresses",
      "Curated local picks vetted by the property’s own concierge team",
    ],
    securitySafeguards: [
      "Zero fabricated star ratings, synthetic opening hours, or invented distances (`distance_source` tracked on every row)",
      "External mapping API keys stay strictly server-side",
    ],
    supportedCapabilities: [
      "Property GPS origin coordinate engine",
      "Haversine + optional Google Distance Matrix calculation",
      "Category & radius filters (Dining, Transit, Healthcare, Sightseeing)",
      "Demand Radar 3.0 catchment event scanning",
    ],
    scopeNotes: [
      "Driving & walking times use deterministic `geo.server.ts` calculations unless a `GOOGLE_MAPS_API_KEY` is configured for live traffic telemetry.",
    ],
    relatedSlugs: ["ai-concierge", "digital-guest-experience", "smart-room-qr"],
    seo: {
      title: "Hotel Location Intelligence & Demand Radar 3.0 | AI Hotel OS",
      description:
        "Combine curated nearby attraction distances from your hotel coordinates with Demand Radar 3.0 catchment forecasting.",
      keywords:
        "hotel nearby attractions platform, hotel demand radar forecasting, hospitality location intelligence",
    },
  },
];

export const SEVEN_PILLARS = [
  {
    number: "01",
    title: "AI Demand Radar 3.0",
    summary:
      "Continuously scans festivals, concerts, exhibitions, and regional travel signals across walking (2.5 km), driving (15 km), and destination (60 km) catchment zones with What-If revenue simulations and dual-control rate approvals.",
    highlights: ["What-If Revenue Simulations", "Dual-Control Rate Approvals"],
    href: "/dashboard/demand",
    tone: "amber",
  },
  {
    number: "02",
    title: "Smart Guest Experience 360",
    summary:
      "Cryptographic Smart Room QR portals unlock stay-verified Wi-Fi QR codes, live F&B kitchen ordering with folio posting, curated nearby distances, department-routed requests, and AI-to-staff live chat without an app.",
    highlights: ["Stay-Verified QR Sessions", "Unified Kitchen, Folio & Inbox"],
    href: "/features/smart-room-qr",
    tone: "emerald",
  },
  {
    number: "03",
    title: "Zero-Touch Hotel Setup",
    summary:
      "Guided self-service setup wizard provisions drafts, room categories, rate plans, settlement readiness, custom domains, and guest-experience readiness checks in PostgreSQL without writing code.",
    highlights: ["Draft Optimistic Locking", "Automated Pilot Provisioning"],
    href: "/setup",
    tone: "emerald",
  },
  {
    number: "04",
    title: "White-Label Reseller Fleet",
    summary:
      "Enables hospitality agencies and hotel groups to manage entire multi-property fleets under custom brand identities with Cloudflare diagnostics and cryptographic DNS TXT anti-takeover verification.",
    highlights: ["Branded Domains & Themes", "Central Fleet Control Plane"],
    href: "/dashboard/launch-v2",
    tone: "sky",
  },
  {
    number: "05",
    title: "Privacy Quarantine & RBAC",
    summary:
      "Enforces strict multi-tenant data isolation using PostgreSQL Row-Level Security, AES-256-GCM secret masking, and role-based hospitality privileges separating resellers from private guest PII.",
    highlights: ["Strict PostgreSQL RLS", "AES-256-GCM Secret Masking"],
    href: "/about",
    tone: "rose",
  },
  {
    number: "06",
    title: "Direct Booking & OTA Sync",
    summary:
      "Captures commission-free first-party bookings via `/book` while managing channel mappings, inventory holds, rate parity checks, and conflict logs across connected distribution partners.",
    highlights: ["Zero-Commission `/book` Engine", "Overbooking Conflict Guard"],
    href: "/book",
    tone: "indigo",
  },
  {
    number: "07",
    title: "Financial Settlement Ledger",
    summary:
      "Unified reservation folios, itemized tax/GST invoice generation, service catalogs, payment gateway order tracking (`payment_orders` + idempotent `payment_events`), and audit trails.",
    highlights: ["Idempotent Folio Charges", "GST-Ready Invoice Ledger"],
    href: "/features/in-room-dining",
    tone: "amber",
  },
] as const;

export interface PropertySolutionSpec {
  id: string;
  segment: string;
  headline: string;
  roomRange: string;
  challenge: string;
  configurationHighlights: string[];
  recommendedModules: Array<{ label: string; to: string }>;
}

export const PROPERTY_SOLUTIONS: PropertySolutionSpec[] = [
  {
    id: "boutique-hotels",
    segment: "Boutique Hotels",
    headline: "Deliver signature character without bloated vendor stacks.",
    roomRange: "15 – 60 keys",
    challenge:
      "Small lean teams handle check-ins, room service, local recommendations, and OTA updates simultaneously.",
    configurationHighlights: [
      "Branded Smart Room QR card replaces printed compendiums & plastic Wi-Fi slips",
      "Auto-routed service requests feed directly into /housekeeping & /concierge/inbox",
      "Curated concierge tips highlight hyper-local cafes and neighborhood walks",
    ],
    recommendedModules: [
      { label: "Smart Room QR", to: "/features/smart-room-qr" },
      { label: "Location Intelligence", to: "/features/location-intelligence" },
    ],
  },
  {
    id: "luxury-resorts",
    segment: "Luxury Resorts",
    headline: "Connect expansive villas, pools, spas, and multi-outlet dining on one state.",
    roomRange: "40 – 250 villas & suites",
    challenge:
      "Guests walk between villas, beach clubs, spas, and specialty restaurants while expecting effortless room charging.",
    configurationHighlights: [
      "Multi-outlet POS categories dispatch hot-line vs bar vs central room service tickets",
      "Facility catalog surfaces spa booking notes, buggy dispatch, and pool hours",
      "VIP notes and internal shift context keep morning & evening concierges aligned",
    ],
    recommendedModules: [
      { label: "In-Room Dining & KDS", to: "/features/in-room-dining" },
      { label: "Digital Guest Experience", to: "/features/digital-guest-experience" },
    ],
  },
  {
    id: "business-hotels",
    segment: "Business Hotels",
    headline: "Zero-friction stays built for speed, reliable connectivity, and clean GST folios.",
    roomRange: "50 – 200 keys",
    challenge:
      "Corporate travelers arrive late, demand fast Wi-Fi, quick room service, and accurate GST invoices at dawn.",
    configurationHighlights: [
      "Floor-scoped 5 GHz Wi-Fi QR connects laptops & phones in seconds",
      "Express digital checkout requests queue luggage & itemized GST folios for corporate statements",
      "Late-night F&B ordering syncs directly with corporate company billing folios",
    ],
    recommendedModules: [
      { label: "Smart Wi-Fi", to: "/features/smart-wifi" },
      { label: "Guest Communication", to: "/features/guest-communication" },
    ],
  },
  {
    id: "serviced-apartments",
    segment: "Serviced Apartments",
    headline: "Self-sufficient long stays backed by structured housekeeping & maintenance dispatch.",
    roomRange: "20 – 150 residences",
    challenge:
      "Extended-stay residents need scheduled linen refreshes, fast appliance fixes, and neighborhood essentials.",
    configurationHighlights: [
      "Stay-verified sessions span extended check-in to check-out windows automatically",
      "Structured maintenance tickets route AC, plumbing, and appliance requests to engineering",
      "Nearby grocers, pharmacies, and clinics surfaced dynamically from property coordinates",
    ],
    recommendedModules: [
      { label: "Hotel Operations", to: "/features/hotel-operations" },
      { label: "AI Concierge", to: "/features/ai-concierge" },
    ],
  },
  {
    id: "hotel-chains",
    segment: "Hotel Chains",
    headline: "Standardize guest portals, permissions, and demand strategy across every property.",
    roomRange: "Multi-property portfolios",
    challenge:
      "Keeping menus, SOP workflows, and rate governance consistent while respecting property-specific outlets & locations.",
    configurationHighlights: [
      "Property-isolated Wi-Fi, nearby maps, outlets, and knowledge bases under one control plane",
      "Role-based RBAC separates property reception/GM authority from central portfolio visibility",
      "Demand Radar 3.0 catchment alerts highlight regional peaks across city clusters",
    ],
    recommendedModules: [
      { label: "Digital Guest Experience", to: "/features/digital-guest-experience" },
      { label: "About & Architecture", to: "/about" },
    ],
  },
  {
    id: "white-label-resellers",
    segment: "White-Label Resellers",
    headline: "Launch branded hospitality SaaS fleets with strict PII quarantine built in.",
    roomRange: "Agency & SaaS Partner Fleets",
    challenge:
      "Delivering turnkey modern guest portals and PMS software to client hotels without building infrastructure from scratch.",
    configurationHighlights: [
      "Partner custom domains, DNS verification, and color branding in White-Label Control Plane",
      "PII quarantine isolates partner configuration controls from private hotel guest folios",
      "12-step guided `/setup` enables property owners to configure rooms & launch rapidly",
    ],
    recommendedModules: [
      { label: "Hotel Setup Center", to: "/setup" },
      { label: "Interactive Sandbox", to: "/sandbox" },
    ],
  },
];

export const SETUP_CONCIERGE_BRIDGE = [
  {
    area: "Guest Portal Branding & Toggle Controls",
    location: "/settings/concierge",
    setupStep: "Step 10 Branding + Post-Launch Portal Builder",
    description: "Customize welcome message, hero note, logo tint, and toggle ordering/Wi-Fi/explore/checkout.",
  },
  {
    area: "Room QR Generation & PIN Security",
    location: "/rooms",
    setupStep: "Step 03 Room Inventory -> Batch Generate QR",
    description: "Issue cryptographically random codes per room, reset PINs, and export printable cards.",
  },
  {
    area: "Menu & Kitchen Station Setup",
    location: "/fnb/menu",
    setupStep: "F&B Menu Builder & KDS",
    description: "Publish outlets, categories, service hours, tax percentages, modifiers, and allergens.",
  },
  {
    area: "Encrypted Wi-Fi Profiles",
    location: "/settings/concierge",
    setupStep: "Wi-Fi Security Vault",
    description: "Add AES-256-GCM encrypted SSIDs scoped by floor or property default.",
  },
  {
    area: "Property Origin & Nearby Attractions",
    location: "/settings/concierge",
    setupStep: "Step 02 Property Address -> GPS Origin",
    description: "Anchor lat/lng coordinates to verify walking & driving ETAs for curated destinations.",
  },
  {
    area: "AI Knowledge Base & Human Takeover",
    location: "/settings/concierge & /concierge/inbox",
    setupStep: "Concierge Brain & Inbox",
    description: "Maintain grounded hotel FAQs and assign reception/duty managers for live escalation.",
  },
];

export function getFeatureBySlug(slug: string): FeatureSpec | undefined {
  return FEATURE_PAGES.find((f) => f.slug === slug);
}
