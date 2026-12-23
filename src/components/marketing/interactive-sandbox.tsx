import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  Bot,
  Check,
  CheckCircle2,
  ChefHat,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";

type GuestTab = "home" | "dining" | "wifi" | "requests" | "chat" | "explore" | "folio";
type AdminTab = "kitchen" | "requests" | "inbox" | "controls";
type OrderStatus = "Placed" | "Preparing" | "Ready" | "Delivered";
type RequestStatus = "Open" | "In Progress" | "Resolved";

interface SandboxMenuItem {
  id: string;
  category: string;
  name: string;
  price: number;
  prepMins: number;
  dietary: string;
  available: boolean;
  addons: string[];
}

interface SandboxOrder {
  id: string;
  itemsSummary: string;
  total: number;
  notes: string;
  status: OrderStatus;
  createdAt: string;
}

interface SandboxRequest {
  id: string;
  title: string;
  department: "HOUSEKEEPING" | "MAINTENANCE" | "IT_WIFI" | "CONCIERGE" | "FRONT_DESK";
  priority: "Normal" | "High";
  status: RequestStatus;
  createdAt: string;
}

interface SandboxChatMessage {
  id: string;
  sender: "GUEST" | "AI" | "STAFF" | "INTERNAL";
  text: string;
  timestamp: string;
}

interface SandboxAttraction {
  id: string;
  name: string;
  category: "Beach & Nature" | "Dining" | "Healthcare" | "Transit";
  distanceKm: number;
  walkMins: number;
  driveMins: number;
  tip: string;
  enabled: boolean;
}

interface SandboxState {
  qrVerified: boolean;
  pinInput: string;
  pinError: string;
  wifiSsid: string;
  wifiPassword: string;
  aiAutoReply: boolean;
  checkoutRequested: boolean;
  checkoutCompleted: boolean;
  menu: SandboxMenuItem[];
  orders: SandboxOrder[];
  requests: SandboxRequest[];
  messages: SandboxChatMessage[];
  attractions: SandboxAttraction[];
}

function createInitialSandboxState(): SandboxState {
  return {
    qrVerified: false,
    pinInput: "3048",
    pinError: "",
    wifiSsid: "CoveHouse_Suite_5G",
    wifiPassword: "CoveStay#2026",
    aiAutoReply: true,
    checkoutRequested: false,
    checkoutCompleted: false,
    menu: [
      {
        id: "m1",
        category: "Coastal Mains",
        name: "Malabar Prawn Curry & Steamed Rice",
        price: 780,
        prepMins: 18,
        dietary: "Seafood · Gluten Free",
        available: true,
        addons: ["Extra Appam (+₹120)", "Mild Spice", "Roasted Garlic"],
      },
      {
        id: "m2",
        category: "All-Day Breakfast",
        name: "Masala Omelette & Sourdough Toast",
        price: 420,
        prepMins: 12,
        dietary: "High Protein · Contains Eggs",
        available: true,
        addons: ["Avocado Mash (+₹160)", "No Onion", "Fresh Orange Juice"],
      },
      {
        id: "m3",
        category: "Beverages",
        name: "Kokum Botanical Cooler",
        price: 260,
        prepMins: 6,
        dietary: "Vegan · Zero Alcohol",
        available: true,
        addons: ["Zero Sugar", "No Ice"],
      },
      {
        id: "m4",
        category: "Late Night",
        name: "Truffle Mushroom Risotto",
        price: 690,
        prepMins: 20,
        dietary: "Vegetarian",
        available: true,
        addons: ["Extra Parmesan", "Gluten Free Prep"],
      },
    ],
    orders: [
      {
        id: "KOT-301",
        itemsSummary: "1x Artisanal Filter Coffee (Warm Milk)",
        total: 252,
        notes: "Leave outside suite door please",
        status: "Delivered",
        createdAt: "08:15",
      },
    ],
    requests: [
      {
        id: "REQ-204",
        title: "Fresh Pool Towels (x2)",
        department: "HOUSEKEEPING",
        priority: "Normal",
        status: "In Progress",
        createdAt: "10:05",
      },
    ],
    messages: [
      {
        id: "msg-1",
        sender: "AI",
        text: "Welcome to Suite 304, Aarav. I am the Cove House AI Concierge—ask about breakfast hours, spa slots, or nearby beaches anytime.",
        timestamp: "10:00",
      },
    ],
    attractions: [
      {
        id: "a1",
        name: "Miramar Coastal Promenade",
        category: "Beach & Nature",
        distanceKm: 0.9,
        walkMins: 11,
        driveMins: 3,
        tip: "Best visited at 17:45 for sunset; buggy drop available from Gate 2.",
        enabled: true,
      },
      {
        id: "a2",
        name: "Dona Paula Artisanal Café",
        category: "Dining",
        distanceKm: 2.1,
        walkMins: 26,
        driveMins: 6,
        tip: "Outdoor veranda overlooking Zuari bay; open 08:00–22:30.",
        enabled: true,
      },
      {
        id: "a3",
        name: "Panaji 24h Pharmacy & Clinic",
        category: "Healthcare",
        distanceKm: 2.8,
        walkMins: 35,
        driveMins: 8,
        tip: "24/7 duty doctor & emergency prescriptions.",
        enabled: true,
      },
    ],
  };
}

