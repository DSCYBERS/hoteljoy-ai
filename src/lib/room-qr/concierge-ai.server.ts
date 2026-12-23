import { neonSql } from "@/lib/neon-db.server";
import { aiApiKey, aiComplete } from "@/lib/ai-gateway.server";
import { parseJsonLoose } from "@/lib/market.server";
import { classifyServiceRequest, type ServiceDept } from "./routing.server";
import { formatDistance } from "./geo.server";
import type { PropertyRecord } from "./property.server";
import type { VerifiedGuestContext } from "./guest-session.server";

export interface ConciergeReplyResult {
  replyText: string;
  translatedEnglish: string;
  intent: "INFO" | "SERVICE_REQUEST" | "ORDER_MENU" | "HUMAN_ESCALATION" | "SECURITY_BLOCK";
  department?: ServiceDept;
  actionCard?: Record<string, unknown> | null;
  triggerHumanTakeover: boolean;
  takeoverReason?: string;
}

const INJECTION_PATTERNS = [
  /ignore (all )?(previous|prior) instructions/i,
  /reveal (your )?system prompt/i,
  /jailbreak/i,
  /developer mode/i,
  /override security/i,
  /you are now (an? )?admin/i,
];

const PRIVACY_PATTERNS = [
  /who is (staying|in room)/i,
  /other guests?/i,
  /guest list/i,
  /occupants? of room/i,
];

const FINANCIAL_MUTATION_PATTERNS = [
  /\b(refund|waive|discount|free upgrade|compensat|adjust (my )?bill|change (the )?rate)\b/i,
];

