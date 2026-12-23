import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sparkles,
  TrendingUp,
  MapPin,
  Calendar,
  Users,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Compass,
  DollarSign,
  BarChart3,
  Percent,
} from "lucide-react";

interface EventPreview {
  id: string;
  title: string;
  category: "MUSIC_FESTIVAL" | "CONFERENCE" | "CULTURAL";
  dateRange: string;
  distanceKm: number;
  expectedAttendance: string;
  projectedRoomNights: number;
  travelerType: string;
  recommendedAdr: string;
  currentAdr: string;
  status: "DETECTED" | "VERIFIED";
  source: string;
}

const LIVE_EVENTS: EventPreview[] = [
  {
    id: "evt_sunburn_2026",
    title: "Sunburn Festival Goa 2026",
    category: "MUSIC_FESTIVAL",
    dateRange: "Dec 27 – Dec 30, 2026",
    distanceKm: 18.2,
    expectedAttendance: "85,000",
    projectedRoomNights: 42,
    travelerType: "High-Spend Youth & Leisure",
    currentAdr: "₹8,500",
    recommendedAdr: "₹10,200",
    status: "VERIFIED",
    source: "Incredible India · Verified Govt Feed",
  },
  {
    id: "evt_iffi_2026",
    title: "57th International Film Festival of India (IFFI)",
    category: "CULTURAL",
    dateRange: "Nov 20 – Nov 28, 2026",
    distanceKm: 6.4,
    expectedAttendance: "14,000",
    projectedRoomNights: 28,
    travelerType: "VIP Delegates & Film Industry",
    currentAdr: "₹8,500",
    recommendedAdr: "₹9,800",
    status: "VERIFIED",
    source: "Govt of Goa Tourism & Eventbrite",
  },
  {
    id: "evt_tech_summit_2026",
    title: "Goa Global Tech & AI Founders Summit",
    category: "CONFERENCE",
    dateRange: "Jan 14 – Jan 17, 2027",
    distanceKm: 4.8,
    expectedAttendance: "4,200",
    projectedRoomNights: 19,
    travelerType: "Executive & Corporate Stay",
    currentAdr: "₹8,500",
    recommendedAdr: "₹9,500",
    status: "VERIFIED",
    source: "PredictHQ API · Business License",
  },
];

