# AI Hotel OS — OTA Channel Manager Architecture & Integration Plan

## 1. Vision & Architectural Principles

The OTA Channel Manager in **AI Hotel OS** provides an extensible, contract-driven abstraction for two-way synchronization between our PMS inventory ledger and external Online Travel Agencies (OTAs) or channel aggregators.

### Core Policies:
1. **Honest Connection State**: Channels display their true operational status: `DISCONNECTED`, `SANDBOX`, or `LIVE`.
2. **No Fake Live Claims**: Under no circumstances will the system claim live connectivity to Booking.com, Expedia, Agoda, MakeMyTrip, or Airbnb without official API partner credentials, signed agreements, and verified certification.
3. **PMS Operational Independence**: The hotel PMS operates autonomously with 100% feature availability even when all OTA channels are disconnected.
4. **No Private Scraping**: Never scrape private OTA extranets or bypass partner API terms.

---

## 2. Channel Adapter Interface (`IChannelAdapter`)

Every external channel connector implements the standardized `IChannelAdapter` contract:

```typescript
export interface IChannelAdapter {
  readonly channelCode: string;
  readonly channelName: string;
  
  // Connection lifecycle
  connect(credentials: ChannelCredentials): Promise<ConnectionResult>;
  validateCredentials(credentials: ChannelCredentials): Promise<boolean>;
  disconnect(connectionId: string): Promise<void>;

  // Room & Rate Mapping
  mapRoomTypes(propertyId: string, mappings: RoomTypeMapping[]): Promise<MappingResult>;
  mapRatePlans(propertyId: string, mappings: RatePlanMapping[]): Promise<MappingResult>;

  // Outbound Sync (PMS -> Channel)
  pushAvailability(updates: AvailabilityUpdate[]): Promise<SyncResult>;
  pushRates(updates: RateUpdate[]): Promise<SyncResult>;
  pushRestrictions(restrictions: RestrictionUpdate[]): Promise<SyncResult>;

  // Inbound Sync (Channel -> PMS)
  pullReservations(since: Date): Promise<ExternalReservation[]>;
  processWebhook(payload: unknown, headers: Record<string, string>): Promise<WebhookResult>;
  
  // Reconciliation & Health
  reconcile(dateRange: { start: Date; end: Date }): Promise<ReconciliationReport>;
}
```

---

## 3. Two-Way Synchronization Flow

```mermaid
sequenceDiagram
    autonumber
    participant PMS as PMS Inventory Ledger
    participant Queue as Sync Job Queue (Worker)
    participant Adapter as Sandbox / Channel Adapter
    participant OTA as External OTA / Webhook

    rect rgb(240, 245, 255)
    Note over PMS,OTA: Outbound Flow: PMS Room Rate or Availability Change
    PMS->>Queue: Enqueue Availability / Rate Push Job
    Queue->>Adapter: pushAvailability() / pushRates()
    Adapter->>OTA: Send Payload with Authentication
    OTA-->>Adapter: Acknowledge (200 OK)
    Adapter-->>Queue: Mark Job SUCCESS
    end

    rect rgb(255, 245, 240)
    Note over PMS,OTA: Inbound Flow: Guest Books on External Channel
    OTA->>Adapter: Inbound Webhook POST /api/v1/public/ota/webhook/:channel
    Adapter->>Adapter: Validate Signature & Decode Payload
    Adapter->>PMS: Create Reservation (Source: OTA, Idempotency Key)
    PMS->>PMS: Lock Inventory & Create Folio
    PMS-->>Adapter: Booking Accepted (Confirmation Code)
    Adapter-->>OTA: 200 OK (Booking Stored)
    end
```

---

## 4. Local Sandbox Channel Adapter (`SandboxChannelAdapter`)

To verify the integration pipeline without incurring third-party API costs or risking real reservations, Phase 1 includes a fully functional **Sandbox Channel Adapter**:

- **Status**: Displayed clearly with a distinct `SANDBOX` badge.
- **Capabilities**:
  - Simulates 100% of the `IChannelAdapter` methods.
  - Generates realistic test booking payloads with mock guest details.
  - Stores push history in `sync_jobs` and `sync_events` for audit inspection.
  - Provides a "Trigger Test Reservation" button in the admin console for front desk testing.
  - Simulates network timeouts and error responses to verify retry and error-recovery logic.

---

## 5. Conflict Resolution & Overbooking Prevention

When an external booking arrives for a room type with 0 available units:
1. The incoming webhook is recorded in `ota_booking_conflicts`.
2. The system does not silently overwrite existing reservations.
3. An urgent alert is generated on the front-desk operational dashboard.
4. The general manager is notified to either allocate an upgraded room or initiate a partner relocation workflow.

---

## 6. Phase 2 Certification Roadmap

For official production OTA connectivity:
1. **Aggregator / Switch Certification**: Integrate with certified channel switches (e.g. Channex, SiteMinder, DerbySoft) or apply for direct partner status with Booking.com and Expedia.
2. **PCI-DSS Compliance**: Ensure tokenized card handling through certified payment gateways (never receive or store unmasked CVV or PAN).
3. **Rate Parity Monitor**: Automated comparison between direct booking engine rates and OTA rates to prevent parity violations.
