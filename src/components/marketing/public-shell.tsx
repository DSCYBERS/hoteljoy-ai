import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Menu, Rocket, X } from "lucide-react";
import { HotelMark } from "@/components/hotel-mark";

interface PublicShellProps {
  children: ReactNode;
  className?: string;
}

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="about-header">
      <div className="about-nav-container">
        <Link to="/" className="hotel-wordmark" aria-label="AI Hotel OS Home">
          <HotelMark />
          <span>
            AI Hotel <strong>OS</strong>
          </span>
        </Link>

        <nav className="about-nav-links" aria-label="Primary Navigation">
          <Link to="/">Home</Link>
          <Link to="/features">Features</Link>
          <Link to="/sandbox">Live Sandbox</Link>
          <Link to="/about">Architecture</Link>
          <Link to="/setup">Setup</Link>
          <Link to="/guest">Guest Portal</Link>
          <Link to="/book">Book Direct</Link>
        </nav>

        <div className="about-nav-actions">
          <Link to="/sandbox" className="about-cta-btn">
            <Rocket size={13} /> Try Sandbox
          </Link>
          <Link to="/auth" className="about-signin-link">
            Sign in <ArrowUpRight size={14} />
          </Link>
          <button
            type="button"
            className="public-mobile-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="public-shell-mobile-nav"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="public-shell-mobile-nav"
          className="public-mobile-drawer"
          aria-label="Mobile Navigation"
          onClick={() => setMenuOpen(false)}
        >
          <Link to="/">Home</Link>
          <Link to="/features">All Features</Link>
          <Link to="/sandbox">Interactive Product Sandbox</Link>
          <Link to="/about">Why Us & Architecture</Link>
          <Link to="/setup">Hotel Setup Center</Link>
          <Link to="/guest">Guest Portal</Link>
          <Link to="/book">Book a Room</Link>
          <Link to="/auth">Staff Sign In</Link>
        </nav>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="experience-footer">
      <Link to="/" className="hotel-wordmark" aria-label="AI Hotel OS Home">
        <HotelMark />
        <span>
          AI Hotel <strong>OS</strong>
        </span>
      </Link>
      <nav aria-label="Footer Navigation" className="experience-footer-nav">
        <Link to="/">Home</Link>
        <Link to="/features">Features</Link>
        <Link to="/features/$slug" params={{ slug: "smart-room-qr" }}>Smart Room QR</Link>
        <Link to="/sandbox">Interactive Sandbox</Link>
        <Link to="/about">Architecture &amp; 7 Pillars</Link>
        <Link to="/setup">Hotel Setup Center</Link>
        <Link to="/guest">Guest Portal</Link>
        <Link to="/book">Book Direct</Link>
        <Link to="/auth">
          Staff Sign In <ArrowUpRight size={14} />
        </Link>
      </nav>
    </footer>
  );
}

export function PublicPageShell({ children, className = "" }: PublicShellProps) {
  return (
    <div className={`hotel-experience about-experience ${className}`}>
      <PublicHeader />
      <main>{children}</main>
      <PublicFooter />
    </div>
  );
}