export function DemandShowcase() {
  const [selectedEventId, setSelectedEventId] = useState<string>("evt_sunburn_2026");
  const [approved, setApproved] = useState<Record<string, boolean>>({});

  const activeEvent = LIVE_EVENTS.find((e) => e.id === selectedEventId) || LIVE_EVENTS[0];
  const isApproved = approved[activeEvent.id] ?? false;

  const handleApprove = (id: string) => {
    setApproved((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section id="demand-radar" className="demand-showcase" aria-labelledby="demand-title">
      <div className="demand-container">
        <header className="demand-header">
          <p className="experience-kicker">
            <span /> Demand Intelligence 3.0
          </p>
          <h2 id="demand-title">
            Global Travel Brain.
            <br />
            <em>Predict bookings before they happen.</em>
          </h2>
          <p className="demand-subtitle">
            AI Demand Radar continuously scans live cultural events, festivals, conferences and seasonal travel trends within your hotel’s catchment radius. It calculates expected room night capture, simulates revenue impact, and delivers 1-click rate optimization.
          </p>
        </header>

        {/* Live Interactive Grid */}
        <div className="demand-grid">
          {/* Left Column: Discovered Event Signals */}
          <div className="demand-events-panel">
            <div className="demand-panel-heading">
              <div className="demand-heading-title">
                <Compass size={18} className="text-amber-600" />
                <span>Verified Regional Event Signals</span>
              </div>
              <span className="demand-live-pill">
                <span className="demand-live-dot" /> Live Active Radar
              </span>
            </div>

            <div className="demand-event-list">
              {LIVE_EVENTS.map((event) => {
                const isSelected = event.id === activeEvent.id;
                const isEventApproved = approved[event.id];

                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setSelectedEventId(event.id)}
                    className={`demand-event-card ${isSelected ? "demand-event-card--active" : ""}`}
                  >
                    <div className="demand-card-top">
                      <span className="demand-event-category">{event.category.replace("_", " ")}</span>
                      <span className="demand-event-source">
                        <ShieldCheck size={12} /> {event.source.split("·")[0].trim()}
                      </span>
                    </div>

                    <h4 className="demand-event-title">{event.title}</h4>

                    <div className="demand-card-meta">
                      <span>
                        <Calendar size={13} /> {event.dateRange}
                      </span>
                      <span>
                        <MapPin size={13} /> {event.distanceKm} km away
                      </span>
                      <span>
                        <Users size={13} /> {event.expectedAttendance} attendees
                      </span>
                    </div>

                    <div className="demand-card-impact">
                      <div className="demand-impact-metric">
                        <small>Model Est. Capture</small>
                        <strong>+{event.projectedRoomNights} R/N (Est.)</strong>
                      </div>
                      <div className="demand-impact-action">
                        {isEventApproved ? (
                          <span className="demand-approved-badge">
                            <CheckCircle2 size={13} /> Strategy Queued
                          </span>
                        ) : (
                          <span className="demand-pending-badge">
                            <TrendingUp size={13} /> Est. +20% ADR
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Predictive What-If Simulation & One-Click Decision */}
          <div className="demand-simulation-panel">
            <div className="demand-panel-heading">
              <div className="demand-heading-title">
                <BarChart3 size={18} className="text-emerald-700" />
                <span>What-If Revenue Simulator & Approval</span>
              </div>
              <span className="demand-mono-tag">Dual-Control RBAC</span>
            </div>

            <div className="demand-sim-card">
              <div className="demand-sim-header">
                <div>
                  <small className="demand-sim-kicker">Target Stay Window</small>
                  <h3>{activeEvent.title}</h3>
                  <p className="demand-sim-dates">{activeEvent.dateRange}</p>
                </div>
                <div className="demand-catchment-pill">
                  <MapPin size={13} /> Catchment: {activeEvent.distanceKm < 10 ? "Driving (15km)" : "Destination (60km)"}
                </div>
              </div>

              {/* Simulation Metrics Grid */}
              <div className="demand-metrics-row">
                <div className="demand-metric-box">
                  <small>Current ADR</small>
                  <span className="demand-val-muted">{activeEvent.currentAdr}</span>
                </div>
                <div className="demand-metric-box demand-metric-box--highlight">
                  <small>Optimized ADR</small>
                  <span className="demand-val-highlight">{activeEvent.recommendedAdr}</span>
                  <span className="demand-lift-tag">
                    <TrendingUp size={11} /> +20.0%
                  </span>
                </div>
                <div className="demand-metric-box">
                  <small>Estimated Demand</small>
                  <span className="demand-val-green">+{activeEvent.projectedRoomNights} R/N</span>
                </div>
                <div className="demand-metric-box">
                  <small>Simulated RevPAR Est.</small>
                  <span className="demand-val-gold">+24.8% (Est.)</span>
                </div>
              </div>

              {/* AI Recommendation Strategy */}
              <div className="demand-strategy-box">
                <div className="demand-strategy-label">
                  <Sparkles size={14} className="text-amber-500" />
                  <strong>AI Travel Brain Strategy Recommendation</strong>
                </div>
                <p>
                  High traveler volume for <em>{activeEvent.title}</em> matches your boutique suite inventory profile ({activeEvent.travelerType}). Implement a <strong>2-night minimum stay</strong> rule across flex rate plans and adjust BAR from {activeEvent.currentAdr} to {activeEvent.recommendedAdr} to capture early booking compression.
                </p>
                <div className="demand-strategy-chips">
                  <span>✓ 2-Night Min Stay</span>
                  <span>✓ Dual-Control Audit</span>
                  <span>✓ Direct First-Party & OTA Sync</span>
                </div>
              </div>

              {/* Decision Action Area */}
              <div className="demand-approval-area">
                {isApproved ? (
                  <div className="demand-approved-banner">
                    <CheckCircle2 size={18} className="text-emerald-700" />
                    <div>
                      <strong>Rate Optimization Approved & Active</strong>
                      <p>Rate plans and minimum stay restrictions updated in property inventory with full audit trail.</p>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApprove(activeEvent.id)}
                    className="demand-approve-btn"
                  >
                    <span>Approve & Apply Rate Strategy ({activeEvent.recommendedAdr})</span>
                    <ArrowRight size={16} />
                  </button>
                )}

                <div className="demand-full-link-wrap">
                  <Link to="/dashboard/demand" className="demand-full-link">
                    Open Full Demand Radar Dashboard <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
