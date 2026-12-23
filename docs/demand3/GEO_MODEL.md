# AI Hotel OS — Demand Intelligence 3.0: Geographic Catchment Model

## 1. Catchment Radii by Venue Type
Not all events exhibit identical catchment radii. Large sporting stadiums draw visitors from broader metropolitan corridors than intimate concert halls.

| Venue Type | Catchment Radius ($R$) | Transit Time Window | Example Facilities |
| :--- | :--- | :--- | :--- |
| **STADIUM** | 35 km | 60 - 90 minutes | Narendra Modi Stadium (Ahmedabad), Wankhede Stadium (Mumbai) |
| **CONVENTION_CENTER** | 28 km | 45 - 60 minutes | Mahatma Mandir (Gandhinagar / Ahmedabad), Jio World Convention Centre (Mumbai) |
| **EXHIBITION_GROUNDS** | 28 km | 45 - 60 minutes | Pragati Maidan (Delhi), Sabarmati Riverfront Grounds (Ahmedabad) |
| **ARENA** | 18 km | 30 - 45 minutes | EKA Arena TransStadia, Indoor Velodrome |
| **CONCERT_HALL** | 12 km | 20 - 30 minutes | NCPA (Mumbai), Tagore Memorial Hall |

## 2. Twin-City Corridor Dynamics
In regions like the Ahmedabad-Gandhinagar twin-city corridor (~21 km separation), events hosted at Mahatma Mandir in Gandhinagar exert strong hotel compression on business hotels in central Ahmedabad. Setting convention center catchments to 28 km accurately models inter-city guest spillover and highway transit corridors (SG Highway & Gandhinagar-Ahmedabad Metro).
