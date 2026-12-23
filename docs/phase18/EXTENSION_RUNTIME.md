# Phase 18: Extension UI Runtime & Embedded App Security
## Host/App Isolation, Sandboxed Iframes & postMessage Contracts

### 1. Zero Direct JavaScript Execution
Third-party application code is never injected or evaluated directly in the primary AI Hotel OS DOM.
All third-party frontend extensions run inside isolated, sandboxed iframes hosted on segregated origins (e.g. `https://ext.hoteljoy.ai` or the publisher's verified domain):

```html
<iframe
  src="https://publisher.com/embedded/dashboard"
  sandbox="allow-scripts allow-forms allow-same-origin"
  csp="default-src 'self'; frame-ancestors https://app.hoteljoy.ai;"
  credentialless
/>
```

### 2. Typed postMessage Host Bridge
Communication between the host AI Hotel OS page and the sandboxed iframe occurs exclusively via structured, origin-verified postMessage envelopes:

```typescript
interface ExtensionBridgeMessage {
  protocolVersion: '1.0';
  appId: string;
  installationId: string;
  messageType: 'GET_CONTEXT_SUMMARY' | 'REQUEST_NAVIGATION' | 'REQUEST_MODAL' | 'REPORT_HEALTH';
  payload: Record<string, unknown>;
  nonce: string;
}
```

### 3. Absolute Security Invariants for Host Bridge
- **Origin Validation:** Messages arriving from unexpected or unregistered origins are dropped immediately.
- **Zero Token Leakage:** The host never passes OAuth access tokens, master session cookies, or raw database keys across the postMessage bridge.
- **Zero Parent Navigation:** Embedded apps cannot trigger full-page redirects of the host AI Hotel OS window to untrusted destinations.
- **Immediate Suspension Cutoff:** If an application version is suspended, the host runtime immediately unmounts and isolates the iframe.
