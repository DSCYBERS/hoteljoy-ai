# AI HOTEL OS — Demand Radar Geographic & Catchment Engine

**Engine Component:** `GeoEngine` (`src/lib/demand/geo-engine.server.ts`)

---

## 1. Geographic Hierarchy

The system models location at 5 distinct levels:
1. **Country:** ISO 3166-1 alpha-2 (`IN`, `US`, `GB`, `AE`).
2. **State / Region:** ISO 3166-2 (`IN-GJ` Gujarat, `IN-MH` Maharashtra, `IN-RJ` Rajasthan, `IN-GA` Goa, `US-CA` California, etc.).
3. **City / Metropolitan Area:** City identities with latitude, longitude, and timezone.
4. **Venue:** Major event venues, convention centers, stadiums, and exhibition grounds with verified capacity.
5. **Hotel Catchment:** The geographic sphere of influence around a venue affecting individual hotel properties.

---

## 2. Catchment Calculation & Distance Formulas

Distance is computed using the spherical Haversine formula:

$$d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)}\right)$$

Where $R = 6,371$ km, $\phi$ is latitude, and $\lambda$ is longitude.

### Catchment Radii by Venue Type
- **STADIUM / MEGA-FESTIVAL:** $R_{\text{catchment}} = 35$ km (e.g. Narendra Modi Stadium, 132k capacity).
- **CONVENTION_CENTER / EXHIBITION_GROUND:** $R_{\text{catchment}} = 28$ km (e.g. Mahatma Mandir, Jio World, JECC).
- **ARENA / THEATER:** $R_{\text{catchment}} = 18$ km.

Hotels within the catchment radius are modeled with distance-attenuated demand capture:
$$s_{\text{attenuated}} = s_{\text{base}} \times \max\left(0.3, 1 - \frac{d}{R_{\text{catchment}}} \times 0.7\right)$$
Hotels closer to the venue capture a higher proportion of event attendees.
