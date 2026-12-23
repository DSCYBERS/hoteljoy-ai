# Animation system

`src/components/motion/motion-reveal.tsx` provides the shared scroll reveal. It observes content once, uses transform and opacity, and immediately reveals content when reduced motion is requested or IntersectionObserver is unavailable.

The existing lazy `HeroScene` remains marketing-only. It is not imported by authenticated dashboard, reservation, finance, or OTA routes.
