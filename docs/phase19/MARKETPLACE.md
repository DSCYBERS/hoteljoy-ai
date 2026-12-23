# Phase 19: AI Agent Marketplace & Developer Publishing
## Catalog Discovery, Scoped Consent & Lifecycle Integration with Phase 18

### 1. Extending the Phase 18 Marketplace

Phase 19 integrates seamlessly into the Phase 18 Marketplace architecture:
- **Unified Publisher Registry**: Developers register once via Phase 18 with verified identity, D-U-N-S, and mandatory MFA.
- **Agent Listings**: Applications can include or specialize as AI Agents, declaring their model dependencies, requested tools, risk tiers, and approval requirements.
- **Hotel Admin Installation Flow**:
  - Hotel managers browse approved agents by category (Housekeeping, Revenue, Maintenance, Guest Experience).
  - Inspect exact requested tools, readable data scopes, and approval gates.
  - Grant property-scoped consent (targeting single properties or multi-property groups).

---

### 2. Upgrades, Rollbacks & Deprecation

1. **Versioned Upgrades**:
   - Upgrading an agent version (e.g. from v1.0.0 to v1.1.0) checks for permission expansions.
   - If new tools or broader scopes are requested, the upgrade requires renewed administrator consent.
2. **Instant Rollback**:
   - If an upgraded version exhibits unexpected behavior, hotel administrators can rollback to the prior approved version with a single click.
3. **Emergency Developer Suspension**:
   - If a third-party developer's publisher account is suspended, all published agents are immediately disabled across all hotels.
