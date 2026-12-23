export type ServiceReqCategory =
  | "HOUSEKEEPING"
  | "MAINTENANCE"
  | "CONCIERGE"
  | "LUGGAGE"
  | "WAKE_UP"
  | "MINIBAR"
  | "WIFI_IT"
  | "CHECKOUT"
  | "OTHER";

export type ServiceDept =
  | "FRONT_DESK"
  | "HOUSEKEEPING"
  | "MAINTENANCE"
  | "KITCHEN"
  | "CONCIERGE"
  | "BELL_DESK"
  | "IT_WIFI";

export type ServicePriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

const CATEGORY_TO_DEPT: Record<ServiceReqCategory, ServiceDept> = {
  HOUSEKEEPING: "HOUSEKEEPING",
  MAINTENANCE: "MAINTENANCE",
  CONCIERGE: "CONCIERGE",
  LUGGAGE: "BELL_DESK",
  WAKE_UP: "FRONT_DESK",
  MINIBAR: "KITCHEN",
  WIFI_IT: "IT_WIFI",
  CHECKOUT: "FRONT_DESK",
  OTHER: "FRONT_DESK",
};

const RULES: Array<{
  pattern: RegExp;
  category: ServiceReqCategory;
  department: ServiceDept;
  priority: ServicePriority;
}> = [
  {
    pattern: /\b(leaks?|flood|spark|smoke|fire|short circuit|lock broken|stuck|emergency|no water|power out)\b/i,
    category: "MAINTENANCE",
    department: "MAINTENANCE",
    priority: "URGENT",
  },
  {
    pattern: /\b(ac|air ?con|heater|tv|television|remote|lights?|bulbs?|lamps?|plumbing|toilet|sink|shower|drain|doors?|windows?|fridge|kettle|repair|broken|fix|noise)\b/i,
    category: "MAINTENANCE",
    department: "MAINTENANCE",
    priority: "HIGH",
  },
  {
    pattern: /\b(towels?|pillows?|blankets?|sheets?|linens?|clean|housekeeping|turndown|soap|shampoo|toothbrush|toiletries|slippers?|robes?|trash|bin|water bottles?)\b/i,
    category: "HOUSEKEEPING",
    department: "HOUSEKEEPING",
    priority: "NORMAL",
  },
  {
    pattern: /\b(wifi|wi-fi|internet|password|router|signal|network|slow connection)\b/i,
    category: "WIFI_IT",
    department: "IT_WIFI",
    priority: "HIGH",
  },
  {
    pattern: /\b(luggage|bags?|baggage|bellboy|porter|valet|car|taxi|cab|airport|pickup|shuttle)\b/i,
    category: "LUGGAGE",
    department: "BELL_DESK",
    priority: "NORMAL",
  },
  {
    pattern: /\b(food|menu|cutlery|spoons?|forks?|plates?|ice|coffee|tea|milk|minibar|drinks?|dinner|breakfast|lunch)\b/i,
    category: "MINIBAR",
    department: "KITCHEN",
    priority: "NORMAL",
  },
  {
    pattern: /\b(wake ?up|alarm|checkout|check-out|late check|extend|bill|folio|invoice)\b/i,
    category: "CHECKOUT",
    department: "FRONT_DESK",
    priority: "NORMAL",
  },
  {
    pattern: /\b(tour|recommend|explore|attraction|spa|massage|gym|pool|restaurant booking|reserve table)\b/i,
    category: "CONCIERGE",
    department: "CONCIERGE",
    priority: "NORMAL",
  },
];

export function classifyServiceRequest(
  title: string,
  description?: string | null,
  explicitCategory?: ServiceReqCategory | null,
  explicitPriority?: ServicePriority | null,
): {
  category: ServiceReqCategory;
  department: ServiceDept;
  priority: ServicePriority;
  slaMinutes: number;
  routingSource: "RULE";
} {
  const combined = `${title} ${description ?? ""}`.trim();
  const matched = RULES.find((r) => r.pattern.test(combined));

  const category: ServiceReqCategory =
    explicitCategory && explicitCategory !== "OTHER"
      ? explicitCategory
      : matched?.category ?? explicitCategory ?? "OTHER";

  const department: ServiceDept =
    explicitCategory && explicitCategory !== "OTHER"
      ? CATEGORY_TO_DEPT[explicitCategory]
      : matched?.department ?? CATEGORY_TO_DEPT[category];

  const priority: ServicePriority = explicitPriority ?? matched?.priority ?? "NORMAL";

  const slaMinutes =
    priority === "URGENT" ? 15 : priority === "HIGH" ? 30 : priority === "NORMAL" ? 45 : 90;

  return {
    category,
    department,
    priority,
    slaMinutes,
    routingSource: "RULE",
  };
}
