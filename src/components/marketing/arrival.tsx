import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowDownRight, ArrowUpRight, Compass, Menu, Pause, Play, QrCode, Rocket, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { HotelMark } from "@/components/hotel-mark";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function Arrival() {
  const hero = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [menu, setMenu] = useState(false);
  const [film, setFilm] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const [visible, setVisible] = useState(false);
  const [preference, setPreference] = useState<"play" | "pause" | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const profile = matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const update = () => { setAutomatic(profile.matches && !connection?.saveData); setPreference(null); };
    update();
    profile.addEventListener("change", update);
    let inView = true;
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; updateVisibility(); });
    if (hero.current) observer.observe(hero.current);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      profile.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", updateVisibility);
      observer.disconnect();
    };
  }, []);

  const shouldPlay = (preference === "play" || (preference === null && automatic)) && visible && !film && !failed;
  useEffect(() => {
    if (shouldPlay && !loaded) { setLoaded(true); return; }
    const element = video.current;
    if (!element) return;
    if (shouldPlay) void element.play().catch(() => setPlaying(false));
    else element.pause();
  }, [shouldPlay, loaded]);

  return (
    <section className="arrival" id="arrival" aria-labelledby="arrival-heading" ref={hero}>
      <picture className="arrival-image">
        <source media="(max-width: 650px)" srcSet="/media/arrival-mobile.webp" />
        <img src="/media/arrival.webp" alt="" fetchPriority="high" width="1600" height="900" />
      </picture>
      {loaded && !failed && (
        <video
          className="arrival-video"
          data-ready={videoReady}
          ref={video}
          src="/media/arrival.mp4"
          muted
          playsInline
          loop
          aria-hidden="true"
          onPlaying={() => { setPlaying(true); setVideoReady(true); }}
          onPause={() => setPlaying(false)}
          onError={() => { setFailed(true); setPlaying(false); }}
        />
      )}
      <div className="arrival-shade" aria-hidden="true" />
      <header className="arrival-nav">
        <a href="#arrival" className="hotel-wordmark"><HotelMark /><span>AI Hotel <strong>OS</strong></span></a>
        <nav className="arrival-desktop-links" aria-label="Main">
          <Link to="/features">Features</Link>
          <Link to="/sandbox">Sandbox</Link>
          <a href="#guest-journey">Guest 360</a>
          <a href="#demand-radar">Demand radar</a>
          <a href="#platform">Tour</a>
          <a href="#architecture">3D studio</a>
          <Link to="/about">Why us</Link>
          <Link to="/book">Book</Link>
        </nav>
        <div className="arrival-actions">
          <Link to="/setup" className="arrival-setup-pill">
            <Rocket size={13} /> Setup
          </Link>
          <Link to="/auth" className="arrival-login">Sign in <ArrowUpRight size={15} /></Link>
          <button
            className="arrival-menu-toggle"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls="arrival-mobile-menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        {menu && (
          <nav
            id="arrival-mobile-menu"
            className="arrival-mobile-menu"
            aria-label="Mobile"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setMenu(false);
                hero.current?.querySelector<HTMLButtonElement>(".arrival-menu-toggle")?.focus();
              }
            }}
            onClick={() => setMenu(false)}
          >
            <Link to="/features">All features</Link>
            <Link to="/sandbox">Interactive sandbox</Link>
            <a href="#guest-journey">Smart Guest Experience 360</a>
            <a href="#demand-radar">Demand radar 3.0</a>
            <a href="#platform">Platform tour</a>
            <a href="#architecture">3D architecture studio</a>
            <Link to="/about">Why us &amp; Architecture</Link>
            <Link to="/setup">Hotel setup center</Link>
            <Link to="/guest">Guest QR portal</Link>
            <Link to="/book">Book a room</Link>
            <Link to="/auth">Staff sign in</Link>
          </nav>
        )}
      </header>
      <div className="arrival-copy">
        <p className="experience-kicker"><span /> Smart Guest Experience 360 · Demand Radar 3.0 · White-Label SaaS</p>
        <h1 id="arrival-heading">
          <span>One operating system.</span>{" "}
          <span>Every hotel. Every guest.</span>{" "}
          <em>Every moment.</em>
        </h1>
        <p className="arrival-deck">
          From autonomous demand intelligence to seamless in-room experiences, AI Hotel OS connects your entire property through one intelligent hospitality operating system.
        </p>
        <div className="arrival-buttons">
          <Link to="/sandbox" className="arrival-primary">
            Experience Live Sandbox <QrCode size={17} />
          </Link>
          <Link to="/auth" className="arrival-secondary-action">
            Launch Live Hotel OS <Rocket size={17} />
          </Link>
          <a className="arrival-secondary-action" href="#demand-radar">
            Demand Radar 3.0 <Compass size={17} />
          </a>
          <Link to="/setup" className="arrival-secondary-action">
            Zero-Touch Setup <ArrowDownRight size={17} />
          </Link>
          <Dialog open={film} onOpenChange={setFilm}>
            <DialogTrigger asChild>
              <button className="arrival-watch"><span><Play size={14} fill="currentColor" /></span> Watch the film</button>
            </DialogTrigger>
            <DialogContent className="w-[94vw] max-w-5xl border-white/20 bg-[#0b201e] p-4 text-white sm:p-6">
              <DialogTitle className="pr-8 font-serif text-2xl font-normal">The arrival film</DialogTitle>
              <video
                controls
                autoPlay
                muted
                playsInline
                preload="metadata"
                className="aspect-video w-full rounded-sm bg-black"
                poster="/media/arrival.webp"
                src="/media/arrival.mp4"
                aria-label="Cinematic view of a coastal hotel at dusk"
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div className="arrival-base">
        <a href="#guest-journey"><ArrowDown size={15} /> Scroll to explore the guest journey</a>
        <div className="arrival-film-controls">
          <span>Arrival film</span>
          <i />
          <button
            disabled={failed}
            aria-label={playing ? "Pause background film" : "Play background film"}
            onClick={() => setPreference(playing ? "pause" : "play")}
          >
            {playing ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
          </button>
        </div>
      </div>
    </section>
  );
}
