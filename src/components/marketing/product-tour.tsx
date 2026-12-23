import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BedDouble,
  BellRing,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  ClipboardList,
  Compass,
  DoorOpen,
  Hotel,
  KeyRound,
  Layers3,
  Network,
  Plug,
  QrCode,
  Radio,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Waves,
} from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import "./product-tour.css";

const chapters = [
  {
    label: "Front desk",
    icon: KeyRound,
    title: "Prepare for the next arrival.",
    detail: "Check the room board for a clean suite before the guest reaches reception.",
    screen: "Room board",
    scope: "East wing · Level 02",
  },
  {
    label: "Distribution",
    icon: Network,
    title: "Follow a room to market.",
    detail: "Trace availability from the room type to a mapped channel, then review its response.",
    screen: "Channel activity",
    scope: "Ocean suites · Distribution",
  },
  {
    label: "Guest service",
    icon: BellRing,
    title: "Carry a request across shifts.",
    detail:
      "Give the next team a clear record of the guest’s request, its owner and the next action.",
    screen: "Guest requests",
    scope: "Evening shift · Concierge",
  },
  {
    label: "Smart Room QR",
    icon: QrCode,
    title: "Scan in room. Order, connect, and explore.",
    detail:
      "Unique stay-verified room QR codes unlock Wi-Fi credentials, live restaurant menus, nearby distance guides, and AI-assisted staff messaging without downloading an app.",
    screen: "Smart Room QR Concierge",
    scope: "In-Room Portal · Stay-Verified",
  },
  {
    label: "Demand radar 3.0",
    icon: Compass,
    title: "Discover market surges before they sell out.",
    detail:
      "Scan live regional concerts, festivals and expos in your catchment radius, then simulate booking demand.",
    screen: "Predictive demand intelligence",
    scope: "Catchment: 15–60 km · Global Travel Brain",
  },
  {
    label: "Zero-touch setup",
    icon: ShieldCheck,
    title: "Self-service property onboarding.",
    detail:
      "Configure business identity, staff permissions, settlement banking, and custom domains with zero developer help.",
    screen: "Hotel setup center",
    scope: "Enterprise SaaS · Multi-Tenant Control",
  },
] as const;

const rooms = [
  ["201", "In house"],
  ["202", "Ready"],
  ["203", "Arrival"],
  ["204", "Ready"],
  ["205", "Ready"],
  ["206", "In house"],
  ["207", "Cleaning"],
  ["208", "In house"],
] as const;

function FloorPlan() {
  return (
    <>
      <div className="tour-plan" aria-label="Illustrative floor plan">
        {rooms.map(([room, state], index) => (
          <div
            className="tour-room"
            key={room}
            data-state={state}
            style={{ gridRow: index < 4 ? 1 : 3 }}
          >
            <div>
              <span>{room}</span>
              <BedDouble size={15} aria-hidden="true" />
            </div>
            <small>{state}</small>
          </div>
        ))}
        <div className="tour-corridor">
          <span />
          <DoorOpen size={12} aria-hidden="true" /> Gallery corridor
          <span />
        </div>
      </div>
      <div className="tour-desk-note">
        <span className="tour-note-icon">
          <KeyRound size={17} />
        </span>
        <div>
          <strong>Suite 203</strong>
          <small>King suite · Arrival expected at 15:00</small>
        </div>
      </div>
    </>
  );
}

function Distribution() {
  return (
    <>
      <div className="tour-channel">
        {[
          { Icon: Hotel, label: "Inventory", detail: "Ocean suite" },
          { Icon: Layers3, label: "Mapping", detail: "Suite / Flexible" },
          { Icon: Plug, label: "Test channel", detail: "Awaiting reply" },
        ].map(({ Icon, label, detail }) => (
          <div className="tour-node" key={label}>
            <span>
              <Icon size={22} />
            </span>
            <strong>{label}</strong>
            <small>{detail}</small>
          </div>
        ))}
      </div>
      <div className="tour-desk-note">
        <span className="tour-note-icon">
          <Radio size={17} />
        </span>
        <div>
          <strong>Publication queued</strong>
          <small>The example channel has yet to confirm availability.</small>
        </div>
      </div>
    </>
  );
}

function GuestService() {
  return (
    <>
      <ol className="tour-timeline">
        {[
          ["16:10", "Late checkout requested", "Front desk"],
          ["16:14", "Availability reviewed", "Duty manager"],
          ["16:20", "Guest reply pending", "Concierge"],
        ].map(([time, task, owner], index) => (
          <li key={time}>
            <span className="tour-step-icon">
              {index < 2 ? <Check size={14} /> : <CircleDot size={14} />}
            </span>
            <div>
              <strong>{task}</strong>
              <small>{owner}</small>
            </div>
            <time>{time}</time>
          </li>
        ))}
      </ol>
      <div className="tour-desk-note">
        <span className="tour-note-icon">
          <ClipboardList size={17} />
        </span>
        <div>
          <strong>Shift handover</strong>
          <small>Concierge to confirm the departure time with suite 203.</small>
        </div>
      </div>
    </>
  );
}

