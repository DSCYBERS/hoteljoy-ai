# AI HOTEL OS — PHASE 7: OTA PARTNER APPLICATION & CERTIFICATION LAB

**Document Version**: 1.0.0  
**Authors**: OTA Connectivity Engineer, Application Security Engineer  

---

## 1. Real OTA Integration Landscape

While AI Hotel OS owns its proprietary Channel Manager adapter engine (built in Phase 2 and extended in Phase 6), live distribution to external OTAs requires official authorization and provider-specific certification.

| OTA Partner | Current Onboarding Status | Certification Path | Phase 7 Operational Rule |
|---|---|---|---|
| **Booking.com** | New connectivity-provider onboarding is currently paused on `connect.booking.com` | Requires existing partner credentials or dedicated enterprise agreement. | Maintain adapter ready in `PAUSED`/`SANDBOX_ONLY`. Support manual reservation reconciliation. |
| **Expedia Group** | Lodging Connectivity Hub open for registered connectivity providers. | Comprehensive API contract testing, rate parity certification, and supervised pilot property. | Execute automated certification test suite in sandbox; activate pilot property upon authorization. |
| **Agoda** | YCS Connectivity API certification active. | End-to-end sandbox certification followed by single-hotel live pilot validation. | Run certification suite in sandbox; attach test logs to application dossier. |
| **Airbnb** | Authorized connectivity partner API or standard iCal 2-way sync. | API agreement or direct OAuth property integration. | Support full API where authorized; fallback to iCal 2-way sync with conflict detection. |
| **MakeMyTrip / Goibibo** | Ingestion via Go-MMT connectivity APIs. | Direct contract with MakeMyTrip Lodging Connectivity team. | Register partner application; test rates & inventory in sandbox environment. |
| **Trip.com** | Trip.com Connectivity Partner Program. | XML/JSON API certification and room mapping validation. | Implement mapping checks; maintain in sandbox until contract sign-off. |
| **Google Hotel Center** | Open hotel price feed and landing page accuracy program. | Feed validation, ARI delivery, and landing page price parity audit. | Direct XML/JSON feed distribution with verified 100% price accuracy. |

---

## 2. Certification Lab Test Categories

Each OTA adapter must pass the following standardized certification test suite before live activation:
1. **Authentication & Session Renewal**: OAuth token refresh, mutual TLS handshake, and secret rotation.
2. **ARI Push & Error Handling**: Rate updates, minimum stay restrictions, stop-sells, and handling of 400/401/429/503 responses.
3. **Reservation Ingest & Ack**: Webhook / polling retrieval, acknowledgement token return, and duplicate booking prevention.
4. **Modification & Cancellation**: Date changes, guest count changes, cancellations, and no-shows.
5. **Rate Parity & Disparity Resolution**: Cross-referencing published OTA rates against canonical PMS rates.
6. **Circuit Breaker Verification**: Tripping after 3 consecutive errors and safe recovery.
