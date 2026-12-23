# AI Hotel OS — Demand Intelligence 3.0: Data Rights & Legal Compliance

## 1. Compliance Principles
To safeguard commercial operations, AI Hotel OS enforces five data compliance invariants:
1. **No Unauthorized Scraping**: We never bypass CAPTCHA, Cloudflare Turnstile, anti-bot defenses, or terms-of-service gates.
2. **Proper Attribution**: Any external data surfaced explicitly carries attribution (e.g., *"Event data corroborated via Ticketmaster and Incredible India"*).
3. **Cache Duration & TTL**: Source cache TTL is observed (6 hours to 30 days) to prevent upstream rate exhaustion.
4. **No Direct PII Aggregation**: Event feeds capture aggregate expected attendance, visitor segment splits, and ticket tiers. No private attendee PII is scraped, stored, or processed.
5. **Strict Commercial Isolation**: Open-data feeds (e.g. OGDL) are isolated from proprietary pricing models, ensuring licensing integrity across enterprise hotel deployments.