function DemandRadarScreen() {
  return (
    <>
      <div className="tour-demand-grid">
        <div className="tour-demand-card">
          <div className="tour-demand-header">
            <strong>Sunburn Festival Goa</strong>
            <span className="tour-badge-pill">Dec 27–30</span>
          </div>
          <small>85,000 visitors · 18 km · +42 Room Nights</small>
          <div className="tour-demand-lift">
            <span>Illustrative BAR: ₹8,500 → ₹10,200</span>
            <strong>Est. +24.8% Model Lift</strong>
          </div>
        </div>
        <div className="tour-demand-card">
          <div className="tour-demand-header">
            <strong>IFFI International Film Fest</strong>
            <span className="tour-badge-pill">Nov 20–28</span>
          </div>
          <small>14,000 visitors · 6.4 km · Est. +28 Room Nights</small>
          <div className="tour-demand-lift">
            <span>Illustrative BAR: ₹8,500 → ₹9,800</span>
            <strong>Est. +18.4% Model Lift</strong>
          </div>
        </div>
      </div>
      <div className="tour-desk-note">
        <span className="tour-note-icon">
          <Compass size={17} />
        </span>
        <div>
          <strong>AI Strategy Recommendation</strong>
          <small>Dual-control 1-click approval for 2-night minimum stay & dynamic rate.</small>
        </div>
      </div>
    </>
  );
}

function SetupScreen() {
  return (
    <>
      <div className="tour-setup-flow">
        {[
          { label: "01 Property", status: "Verified" },
          { label: "02 Staff RBAC", status: "19 Roles" },
          { label: "03 Banking", status: "KYC Active" },
          { label: "04 Distribution", status: "ARI Synced" },
          { label: "05 Domain SSL", status: "Protected" },
        ].map((item) => (
          <div key={item.label} className="tour-setup-chip">
            <CheckCircle2 size={13} className="text-emerald-700" />
            <span>{item.label}</span>
            <small>{item.status}</small>
          </div>
        ))}
      </div>
      <div className="tour-desk-note">
        <span className="tour-note-icon">
          <ShieldCheck size={17} />
        </span>
        <div>
          <strong>Production Go/No-Go Passed</strong>
          <small>Zero-touch deployment ready with Cloudflare Edge security.</small>
        </div>
      </div>
    </>
  );
}

function SmartRoomQrScreen() {
  const [roleView, setRoleView] = useState<"Guest" | "Kitchen" | "Housekeeping" | "Reception" | "Management">("Guest");

  const ROLE_SNAPSHOTS = {
    Guest: {
      headline: "Room 304 · Stay-Verified Mobile Portal",
      rows: [
        "1. Scans bedside QR -> enters stay PIN (rate-limited, HMAC HttpOnly cookie)",
        "2. Places Coastal Curry order + reveals encrypted Wi-Fi QR",
        "3. Sees live ticket progression: Placed -> Preparing -> Ready -> Delivered",
      ],
    },
    Kitchen: {
      headline: "Kitchen Display System (/fnb/menu)",
      rows: [
        "1. Receives KOT ticket routed to HOT_LINE station with allergy instructions",
        "2. Chefs tap Start Prep -> Mark Ready (updates room portal immediately)",
        "3. Stock 86 toggle hides unavailable dishes across all rooms in real time",
      ],
    },
    Housekeeping: {
      headline: "Housekeeping Queue (/housekeeping & /concierge/inbox)",
      rows: [
        "1. Towel/turn-down request routes via routing.server.ts to HOUSEKEEPING",
        "2. Syncs linked record into Supabase housekeeping_tasks with SLA target",
        "3. Resolving ticket notifies guest portal and updates shift log",
      ],
    },
    Reception: {
      headline: "Front Desk & Inbox (/concierge/inbox & /reservations)",
      rows: [
        "1. Monitors AI Concierge replies and escalations (refund/billing guardrails)",
        "2. Pauses AI for human takeover + adds hidden internal shift notes",
        "3. Checkout automatically revokes active guest_access_sessions",
      ],
    },
    Management: {
      headline: "Guest Experience Command Center (/dashboard/guest-experience)",
      rows: [
        "1. Reviews live QR scan conversion, ordering revenue & SLA completion",
        "2. Controls facility visibility, nearby origin coordinates & knowledge base",
        "3. Pairs in-room conversion analytics with Demand Radar 3.0 surges",
      ],
    },
  } as const;

  const snap = ROLE_SNAPSHOTS[roleView];

  return (
    <>
      <div className="tour-qr-roles" role="group" aria-label="Synchronized interface views">
        {(Object.keys(ROLE_SNAPSHOTS) as Array<keyof typeof ROLE_SNAPSHOTS>).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleView(r)}
            className={roleView === r ? "tour-qr-role-btn tour-qr-role-btn--active" : "tour-qr-role-btn"}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="tour-qr-role-card">
        <strong>{snap.headline}</strong>
        <ul>
          {snap.rows.map((row) => (
            <li key={row}>{row}</li>
          ))}
        </ul>
      </div>

      <div className="tour-qr-pipeline">
        <span>Guest action</span>
        <span>→ Secure API</span>
        <span>→ Service engine</span>
        <span>→ AI routing</span>
        <span>→ Staff queue</span>
        <span>→ Status sync</span>
        <span>→ Guest alert</span>
        <span>→ Analytics</span>
      </div>

      <div className="tour-desk-note">
        <span className="tour-note-icon">
          <QrCode size={17} />
        </span>
        <div>
          <strong>Canonical Cross-Role State</strong>
          <small>All five interfaces read and update shared Neon &amp; Supabase hospitality records.</small>
        </div>
      </div>
    </>
  );
}

