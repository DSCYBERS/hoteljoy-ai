# AI Hotel OS — White-Label Production 3.0: Demand Intelligence Integration

## 1. Shared Internet Intelligence vs. Private Hotel Intelligence
Demand Intelligence 3.0 strictly separates public/licensable event feeds from proprietary hotel operational data:

| Dimension | Shared Platform Intelligence | Private Hotel Tenant Data |
| :--- | :--- | :--- |
| **Data Scope** | Events, venues, city tourism stats, weather, Google trends | PMS on-the-books reservations, actual ADR, guest folios, cancellation logs |
| **Ownership** | Platform or source provider | Specific hotel organization tenant |
| **Visibility** | Accessible to eligible plan subscribers based on geographic rights | Quarantined; invisible to other hotels and white-label resellers |
| **Forecasting Role**| Model B (Event Uplift) | Model A (PMS Baseline) + Capacity Ceiling (80 rooms) |

## 2. Dynamic City Detection & Catchment Filtering
When a hotel owner accesses Demand Radar:
1. The property's authorized coordinates and city ID (`city_ahmedabad`) are loaded automatically from the active tenant profile.
2. Verified venues are queried through the `GeoEngine`.
3. Catchment radii (28 km for convention centers, 35 km for stadiums) filter relevant events, eliminating noise from distant non-impactful gatherings.
4. Distance-attenuated capture shares are calculated, preventing arbitrary over-projection.
