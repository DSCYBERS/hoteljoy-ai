# AI Hotel OS — Demand Intelligence 3.0: Audience Taxonomy & Traveler Segmentation

## 1. Audience Taxonomy
Every discovered event is mapped to audience persona hypotheses with explicit parameters:
- `expectedSharePct`: Fraction of total attendees belonging to this persona.
- `stayPropensityPct`: Likelihood of requiring commercial lodging.
- `averageLengthOfStayDays` (ALOS): Number of nights required.
- `averageGuestsPerRoom`: Room sharing coefficient (e.g. 1.0 for solo corporate vs 2.4 for families).

## 2. Default Segmentation by Category

### TRADE_EXHIBITION & TECHNOLOGY_EVENT
- **BUSINESS_DELEGATES**: 55% share, 85% stay propensity, 2.8 ALOS, 1.1 guests/room. High ADR tolerance.
- **EXHIBITORS**: 30% share, 95% stay propensity, 4.0 ALOS (includes setup/teardown), 1.2 guests/room.
- **CONFERENCE_SPEAKERS**: 15% share, 90% stay propensity, 2.5 ALOS, 1.0 guests/room.

### SPORTS (Mega Tournaments & Championships)
- **VIP_CORPORATE**: 25% share, 90% stay propensity, 2.0 ALOS, 1.2 guests/room. Highest willingness-to-pay.
- **TRAVELING_FANS**: 65% share, 75% stay propensity, 2.0 ALOS, 2.2 guests/room.
- **GENERAL_PUBLIC / LOCAL**: 10% share, 20% stay propensity, 1.0 ALOS, 2.0 guests/room.

### CULTURAL_FESTIVAL & TOURISM
- **CULTURAL_VISITORS**: 60% share, 70% stay propensity, 2.5 ALOS, 2.4 guests/room.
- **VISITING_FAMILIES**: 30% share, 65% stay propensity, 3.0 ALOS, 2.8 guests/room.
- **TOUR_OPERATORS**: 10% share, 85% stay propensity, 2.2 ALOS, 2.0 guests/room.