const screens = [FloorPlan, Distribution, GuestService, SmartRoomQrScreen, DemandRadarScreen, SetupScreen];
const stickyQuery =
  "(min-width: 960px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)";

export default function ProductTour() {
  const [active, setActive] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const media = window.matchMedia(stickyQuery);
    let raf = 0;
    function update() {
      raf = 0;
      if (!media.matches || !stage.current || !frame.current) return;
      const bounds = stage.current.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(frame.current).top);
      const travel = bounds.height - frame.current.offsetHeight;
      if (travel <= 0) return;
      const progress = Math.max(0, Math.min(1, (top - bounds.top) / travel));
      setActive(Math.round(progress * (chapters.length - 1)));
    }
    function schedule() {
      if (!raf) raf = window.requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  function select(index: number) {
    setActive(index);
    if (!stage.current || !frame.current || !window.matchMedia(stickyQuery).matches) return;
    const bounds = stage.current.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(frame.current).top);
    const offset = ((bounds.height - frame.current.offsetHeight) * index) / (chapters.length - 1);
    window.scrollTo({ top: window.scrollY + bounds.top - top + offset, behavior: "instant" });
  }

  function handleKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown")
      next = (index + 1) % chapters.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
      next = (index + chapters.length - 1) % chapters.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = chapters.length - 1;
    else return;
    event.preventDefault();
    select(next);
    buttons.current[next]?.focus({ preventScroll: true });
  }

  const chapter = chapters[active];
  const Screen = screens[active];
  return (
    <section id="platform" className="hotel-tour" aria-labelledby="tour-title">
      <div className="tour-container">
        <header className="tour-heading">
          <p className="tour-label">
            <span /> The platform
          </p>
          <h2 id="tour-title">
            Inside the <em>hotel.</em>
          </h2>
        </header>
        <div ref={stage} className="tour-scroll-stage">
          <div ref={frame} className="tour-frame">
            <div className="tour-index">
              <div className="tour-tabs" role="tablist" aria-label="Explore hotel workflows">
                {chapters.map(({ label, icon: Icon }, index) => (
                  <button
                    key={label}
                    id={`tour-tab-${index}`}
                    role="tab"
                    type="button"
                    aria-selected={active === index}
                    aria-controls={`tour-panel-${index}`}
                    tabIndex={active === index ? 0 : -1}
                    ref={(node) => {
                      buttons.current[index] = node;
                    }}
                    onKeyDown={(event) => handleKeys(event, index)}
                    onClick={() => select(index)}
                  >
                    <Icon size={18} strokeWidth={1.5} />
                    <span>{label}</span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
              <div key={chapter.label} className="tour-copy">
                <h3>{chapter.title}</h3>
                <p>{chapter.detail}</p>
              </div>
            </div>
            <div className="tour-board">
              <div className="tour-board-bar">
                <span>
                  <Hotel size={17} /> AI HOTEL OS
                </span>
                <small>Illustrative demo</small>
              </div>
              {chapters.map((item, index) => (
                <div
                  key={item.label}
                  role="tabpanel"
                  aria-labelledby={`tour-tab-${index}`}
                  id={`tour-panel-${index}`}
                  hidden={active !== index}
                  tabIndex={0}
                  className="tour-screen"
                >
                  {active === index && (
                    <>
                      <div className="tour-screen-label">
                        <span>
                          <Waves size={15} /> Cove House
                        </span>
                        <span>
                          <Sun size={13} /> {active === 2 ? "Evening" : "Day shift"}
                        </span>
                      </div>
                      <h4>{chapter.screen}</h4>
                      <p className="tour-scope">{chapter.scope}</p>
                      <Screen />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TourClosing() {
  return (
    <section className="tour-closing" id="visit" aria-labelledby="tour-closing-title">
      <div className="tour-container">
        <div className="tour-end-copy">
          <h2 id="tour-closing-title">
            Ready for your
            <br />
            <em>next arrival?</em>
          </h2>
          <div className="tour-end-links">
            <Link to="/sandbox">
              Interactive sandbox <ArrowRight size={16} />
            </Link>
            <Link to="/features">
              All features <ArrowRight size={16} />
            </Link>
            <Link to="/setup">
              Hotel Setup <ArrowRight size={16} />
            </Link>
            <Link to="/auth">
              Staff sign in <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <div className="tour-arches" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
