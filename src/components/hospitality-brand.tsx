import { Link } from "@tanstack/react-router";
import { HotelMark } from "./hotel-mark";
import "./hospitality.css";

export function HospitalityBrand() {
  return (
    <Link to="/" className="hospitality-brand" aria-label="AI Hotel OS home">
      <HotelMark className="hospitality-signet" />
      <span>AI Hotel <strong>OS</strong></span>
    </Link>
  );
}
