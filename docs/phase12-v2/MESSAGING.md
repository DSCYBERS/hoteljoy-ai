# Omnichannel Messaging & Notification Engine — Phase 12 V2

### 1. Delivery State Machine
Every guest message transitions through rigorous delivery states to guarantee accountability:
- `DRAFT`: Message composed in staff or system queue.
- `QUEUED`: Staged for transmission.
- `PROVIDER_SUBMITTING`: Handed off to carrier/channel API (Twilio SMS / Meta Cloud API).
- `PROVIDER_ACCEPTED`: Upstream carrier acknowledged dispatch.
- `SENT`: Transmitted over telecommunications network.
- `DELIVERED`: Delivered to guest device.
- `READ_WHERE_SUPPORTED`: Read receipt verified (WhatsApp / In-App).
- `FAILED`: Delivery failed (invalid number, carrier bounce, out of window).
- `CANCELLED`: Cancelled before transmission.

### 2. WhatsApp 24-Hour Customer Service Window Compliance
- **Session Messaging:** Within 24 hours of guest's last inbound message, hotel may send free-form conversational replies.
- **Out-of-Window Business Messaging:** Beyond 24 hours (e.g. 3 days before arrival or morning of checkout), outbound communication **must** use pre-approved WhatsApp Utility/Authentication templates.
- **Failover Routing:** If WhatsApp delivery fails or customer is unreachable, system automatically fails over to SMS or pushes an In-App Super App notification.

### 3. Staff Internal Notes Segregation
Staff notes, internal service dispatch comments, and maintenance logs are encrypted and strictly segregated with access controls; they are never exposed to guest APIs or mobile timelines.