function classifyDepartment(text: string): SandboxRequest["department"] {
  const lower = text.toLowerCase();
  if (/wifi|internet|network|password|signal/.test(lower)) return "IT_WIFI";
  if (/ac|air|leak|light|tv|plumber|broken|repair|heating/.test(lower)) return "MAINTENANCE";
  if (/towel|clean|linen|pillow|housekeep|water|amenity|laundry/.test(lower)) return "HOUSEKEEPING";
  if (/taxi|airport|tour|spa|cab|umbrella|booking/.test(lower)) return "CONCIERGE";
  return "FRONT_DESK";
}

export function InteractiveSandbox({ initialGuestTab = "qr" }: { initialGuestTab?: "qr" | GuestTab }) {
  const [state, setState] = useState<SandboxState>(createInitialSandboxState);
  const [guestTab, setGuestTab] = useState<GuestTab>(initialGuestTab === "qr" ? "home" : initialGuestTab);
  const [adminTab, setAdminTab] = useState<AdminTab>("kitchen");
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  const [copiedWifi, setCopiedWifi] = useState(false);

  // Dining Cart
  const [cart, setCart] = useState<Array<{ itemId: string; qty: number; addon: string }>>([]);
  const [orderNote, setOrderNote] = useState("");

  // Custom Request
  const [customReqText, setCustomReqText] = useState("");

  // Messages
  const [guestMsgInput, setGuestMsgInput] = useState("");
  const [staffReplyInput, setStaffReplyInput] = useState("");
  const [internalNoteInput, setInternalNoteInput] = useState("");

  const roomBaseTariff = 12500;
  const diningTotal = useMemo(
    () => state.orders.reduce((sum, o) => sum + o.total, 0),
    [state.orders],
  );
  const totalFolio = roomBaseTariff + diningTotal;

  const cartItemsResolved = useMemo(() => {
    return cart
      .map((c) => {
        const item = state.menu.find((m) => m.id === c.itemId);
        return item && item.available ? { ...c, item } : null;
      })
      .filter(Boolean) as Array<{ itemId: string; qty: number; addon: string; item: SandboxMenuItem }>;
  }, [cart, state.menu]);

  const cartSubtotal = cartItemsResolved.reduce((acc, c) => acc + c.item.price * c.qty, 0);
  const cartTax = Math.round(cartSubtotal * 0.05);
  const cartTotal = cartSubtotal + cartTax;

  function resetSandbox() {
    setState(createInitialSandboxState());
    setGuestTab("home");
    setAdminTab("kitchen");
    setCart([]);
    setOrderNote("");
    setCustomReqText("");
    setGuestMsgInput("");
    setStaffReplyInput("");
    setInternalNoteInput("");
    setShowWifiPassword(false);
    setCopiedWifi(false);
  }

  function handleUnlockQr(e: React.FormEvent) {
    e.preventDefault();
    if (state.checkoutCompleted) {
      setState((prev) => ({
        ...prev,
        pinError: "Session revoked after checkout. Click 'Reset Demonstration' to simulate a fresh stay.",
      }));
      return;
    }
    if (state.pinInput.trim() === "3048") {
      setState((prev) => ({ ...prev, qrVerified: true, pinError: "" }));
    } else {
      setState((prev) => ({
        ...prev,
        pinError: "Demo PIN mismatch. Use sample PIN 3048 to verify Room 304.",
      }));
    }
  }

  function adjustCart(item: SandboxMenuItem, delta: number, addon = "") {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.itemId === item.id);
      if (idx === -1 && delta > 0) {
        return [...prev, { itemId: item.id, qty: 1, addon: addon || item.addons[0] || "Standard" }];
      }
      if (idx === -1) return prev;
      const nextQty = prev[idx].qty + delta;
      if (nextQty <= 0) return prev.filter((x) => x.itemId !== item.id);
      return prev.map((x, i) =>
        i === idx ? { ...x, qty: nextQty, addon: addon || x.addon } : x,
      );
    });
  }

  function placeSimulatedOrder() {
    if (!cartItemsResolved.length) return;
    const summary = cartItemsResolved
      .map((c) => `${c.qty}x ${c.item.name} (${c.addon})`)
      .join(", ");
    const nextOrder: SandboxOrder = {
      id: `KOT-${302 + state.orders.length}`,
      itemsSummary: summary,
      total: cartTotal,
      notes: orderNote.trim() || "Standard room delivery",
      status: "Placed",
      createdAt: new Date().toTimeString().slice(0, 5),
    };
    setState((prev) => ({
      ...prev,
      orders: [nextOrder, ...prev.orders],
    }));
    setCart([]);
    setOrderNote("");
    setAdminTab("kitchen");
    setGuestTab("folio");
  }

  function submitSimulatedRequest(title: string) {
    const clean = title.trim();
    if (!clean) return;
    const department = classifyDepartment(clean);
    const req: SandboxRequest = {
      id: `REQ-${205 + state.requests.length}`,
      title: clean,
      department,
      priority: /ac|urgent|leak|broken|wifi/i.test(clean) ? "High" : "Normal",
      status: "Open",
      createdAt: new Date().toTimeString().slice(0, 5),
    };
    setState((prev) => ({
      ...prev,
      requests: [req, ...prev.requests],
    }));
    setCustomReqText("");
    setAdminTab("requests");
  }

  function sendGuestMessage(e: React.FormEvent) {
    e.preventDefault();
    const clean = guestMsgInput.trim();
    if (!clean) return;
    const now = new Date().toTimeString().slice(0, 5);
    const userMsg: SandboxChatMessage = {
      id: `g-${Date.now()}`,
      sender: "GUEST",
      text: clean,
      timestamp: now,
    };

    const nextMessages: SandboxChatMessage[] = [userMsg];
    let shouldPauseAi = false;

    if (/refund|discount|free|waive|charge/i.test(clean)) {
      shouldPauseAi = true;
      nextMessages.push({
        id: `ai-${Date.now() + 1}`,
        sender: "AI",
        text: "Billing adjustments and refunds require human authorization. I have escalated your message directly to Reception.",
        timestamp: now,
      });
    } else if (state.aiAutoReply) {
      let reply =
        "Got it! Breakfast is served 07:30–10:30, and Reception is on standby if you want to schedule a direct service.";
      if (/pool|spa|gym/i.test(clean)) {
        reply =
          "The Rooftop Infinity Pool is open until 22:00 and Aura Spa accepts bookings until 21:00. Shall I route a slot request to Concierge?";
      } else if (/wifi|internet/i.test(clean)) {
        reply =
          "Your Wi-Fi QR and copyable credentials are live in the Wi-Fi tab of your portal (passwords are masked from AI context for security).";
      } else if (/towel|clean|ac|pillow/i.test(clean)) {
        reply =
          "You can tap any request under Services to create a tracked ticket routed automatically to Housekeeping or Engineering.";
      }
      nextMessages.push({
        id: `ai-${Date.now() + 1}`,
        sender: "AI",
        text: reply,
        timestamp: now,
      });
    }

    setState((prev) => ({
      ...prev,
      aiAutoReply: shouldPauseAi ? false : prev.aiAutoReply,
      messages: [...prev.messages, ...nextMessages],
    }));
    setGuestMsgInput("");
    setAdminTab("inbox");
  }

  function sendStaffReply(e: React.FormEvent, isInternal = false) {
    e.preventDefault();
    const text = (isInternal ? internalNoteInput : staffReplyInput).trim();
    if (!text) return;
    const now = new Date().toTimeString().slice(0, 5);
    setState((prev) => ({
      ...prev,
      aiAutoReply: isInternal ? prev.aiAutoReply : false,
      messages: [
        ...prev.messages,
        {
          id: `st-${Date.now()}`,
          sender: isInternal ? "INTERNAL" : "STAFF",
          text,
          timestamp: now,
        },
      ],
    }));
    if (isInternal) setInternalNoteInput("");
    else setStaffReplyInput("");
  }

  function advanceOrder(orderId: string) {
    const flow: OrderStatus[] = ["Placed", "Preparing", "Ready", "Delivered"];
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextIdx = Math.min(flow.length - 1, flow.indexOf(o.status) + 1);
        return { ...o, status: flow[nextIdx] };
      }),
    }));
  }

  function advanceRequest(reqId: string) {
    const flow: RequestStatus[] = ["Open", "In Progress", "Resolved"];
    setState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) => {
        if (r.id !== reqId) return r;
        const nextIdx = Math.min(flow.length - 1, flow.indexOf(r.status) + 1);
        return { ...r, status: flow[nextIdx] };
      }),
    }));
  }

  function completeDemoCheckout() {
    setState((prev) => ({
      ...prev,
      checkoutCompleted: true,
      qrVerified: false,
      pinError: "Checkout completed by Front Desk: Guest QR session revoked.",
    }));
  }

  return (
    <section
      id="sandbox"
      className="sandbox-showcase"
      aria-labelledby="sandbox-title"
    >
      <div className="sandbox-container">
        <header className="sandbox-header">
          <div className="sandbox-header-copy">
            <p className="experience-kicker">
              <span /> Isolated Product Sandbox · Zero Production Writes
            </p>
            <h2 id="sandbox-title">
              Test the guest phone &amp; admin desk
              <br />
              <em>side by side, live.</em>
            </h2>
            <p className="sandbox-subtitle">
              Every action inside this fictional <strong>Cove House Resort &amp; Spa (Suite 304)</strong> sandbox syncs immediately between the guest’s smartphone portal and hotel administration—without touching real bookings, live kitchens, or production folios.
            </p>
          </div>

          <div className="sandbox-banner-controls">
            <span className="sandbox-isolation-badge">
              <ShieldCheck size={14} /> Fictional Sandbox Data · Isolated Session
            </span>
            <button
              type="button"
              onClick={resetSandbox}
              className="sandbox-reset-btn"
            >
              <RotateCcw size={14} /> Reset Demonstration
            </button>
          </div>
        </header>

        <div className="sandbox-split-grid">
          {/* LEFT: SYNCHRONIZED GUEST MOBILE INTERFACE */}
          <div className="sandbox-phone-shell" aria-label="Simulated Guest Smartphone Portal">
            <div className="sandbox-phone-top">
              <div>
                <small>Guest Phone View · Room 304</small>
                <strong>Cove House Resort · Ocean Pool Suite</strong>
              </div>
              <span className={`sandbox-lock-pill ${state.qrVerified ? "sandbox-lock-pill--live" : ""}`}>
                {state.qrVerified ? (
                  <>
                    <CheckCircle2 size={12} /> Stay Verified
                  </>
                ) : (
                  <>
                    <Lock size={12} /> Locked Preview
                  </>
                )}
              </span>
            </div>

            {!state.qrVerified ? (
              <div className="sandbox-qr-gate">
                <div className="sandbox-qr-scan-card">
                  <div className="sandbox-qr-badge">
                    <QrCode size={42} strokeWidth={1.5} />
                  </div>
                  <h3>Scan Simulated Room 304 QR</h3>
                  <p>
                    Physical QR opens public hotel welcome info. Sensitive Wi-Fi, room service, and billing require active check-in PIN <code>3048</code>.
                  </p>
                  <form onSubmit={handleUnlockQr} className="sandbox-pin-form">
                    <label htmlFor="sandbox-pin">Demo Stay PIN (prefilled: 3048)</label>
                    <div className="sandbox-pin-row">
                      <input
                        id="sandbox-pin"
                        type="text"
                        value={state.pinInput}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, pinInput: e.target.value, pinError: "" }))
                        }
                      />
                      <button type="submit" disabled={state.checkoutCompleted}>
                        {state.checkoutCompleted ? "Revoked" : "Scan & Unlock"}
                      </button>
                    </div>
                    {state.pinError && <p className="sandbox-pin-error">{state.pinError}</p>}
                  </form>
                </div>
                <div className="sandbox-public-facilities">
                  <small>Public Pre-Verification Preview</small>
                  <div>Aura Spa (09:00–21:00) · Rooftop Pool (07:00–22:00) · Private Dining</div>
                </div>
              </div>
            ) : (
              <div className="sandbox-phone-body">
                <div className="sandbox-guest-greeting">
                  <div>
                    <small>Checked-In Guest · Aarav Mehta</small>
                    <strong>Suite 304 · Ocean Pool Wing</strong>
                  </div>
                  <span className="sandbox-folio-chip" onClick={() => setGuestTab("folio")}>
                    Folio ₹{totalFolio.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Guest Nav Tabs */}
                <div className="sandbox-phone-tabs" role="tablist">
                  {[
                    { id: "home", label: "Home" },
                    { id: "dining", label: "Dining" },
                    { id: "wifi", label: "Wi-Fi" },
                    { id: "requests", label: "Requests" },
                    { id: "chat", label: "Messages" },
                    { id: "explore", label: "Nearby" },
                    { id: "folio", label: "Folio" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={guestTab === tab.id}
                      onClick={() => setGuestTab(tab.id as GuestTab)}
                      className={guestTab === tab.id ? "sandbox-ptab sandbox-ptab--active" : "sandbox-ptab"}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="sandbox-phone-content">
                  {guestTab === "home" && (
                    <div className="sandbox-stack">
                      <div className="sandbox-quick-grid">
                        <button type="button" onClick={() => setGuestTab("dining")}>
                          <UtensilsCrossed size={16} /> Order In-Room Dining
                        </button>
                        <button type="button" onClick={() => setGuestTab("wifi")}>
                          <Wifi size={16} /> Connect Wi-Fi ({state.wifiSsid})
                        </button>
                        <button type="button" onClick={() => setGuestTab("requests")}>
                          <BellRing size={16} /> Housekeeping &amp; AC Help
                        </button>
                        <button type="button" onClick={() => setGuestTab("explore")}>
                          <Compass size={16} /> Explore Goa Nearby
                        </button>
                      </div>
                      <div className="sandbox-status-strip">
                        <small>Active Stay Sync</small>
                        <p>
                          {state.orders.length} dining order(s) · {state.requests.length} service ticket(s) ·{" "}
                          {state.aiAutoReply ? "AI Concierge On" : "Reception Takeover Active"}
                        </p>
                      </div>
                    </div>
                  )}

                  {guestTab === "dining" && (
                    <div className="sandbox-stack">
                      {state.menu.map((item) => {
                        const inCart = cart.find((c) => c.itemId === item.id);
                        return (
                          <div key={item.id} className={`sandbox-menu-row ${!item.available ? "sandbox-menu-row--off" : ""}`}>
                            <div className="sandbox-menu-meta">
                              <small>{item.category} · {item.dietary}</small>
                              <strong>{item.name}</strong>
                              <span>₹{item.price} · {item.prepMins} min</span>
                              {item.available && (
                                <select
                                  aria-label={`Customize ${item.name}`}
                                  value={inCart?.addon || item.addons[0]}
                                  onChange={(e) => {
                                    const chosen = e.target.value;
                                    setCart((prev) =>
                                      prev.some((c) => c.itemId === item.id)
                                        ? prev.map((c) => (c.itemId === item.id ? { ...c, addon: chosen } : c))
                                        : [...prev, { itemId: item.id, qty: 1, addon: chosen }],
                                    );
                                  }}
                                  className="sandbox-addon-select"
                                >
                                  {item.addons.map((a) => (
                                    <option key={a} value={a}>{a}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                            <div className="sandbox-menu-actions">
                              {!item.available ? (
                                <span className="sandbox-sold-out">Unavailable (Admin 86)</span>
                              ) : inCart ? (
                                <div className="sandbox-qty-box">
                                  <button type="button" onClick={() => adjustCart(item, -1)} aria-label="Decrease">
                                    <Minus size={12} />
                                  </button>
                                  <span>{inCart.qty}</span>
                                  <button type="button" onClick={() => adjustCart(item, 1)} aria-label="Increase">
                                    <Plus size={12} />
                                  </button>
                                </div>
                              ) : (
                                <button type="button" className="sandbox-add-btn" onClick={() => adjustCart(item, 1)}>
                                  + Add
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {cartItemsResolved.length > 0 && (
                        <div className="sandbox-cart-bar">
                          <input
                            type="text"
                            placeholder="Allergy or delivery note..."
                            value={orderNote}
                            onChange={(e) => setOrderNote(e.target.value)}
                          />
                          <button type="button" onClick={placeSimulatedOrder}>
                            Charge Room 304 · ₹{cartTotal} (incl. ₹{cartTax} GST)
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {guestTab === "wifi" && (
                    <div className="sandbox-wifi-card">
                      <div className="sandbox-wifi-head">
                        <Wifi size={18} />
                        <div>
                          <small>Floor-Scoped Verified Network</small>
                          <strong>{state.wifiSsid}</strong>
                        </div>
                      </div>
                      <div className="sandbox-wifi-pass-row">
                        <code>{showWifiPassword ? state.wifiPassword : "••••••••••••"}</code>
                        <button
                          type="button"
                          onClick={() => setShowWifiPassword((s) => !s)}
                          aria-label="Toggle password"
                        >
                          {showWifiPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(state.wifiPassword).catch(() => {});
                            setCopiedWifi(true);
                            setTimeout(() => setCopiedWifi(false), 1800);
                          }}
                        >
                          <Copy size={14} /> {copiedWifi ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <p className="sandbox-wifi-qr-note">
                        Standard Join Payload: <code>WIFI:T:WPA;S:{state.wifiSsid};P:••••;;</code>
                      </p>
                      <button
                        type="button"
                        className="sandbox-mini-link"
                        onClick={() => submitSimulatedRequest("Weak Wi-Fi signal in bedroom corner")}
                      >
                        Report Wi-Fi Connectivity Issue → Auto-Route IT
                      </button>
                    </div>
                  )}

                  {guestTab === "requests" && (
                    <div className="sandbox-stack">
                      <div className="sandbox-preset-chips">
                        {[
                          "Extra Pool Towels & Water",
                          "AC Cooling Not Working",
                          "Laundry Pickup",
                          "Turn-down Service",
                        ].map((preset) => (
                          <button key={preset} type="button" onClick={() => submitSimulatedRequest(preset)}>
                            + {preset}
                          </button>
                        ))}
                      </div>
                      <div className="sandbox-custom-req-row">
                        <input
                          type="text"
                          value={customReqText}
                          onChange={(e) => setCustomReqText(e.target.value)}
                          placeholder="Custom request (e.g. Baby crib / Wi-Fi help)..."
                        />
                        <button type="button" onClick={() => submitSimulatedRequest(customReqText)}>
                          Send
                        </button>
                      </div>
                      <div className="sandbox-ticket-list">
                        {state.requests.map((r) => (
                          <div key={r.id} className="sandbox-ticket-item">
                            <div>
                              <strong>{r.title}</strong>
                              <small>{r.department} · {r.createdAt}</small>
                            </div>
                            <span className="sandbox-status-pill">{r.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {guestTab === "chat" && (
                    <div className="sandbox-stack">
                      <div className="sandbox-chat-list">
                        {state.messages
                          .filter((m) => m.sender !== "INTERNAL")
                          .map((m) => (
                            <div
                              key={m.id}
                              className={`sandbox-msg sandbox-msg--${m.sender.toLowerCase()}`}
                            >
                              <small>
                                {m.sender === "AI"
                                  ? "AI Concierge (Assistant)"
                                  : m.sender === "STAFF"
                                    ? "Reception Staff"
                                    : "You (Room 304)"}{" "}
                                · {m.timestamp}
                              </small>
                              <p>{m.text}</p>
                            </div>
                          ))}
                      </div>
                      <form onSubmit={sendGuestMessage} className="sandbox-chat-input">
                        <input
                          type="text"
                          value={guestMsgInput}
                          onChange={(e) => setGuestMsgInput(e.target.value)}
                          placeholder="Ask concierge or test refund guardrails..."
                        />
                        <button type="submit" aria-label="Send message">
                          <Send size={14} />
                        </button>
                      </form>
                    </div>
                  )}

                  {guestTab === "explore" && (
                    <div className="sandbox-stack">
                      {state.attractions
                        .filter((a) => a.enabled)
                        .map((place) => (
                          <div key={place.id} className="sandbox-place-card">
                            <div className="sandbox-place-top">
                              <strong>{place.name}</strong>
                              <span>{place.distanceKm} km</span>
                            </div>
                            <small>
                              {place.category} · Walk {place.walkMins}m · Drive {place.driveMins}m
                            </small>
                            <p>{place.tip}</p>
                          </div>
                        ))}
                      {state.attractions.every((a) => !a.enabled) && (
                        <p className="sandbox-empty-msg">All nearby destinations disabled in Admin Portal Controls.</p>
                      )}
                    </div>
                  )}

                  {guestTab === "folio" && (
                    <div className="sandbox-stack">
                      <div className="sandbox-folio-box">
                        <div className="sandbox-folio-line">
                          <span>Suite 304 Accommodation (2 Nights)</span>
                          <strong>₹{roomBaseTariff.toLocaleString("en-IN")}</strong>
                        </div>
                        {state.orders.map((o) => (
                          <div key={o.id} className="sandbox-folio-line">
                            <span>
                              {o.id}: {o.itemsSummary} <em>({o.status})</em>
                            </span>
                            <strong>₹{o.total.toLocaleString("en-IN")}</strong>
                          </div>
                        ))}
                        <div className="sandbox-folio-total">
                          <span>Live Stay Balance</span>
                          <strong>₹{totalFolio.toLocaleString("en-IN")}</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={state.checkoutRequested}
                        onClick={() => {
                          setState((prev) => ({ ...prev, checkoutRequested: true }));
                          setAdminTab("controls");
                        }}
                        className="sandbox-checkout-btn"
                      >
                        <LogOut size={14} />{" "}
                        {state.checkoutRequested
                          ? "Checkout Requested — Waiting for Reception Approval"
                          : "Request Express Digital Checkout"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: SYNCHRONIZED HOTEL ADMIN COMMAND CENTRE */}
          <div className="sandbox-admin-shell" aria-label="Simulated Hotel Admin Command Centre">
            <div className="sandbox-admin-top">
              <div>
                <small>Hotel Command Centre · Admin Sync</small>
                <strong>Live Operational State (Fictional Property)</strong>
              </div>
              <div className="sandbox-admin-tabs" role="tablist">
                {[
                  { id: "kitchen", label: `Kitchen (${state.orders.length})` },
                  { id: "requests", label: `Dispatch (${state.requests.length})` },
                  { id: "inbox", label: "Inbox" },
                  { id: "controls", label: "Controls" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={adminTab === tab.id}
                    onClick={() => setAdminTab(tab.id as AdminTab)}
                    className={adminTab === tab.id ? "sandbox-atab sandbox-atab--active" : "sandbox-atab"}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sandbox-admin-body">
              {adminTab === "kitchen" && (
                <div className="sandbox-admin-panel">
                  <div className="sandbox-panel-section">
                    <h4>Live Kitchen Display Queue (KDS)</h4>
                    <div className="sandbox-kds-list">
                      {state.orders.map((order) => (
                        <div key={order.id} className="sandbox-kds-card">
                          <div>
                            <div className="sandbox-kds-title">
                              <strong>{order.id} · Room 304</strong>
                              <span className={`sandbox-order-badge sandbox-order-badge--${order.status.toLowerCase()}`}>
                                {order.status}
                              </span>
                            </div>
                            <p>{order.itemsSummary}</p>
                            <small>Note: {order.notes} · ₹{order.total} posted to Folio</small>
                          </div>
                          {order.status !== "Delivered" && (
                            <button type="button" onClick={() => advanceOrder(order.id)}>
                              Advance Stage →
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="sandbox-panel-section">
                    <h4>Menu 86 Stock Sync (Updates Guest Dining Instantly)</h4>
                    <div className="sandbox-stock-grid">
                      {state.menu.map((item) => (
                        <label key={item.id} className="sandbox-toggle-row">
                          <span>{item.name}</span>
                          <input
                            type="checkbox"
                            checked={item.available}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                menu: prev.menu.map((m) =>
                                  m.id === item.id ? { ...m, available: e.target.checked } : m,
                                ),
                              }))
                            }
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {adminTab === "requests" && (
                <div className="sandbox-admin-panel">
                  <h4>Auto-Dispatched Department Tickets</h4>
                  <div className="sandbox-kds-list">
                    {state.requests.map((req) => (
                      <div key={req.id} className="sandbox-kds-card">
                        <div>
                          <div className="sandbox-kds-title">
                            <strong>{req.id} · {req.department}</strong>
                            <span className="sandbox-status-pill">{req.status}</span>
                          </div>
                          <p>{req.title}</p>
                          <small>Priority: {req.priority} · Room 304 · Logged {req.createdAt}</small>
                        </div>
                        {req.status !== "Resolved" && (
                          <button type="button" onClick={() => advanceRequest(req.id)}>
                            {req.status === "Open" ? "Start Work" : "Mark Resolved"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === "inbox" && (
                <div className="sandbox-admin-panel">
                  <div className="sandbox-inbox-bar">
                    <span>
                      {state.aiAutoReply ? (
                        <><Bot size={14} /> AI Concierge Active</>
                      ) : (
                        <><UserCheck size={14} /> Human Takeover Engaged</>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({ ...prev, aiAutoReply: !prev.aiAutoReply }))
                      }
                    >
                      {state.aiAutoReply ? "Pause AI & Take Over" : "Re-Enable AI"}
                    </button>
                  </div>

                  <div className="sandbox-admin-chat-log">
                    {state.messages.map((m) => (
                      <div key={m.id} className={`sandbox-msg sandbox-msg--${m.sender.toLowerCase()}`}>
                        <small>{m.sender} · {m.timestamp}</small>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={(e) => sendStaffReply(e, false)} className="sandbox-admin-reply-form">
                    <input
                      type="text"
                      value={staffReplyInput}
                      onChange={(e) => setStaffReplyInput(e.target.value)}
                      placeholder="Reply to Guest Room 304 (takes over from AI)..."
                    />
                    <button type="submit">Reply</button>
                  </form>

                  <form onSubmit={(e) => sendStaffReply(e, true)} className="sandbox-admin-reply-form">
                    <input
                      type="text"
                      value={internalNoteInput}
                      onChange={(e) => setInternalNoteInput(e.target.value)}
                      placeholder="Add internal staff note (hidden from Guest phone)..."
                    />
                    <button type="submit" className="sandbox-internal-btn">Note</button>
                  </form>
                </div>
              )}

              {adminTab === "controls" && (
                <div className="sandbox-admin-panel">
                  <div className="sandbox-panel-section">
                    <h4>Live Wi-Fi Profile (Syncs Encrypted Vault View)</h4>
                    <div className="sandbox-control-inputs">
                      <label>
                        Network SSID
                        <input
                          type="text"
                          value={state.wifiSsid}
                          onChange={(e) =>
                            setState((prev) => ({ ...prev, wifiSsid: e.target.value }))
                          }
                        />
                      </label>
                      <label>
                        Guest Passphrase
                        <input
                          type="text"
                          value={state.wifiPassword}
                          onChange={(e) =>
                            setState((prev) => ({ ...prev, wifiPassword: e.target.value }))
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div className="sandbox-panel-section">
                    <h4>Nearby Destination Visibility</h4>
                    <div className="sandbox-stock-grid">
                      {state.attractions.map((attr) => (
                        <label key={attr.id} className="sandbox-toggle-row">
                          <span>{attr.name}</span>
                          <input
                            type="checkbox"
                            checked={attr.enabled}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                attractions: prev.attractions.map((a) =>
                                  a.id === attr.id ? { ...a, enabled: e.target.checked } : a,
                                ),
                              }))
                            }
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="sandbox-panel-section">
                    <h4>Stay Lifecycle &amp; Session Revocation</h4>
                    <p className="sandbox-control-hint">
                      {state.checkoutRequested
                        ? "Guest Room 304 requested express checkout. Completing checkout revokes their Room QR session immediately."
                        : "Completing checkout below demonstrates immediate Smart Room QR token revocation."}
                    </p>
                    <button
                      type="button"
                      disabled={state.checkoutCompleted}
                      onClick={completeDemoCheckout}
                      className="sandbox-revoke-btn"
                    >
                      <ShieldAlert size={14} />{" "}
                      {state.checkoutCompleted
                        ? "Room 304 Checked Out · Session Revoked"
                        : "Complete Checkout & Revoke QR Session"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="sandbox-footer-cta">
          <Link to="/features/$slug" params={{ slug: "smart-room-qr" }} className="sandbox-detail-link">
            Inspect Smart Room QR Security Architecture <ArrowRight size={15} />
          </Link>
          <Link to="/setup" className="sandbox-detail-link">
            Provision Your Real Property in Setup Center <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
