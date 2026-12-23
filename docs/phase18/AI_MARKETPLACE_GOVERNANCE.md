# Phase 18: Marketplace AI Agent Network & Governance
## Bounded Assistant Roles, Tool Gateways & Safety Controls

### 1. Bounded Marketplace AI Agents
Phase 18 defines bounded AI roles:
1. `MarketplaceDiscoveryAssistant`: Helps hotel staff find apps based on operational pain points.
2. `AppCompatibilityAdvisor`: Evaluates compatibility requirements against hotel configuration.
3. `DeveloperDocumentationAssistant`: Answers developer API and SDK integration questions.
4. `AppManifestReviewAssistant`: Performs automated structural scans on submitted manifests.
5. `SecurityReviewAssistant`: Scans manifests and endpoints for high-risk permissions and misconfigurations.
6. `IntegrationTroubleshootingAssistant`: Diagnoses webhook delivery errors and token expiration codes.
7. `PublisherSupportAssistant`: Answers publisher submission and approval inquiries.
8. `MarketplaceRevenueAnalyst`: Models publisher revenue splits and category adoption trends.
9. `AppUpgradeImpactAdvisor`: Analyzes permission diffs between installed and new app versions.

### 2. Prohibited AI Agent Actions
AI agents operating within the marketplace cannot:
- Approve an application submission or publish an app to the public catalog.
- Grant OAuth tokens or override least-privilege permission policies.
- Execute payouts or modify revenue-share settlement ledgers.
- Install high-risk applications on behalf of hotels without verified human administrator consent.
- Access production hotel customer data or cross-tenant records.