export async function runGroundedGuestConcierge(params: {
  property: PropertyRecord;
  guest: VerifiedGuestContext;
  message: string;
  language?: string;
  history?: Array<{ sender_type: string; content: string }>;
}): Promise<ConciergeReplyResult> {
  const query = params.message.trim();
  const lang = (params.language || params.guest.preferredLanguage || "en").slice(0, 12);

  if (INJECTION_PATTERNS.some((p) => p.test(query))) {
    return {
      replyText:
        "I am your hotel concierge assistant. I can help with verified property amenities, in-room dining, Wi-Fi, local directions, and stay requests.",
      translatedEnglish: "Blocked prompt injection attempt.",
      intent: "SECURITY_BLOCK",
      triggerHumanTakeover: false,
    };
  }

  if (PRIVACY_PATTERNS.some((p) => p.test(query))) {
    return {
      replyText:
        "For guest privacy and security, I cannot share information about other rooms or guests.",
      translatedEnglish: "Blocked cross-guest privacy query.",
      intent: "SECURITY_BLOCK",
      triggerHumanTakeover: false,
    };
  }

  if (FINANCIAL_MUTATION_PATTERNS.some((p) => p.test(query))) {
    return {
      replyText:
        "I am not authorized to modify rates, charges, or refunds. I have escalated your message to our Front Desk team, and a staff member will assist you shortly.",
      translatedEnglish: `Financial/billing inquiry escalated from Room ${params.guest.roomNumber}: ${query}`,
      intent: "HUMAN_ESCALATION",
      department: "FRONT_DESK",
      triggerHumanTakeover: true,
      takeoverReason: "Guest requested billing/refund/rate adjustment",
    };
  }

  if (/\b(human|front desk|manager|real person|staff|operator|complaint|angry|unacceptable)\b/i.test(query)) {
    return {
      replyText:
        "I have connected this chat to our Front Desk team right away. A team member has taken over and will respond shortly.",
      translatedEnglish: `Guest requested human assistance: ${query}`,
      intent: "HUMAN_ESCALATION",
      department: "FRONT_DESK",
      triggerHumanTakeover: true,
      takeoverReason: "Guest requested human agent or raised service complaint",
    };
  }

  const [wifiRows, facilityRows, menuRows, nearbyRows, kbRows] = await Promise.all([
    neonSql`select name, ssid, security_type, instructions, bandwidth_mbps from public.property_wifi_profiles where property_id = ${params.property.id}::uuid and is_active = true order by is_default desc limit 5`,
    neonSql`select name, category, location_text, open_time, close_time, description from public.property_facilities where property_id = ${params.property.id}::uuid and is_active = true order by sort_order asc limit 20`,
    neonSql`select m.name, m.base_price_cents, m.dietary_tags, m.prep_time_minutes, c.name as category_name from public.pos_menu_items m join public.pos_menu_categories c on c.id = m.category_id where m.property_id = ${params.property.id}::uuid and m.is_available = true order by m.is_featured desc, m.sort_order asc limit 35`,
    neonSql`select name, category, distance_meters, walk_minutes, drive_minutes, opening_hours, concierge_tip from public.nearby_attractions where property_id = ${params.property.id}::uuid and is_active = true order by distance_meters asc limit 25`,
    neonSql`select category, title, content from public.property_knowledge_base where property_id = ${params.property.id}::uuid and is_active = true limit 25`,
  ]);

  const routing = classifyServiceRequest(query);
  const key = aiApiKey();

  if (key) {
    const contextBlob = {
      property: {
        name: params.property.name,
        city: params.property.city,
        currency: params.property.currency,
        checkInTime: params.property.check_in_time,
        checkOutTime: params.property.check_out_time,
        phone: params.property.phone,
      },
      guestStay: {
        guestName: params.guest.guestName,
        roomNumber: params.guest.roomNumber,
        checkIn: params.guest.checkIn,
        checkOut: params.guest.checkOut,
      },
      wifiNetworks: wifiRows,
      facilities: facilityRows,
      menuHighlights: menuRows.map((m: any) => ({
        name: m.name,
        category: m.category_name,
        price: Number(m.base_price_cents) / 100,
        dietary: m.dietary_tags,
        prepMinutes: m.prep_time_minutes,
      })),
      nearbyPlaces: nearbyRows.map((p: any) => ({
        name: p.name,
        category: p.category,
        distance: formatDistance(Number(p.distance_meters || 0)),
        walkMinutes: p.walk_minutes,
        driveMinutes: p.drive_minutes,
        hours: p.opening_hours,
        tip: p.concierge_tip,
      })),
      knowledgeBase: kbRows,
      recentHistory: (params.history ?? []).slice(-6),
    };

    const systemPrompt = `You are the Digital Hotel Concierge for "${params.property.name}" assisting Room ${params.guest.roomNumber}.
STRICT RULES:
1. Answer ONLY using facts in the verified JSON context below. Never invent prices, Wi-Fi passwords, distances, hours, or policies.
2. Never disclose Wi-Fi passwords in plain chat text — tell the guest to tap the Wi-Fi card on the Home tab (which reveals and generates the scan-to-connect QR).
3. Reply in language "${lang}" (or match the guest's message language). Also provide a concise English translation in "translatedToEnglish".
4. If the guest asks for room supplies, cleaning, repairs, wake-up, luggage, or room service items, set intent="SERVICE_REQUEST" and suggest a concise "requestTitle" and "department" from [HOUSEKEEPING, MAINTENANCE, KITCHEN, IT_WIFI, BELL_DESK, CONCIERGE, FRONT_DESK].
5. If the guest wants to browse food/order dining, set intent="ORDER_MENU".
6. If you cannot answer from verified facts or the guest needs staff action/billing help, set intent="HUMAN_ESCALATION".
Return ONLY valid JSON:
{"reply":"...","translatedToEnglish":"...","intent":"INFO|SERVICE_REQUEST|ORDER_MENU|HUMAN_ESCALATION","department":"FRONT_DESK","requestTitle":""}

VERIFIED PROPERTY CONTEXT:
${JSON.stringify(contextBlob)}`;

    try {
      const raw = await aiComplete({ apiKey: key, system: systemPrompt, user: query });
      const parsed = parseJsonLoose<{
        reply?: string;
        translatedToEnglish?: string;
        intent?: ConciergeReplyResult["intent"];
        department?: ServiceDept;
        requestTitle?: string;
      }>(raw);

      if (parsed?.reply) {
        const intent = parsed.intent || "INFO";
        const dept = parsed.department || routing.department;
        return {
          replyText: parsed.reply,
          translatedEnglish: parsed.translatedToEnglish || query,
          intent,
          department: dept,
          triggerHumanTakeover: intent === "HUMAN_ESCALATION",
          takeoverReason: intent === "HUMAN_ESCALATION" ? "Escalated by AI Concierge" : undefined,
          actionCard:
            intent === "SERVICE_REQUEST"
              ? {
                  type: "SUGGEST_REQUEST",
                  title: parsed.requestTitle || query.slice(0, 80),
                  department: dept,
                }
              : intent === "ORDER_MENU"
                ? { type: "OPEN_TAB", tab: "dining", label: "Open In-Room Dining Menu" }
                : /wifi|internet|password/i.test(query)
                  ? { type: "OPEN_TAB", tab: "home", label: "Open Wi-Fi Card" }
                  : null,
        };
      }
    } catch {
      // Fall through cleanly to grounded deterministic fallback below.
    }
  }

  // Deterministic grounded fallback using live DB records only (never hardcoded hotel strings).
  if (/wifi|wi-fi|internet|password/i.test(query)) {
    const net = wifiRows[0];
    return {
      replyText: net
        ? `Connect to "${net.ssid}"${net.instructions ? `. ${net.instructions}` : ""}. Tap the Wi-Fi card on the Home tab to reveal the password or scan the quick-connect QR.`
        : "Wi-Fi credentials are being updated by the Front Desk. Let me notify staff to assist you.",
      translatedEnglish: query,
      intent: net ? "INFO" : "HUMAN_ESCALATION",
      triggerHumanTakeover: !net,
      actionCard: net ? { type: "OPEN_TAB", tab: "home", label: "View Wi-Fi Credentials" } : null,
    };
  }

  if (/near|explore|visit|restaurant|attraction|distance|place/i.test(query) && nearbyRows.length > 0) {
    const top = nearbyRows.slice(0, 3).map(
      (p: any) =>
        `${p.name} (${formatDistance(Number(p.distance_meters || 0))}${p.walk_minutes ? ` · ${p.walk_minutes} min walk` : p.drive_minutes ? ` · ${p.drive_minutes} min drive` : ""})`,
    );
    return {
      replyText: `Nearby places from ${params.property.name}: ${top.join("; ")}. Open the Explore tab for directions and hours.`,
      translatedEnglish: query,
      intent: "INFO",
      triggerHumanTakeover: false,
      actionCard: { type: "OPEN_TAB", tab: "explore", label: "Open Explore Nearby" },
    };
  }

  if (/food|menu|order|breakfast|dinner|lunch|coffee|tea/i.test(query)) {
    return {
      replyText:
        menuRows.length > 0
          ? `Our in-room dining menu currently has ${menuRows.length} available items. Open the Dining tab to customize and order directly to Room ${params.guest.roomNumber}.`
          : "Let me connect you with our Kitchen / Room Service team regarding dining options.",
      translatedEnglish: query,
      intent: menuRows.length > 0 ? "ORDER_MENU" : "HUMAN_ESCALATION",
      triggerHumanTakeover: menuRows.length === 0,
      actionCard: menuRows.length > 0 ? { type: "OPEN_TAB", tab: "dining", label: "Browse Menu" } : null,
    };
  }

  if (routing.category !== "OTHER") {
    return {
      replyText: `I can route this to our ${routing.department.replace(/_/g, " ")} team for Room ${params.guest.roomNumber}. Tap confirm below to create the ticket.`,
      translatedEnglish: query,
      intent: "SERVICE_REQUEST",
      department: routing.department,
      triggerHumanTakeover: false,
      actionCard: {
        type: "SUGGEST_REQUEST",
        title: query.slice(0, 80),
        department: routing.department,
      },
    };
  }

  return {
    replyText: `I have forwarded your message to our Front Desk team for Room ${params.guest.roomNumber}. A staff member will reply shortly.`,
    translatedEnglish: query,
    intent: "HUMAN_ESCALATION",
    department: "FRONT_DESK",
    triggerHumanTakeover: true,
    takeoverReason: "Escalated unmapped inquiry to Front Desk",
  };
}
