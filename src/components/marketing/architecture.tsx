import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BedDouble,
  BellRing,
  Box,
  ChevronLeft,
  ChevronRight,
  Film,
  MessageSquare,
  QrCode,
  Rotate3D,
  RotateCcw,
  Sparkles,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";

const Model = lazy(() => import("@/components/hero/hero-scene"));

const levels = [
  { name: "Arrival hall", area: "Front desk & Check-in", detail: "Follow a guest stay from arrival check-in to QR session activation." },
  { name: "Guest suites", area: "Suite 204 & 304", detail: "Select a suite below to inspect the room QR stand, encrypted Wi-Fi, dining, and housekeeping hotspots." },
  { name: "Roof terrace", area: "Spa, Pool & Facilities", detail: "Connect property amenities, cabanas, and nearby experiences directly to the guest phone." },
];

const SUITE_HOTSPOTS = [
  {
    id: "room-qr",
    label: "Room QR stand",
    icon: QrCode,
    title: "Bedside Smart Room QR Stand",
    summary: "128-bit cryptographic token opens the stay portal over HTTPS; private actions unlock after stay PIN verification.",
    featureSlug: "smart-room-qr",
  },
  {
    id: "wifi",
    label: "Wi-Fi access",
    icon: Wifi,
    title: "Floor-Scoped Encrypted Wi-Fi",
    summary: "Suite 204/304 resolves its matching AES-256-GCM encrypted SSID profile with 1-tap copy and native scan-to-join QR.",
    featureSlug: "smart-wifi",
  },
  {
    id: "dining",
    label: "Room dining",
    icon: UtensilsCrossed,
    title: "In-Room Dining & Live KDS",
    summary: "Custom dining orders route immediately to kitchen station queues and post idempotent charges to the suite folio.",
    featureSlug: "in-room-dining",
  },
  {
    id: "housekeeping",
    label: "Housekeeping",
    icon: BellRing,
    title: "Housekeeping & Maintenance Dispatch",
    summary: "Extra towels, turn-down, and AC issues classify automatically by department and sync into staff task queues.",
    featureSlug: "hotel-operations",
  },
  {
    id: "assistance",
    label: "Guest assistance",
    icon: MessageSquare,
    title: "AI Concierge + Reception Takeover",
    summary: "Multilingual property-grounded assistant answers house questions and escalates sensitive topics to front desk.",
    featureSlug: "ai-concierge",
  },
  {
    id: "facilities",
    label: "Hotel facilities",
    icon: Sparkles,
    title: "Spa, Pool & Property Facilities",
    summary: "Live timings, booking requirements, and curated nearby attractions measured from your exact property GPS origin.",
    featureSlug: "digital-guest-experience",
  },
] as const;

class SceneBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function Architecture() {
  const [floor, setFloor] = useState(1);
  const [selectedSuite, setSelectedSuite] = useState<"204" | "304">("304");
  const [selectedHotspot, setSelectedHotspot] = useState<string>("room-qr");
  const [model, setModel] = useState(false);
  const [film, setFilm] = useState(true);
  const [failed, setFailed] = useState(false);
  const [angle, setAngle] = useState(0);
  const [reset, setReset] = useState(0);
  const section = useRef<HTMLElement>(null);
  const orbitFilm = useRef<HTMLVideoElement>(null);
  const [loadFilm, setLoadFilm] = useState(false);
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const node = section.current;
    if (!node || !film || model || reduced) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const video = orbitFilm.current;
      if (!video || !Number.isFinite(video.duration) || video.seeking) return;
      const bounds = node.getBoundingClientRect();
      const fraction = Math.min(1, Math.max(0, (innerHeight - bounds.top) / (innerHeight + bounds.height)));
      const time = fraction * Math.max(0, video.duration - 0.08);
      if (Math.abs(video.currentTime - time) > 0.06) video.currentTime = time;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setLoadFilm(true);
        window.addEventListener("scroll", schedule, { passive: true });
        schedule();
      } else window.removeEventListener("scroll", schedule);
    }, { rootMargin: "160px" });
    observer.observe(node);
    const video = orbitFilm.current;
    video?.addEventListener("loadedmetadata", schedule);
    video?.addEventListener("seeked", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      video?.removeEventListener("loadedmetadata", schedule);
      video?.removeEventListener("seeked", schedule);
    };
  }, [film, model, reduced]);

  const loseModel = () => { setModel(false); setFailed(true); };
  const activeHotspot = SUITE_HOTSPOTS.find((h) => h.id === selectedHotspot) || SUITE_HOTSPOTS[0];
  const ActiveHotspotIcon = activeHotspot.icon;

  return (
    <section id="architecture" ref={section} className="architecture" aria-labelledby="studio-title">
      <div className="studio-layout">
        <div className="studio-intro">
          <p className="experience-kicker"><span /> 3D Architecture studio</p>
          <h2 id="studio-title">Inside the<br /><em>property.</em></h2>
          <p>Explore the coastal pavilion floor by floor, select a guest suite, and inspect each digital hotspot connecting the physical room to AI Hotel OS.</p>

          <div className="studio-levels" aria-label="Hotel floors">
            {levels.map((level, index) => (
              <button
                key={level.name}
                type="button"
                aria-pressed={floor === index}
                onClick={() => { setFloor(index); setFilm(false); }}
              >
                <span className="studio-floor-num">0{index + 1}</span>
                {level.name}
                <ChevronRight size={16} />
              </button>
            ))}
          </div>

          <div className="studio-suite-selector">
            <small>Select Guest Suite Experience</small>
            <div className="studio-suite-pills">
              {(["204", "304"] as const).map((suite) => (
                <button
                  key={suite}
                  type="button"
                  onClick={() => {
                    setFloor(1);
                    setSelectedSuite(suite);
                  }}
                  className={selectedSuite === suite ? "studio-suite-btn studio-suite-btn--active" : "studio-suite-btn"}
                >
                  <BedDouble size={14} /> Suite {suite}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="studio-stage">
          <div className="studio-stage-title">
            <Box size={17} /> Pavilion model · Suite {selectedSuite}
            <span>{model ? "Orbit view" : film ? "Architectural film" : "Floor diagram"}</span>
          </div>

          <div className="studio-viewport">
            {model ? (
              <SceneBoundary onFailure={loseModel}>
                <Suspense fallback={<p className="studio-loading" role="status">Loading pavilion…</p>}>
                  <Model key={reset} level={floor} onFailure={loseModel} />
                </Suspense>
              </SceneBoundary>
            ) : film ? (
              <video
                ref={orbitFilm}
                className="studio-orbit-film"
                src={loadFilm && !reduced ? "/media/pavilion-orbit.mp4" : undefined}
                poster="/media/pavilion-orbit.webp"
                muted
                playsInline
                preload="auto"
                aria-label="Three-dimensional orbit around the hotel pavilion"
                onError={() => setFilm(false)}
              />
            ) : (
              <div className="studio-plan" aria-hidden="true">
                <div className="studio-maquette" style={{ transform: `rotateX(57deg) rotateZ(${-35 + angle * 15}deg)` }}>
                  <div className="studio-ground"><i /></div>
                  {levels.map((level, i) => (
                    <div
                      className="studio-storey"
                      key={level.name}
                      data-active={floor === i}
                      style={{ transform: `translateZ(${17 + i * 47}px) scale(${1 - i * 0.085})` }}
                    >
                      <i /><b /><u />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="studio-model-tools">
            {!film && (
              <button
                type="button"
                onClick={() => (model ? setReset(reset + 1) : setAngle(angle - 1))}
                aria-label={model ? "Reset orbit" : "Rotate floor diagram left"}
              >
                {model ? <RotateCcw size={16} /> : <ChevronLeft size={16} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => { setFilm(false); setModel(!model); }}
              disabled={failed}
            >
              <Rotate3D size={16} />
              {failed ? "Floor diagram" : model ? "Show diagram" : "Orbit in 3D"}
            </button>
            {!model && !film && (
              <button type="button" onClick={() => setAngle(angle + 1)} aria-label="Rotate floor diagram right">
                <ChevronRight size={16} />
              </button>
            )}
            {!film && (
              <button type="button" onClick={() => { setFilm(true); setModel(false); }}>
                <Film size={16} /> View film
              </button>
            )}
          </div>

          {/* Interactive Digital Guest Experience Hotspots */}
          <div className="studio-hotspots-panel">
            <div className="studio-hotspots-bar">
              <small>Suite {selectedSuite} Interactive Hotspots</small>
              <div className="studio-hotspot-chips">
                {SUITE_HOTSPOTS.map((spot) => {
                  const Icon = spot.icon;
                  const active = spot.id === activeHotspot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setSelectedHotspot(spot.id)}
                      className={active ? "studio-spot-btn studio-spot-btn--active" : "studio-spot-btn"}
                    >
                      <Icon size={13} />
                      <span>{spot.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="studio-hotspot-detail" aria-live="polite">
              <div className="studio-hotspot-copy">
                <span className="studio-hotspot-title">
                  <ActiveHotspotIcon size={15} /> {activeHotspot.title}
                </span>
                <p>{activeHotspot.summary}</p>
              </div>
              <div className="studio-hotspot-links">
                <Link to="/sandbox">
                  Try in Sandbox <ArrowRight size={13} />
                </Link>
                <Link to="/features/$slug" params={{ slug: activeHotspot.featureSlug }}>
                  Feature Details <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>

          <div className="studio-caption" aria-live="polite">
            <div><span>Level 0{floor + 1}</span><strong>{levels[floor].area}</strong></div>
            <p>{levels[floor].detail}</p>
          </div>
          {failed && (
            <p className="studio-message" role="status">
              3D rendering is unavailable on this device. Use the floor diagram to explore.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
