# Booking Claim Security & Anti-Enumeration — Phase 12 V2

### 1. Risk-Based Claiming Architecture
To prevent reservation hijacking, automated scraping, or data leakage, claiming a booking requires satisfying a multi-tier challenge matrix:

```
[Claim Request]
       |
       v
+-------------------------------+
| Rate Limiter & IP Reputation  | ---> Blocked if >5 failed attempts / 15m
+-------------------------------+
       |
       v
+-----------------------------------------------------------+
| Matching Engine:                                          |
| - Confirmation Code                                       |
| - Last Name (exact case-insensitive match)                |
| - Optional: Arrival Date, Phone digits, or Email fragment |
+-----------------------------------------------------------+
       |
       v
+-----------------------------------------------------------+
| Risk Scoring:                                             |
| - Matching Email/Phone with reservation? (Low risk -> OTP)|
| - Brand new device / untrusted IP? (Med risk -> MagicLink)|
| - Mismatched details / high velocity? (High risk -> Block)|
+-----------------------------------------------------------+
```

### 2. Cryptographic One-Time Invitation Links
For corporate or pre-arrival flows, the PMS or primary booker can issue a cryptographically signed HMAC-SHA256 one-time token:
- Token format: `inv_<base64Url(reservationId:tenantId:expiresAt:nonce)>.<signature>`
- Valid for single use or 72-hour window.
- Eliminates confirmation code entry for verified guests.

### 3. Anti-Enumeration Protection
- Constant-time response latency on invalid attempts.
- Generic failure messages ("Unable to locate booking with provided credentials. Please contact the front desk.") preventing confirmation number discovery.
- Automated account locking after 5 sequential failures within a sliding 15-minute window.
