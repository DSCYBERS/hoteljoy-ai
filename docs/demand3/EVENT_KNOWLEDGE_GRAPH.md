# AI Hotel OS — Demand Intelligence 3.0: Travel Knowledge Graph

## 1. Node Taxonomy
The Travel Knowledge Graph (`TKG`) models seven interconnected hospitality entities:
- `HOTEL`: Physical lodging property (e.g., `prop_horizon_grand`, 80 rooms, coordinates [23.03, 72.58]).
- `CITY`: Metropolitan market node (e.g., `city_ahmedabad`, population 8.6M, timezone Asia/Kolkata).
- `VENUE`: Event hosting facility (e.g., `venue_mahatma_mandir`, capacity 15,000, convention type).
- `EVENT`: Scheduled happening (e.g., `evt_vibrant_gujarat_2027`, 45,000 expected attendees).
- `STAY_DATE`: Discrete calendar date influenced by event demand (e.g., `2027-01-10`).
- `AUDIENCE_SEGMENT`: Classified traveler personas (e.g., `BUSINESS_DELEGATES`, `EXHIBITORS`, `SPORTS_FANS`).
- `RECOMMENDATION`: Revenue optimization actions generated for human review (e.g., `rec_vg_2027_rate_increase`).

## 2. Graph Relationship Schema

| Source Node | Target Node | Relationship | Weight Definition |
| :--- | :--- | :--- | :--- |
| `HOTEL` | `CITY` | `LOCATED_IN` | N/A (Categorical) |
| `VENUE` | `CITY` | `LOCATED_IN` | N/A (Categorical) |
| `EVENT` | `VENUE` | `HOSTED_AT` | N/A (Categorical) |
| `VENUE` | `HOTEL` | `AFFECTS_CATCHMENT` | Normalized distance attenuation factor: `[0.05, 1.0]` |
| `EVENT` | `STAY_DATE` | `INFLUENCES_STAY_DATE` | Date overlap intensity |
| `EVENT` | `AUDIENCE_SEGMENT` | `DRAWS_AUDIENCE` | Expected audience share percentage `(0.0 to 1.0)` |
| `RECOMMENDATION` | `HOTEL` | `GOVERNS_ACTION` | Governance linkage |
| `STAY_DATE` | `RECOMMENDATION` | `TRIGGERS_ACTION` | Pacing & compression trigger |

## 3. Distance Attenuation Formula
For any venue $v$ and hotel $h$:
$$\text{Weight}_{v \to h} = \max\left(0.05, 1.0 - 0.8 \times \frac{d(v, h)}{R_{\text{catchment}}}\right)$$
Where $d(v, h)$ is the Haversine distance in kilometers and $R_{\text{catchment}}$ is the category-specific radius (e.g. 28 km for convention grounds, 35 km for mega-stadiums).
