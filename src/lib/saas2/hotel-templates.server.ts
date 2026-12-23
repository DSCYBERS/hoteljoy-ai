/**
 * AI HOTEL OS — SAAS 2.0 HOTEL CONFIGURATION TEMPLATES
 * Pre-packages suitable operational defaults, departments, and room patterns.
 * Guardrail: Templates generate editable DRAFTS only. Never invents live bank details or tax rates.
 */

export type HotelTemplateType =
  | "BOUTIQUE_HOTEL"
  | "BUSINESS_HOTEL"
  | "RESORT"
  | "HOSTEL"
  | "SERVICED_APARTMENTS"
  | "MULTI_PROPERTY_GROUP";

export interface HotelTemplateDefinition {
  type: HotelTemplateType;
  displayName: string;
  description: string;
  suggestedDepartments: string[];
  suggestedRoomPatterns: {
    categoryName: string;
    codePrefix: string;
    defaultBaseOccupancy: number;
    defaultMaxOccupancy: number;
    recommendedRoomCount: number;
    sampleAmenities: string[];
  }[];
  standardRoles: string[];
  operationalTaskTemplates: string[];
  recommendedModules: string[];
  dashboardLayout: {
    primaryKpis: string[];
    priorityWidgets: string[];
  };
}

export const APPROVED_HOTEL_TEMPLATES: Record<HotelTemplateType, HotelTemplateDefinition> = {
  BOUTIQUE_HOTEL: {
    type: "BOUTIQUE_HOTEL",
    displayName: "Boutique Hotel & Historic Inn",
    description: "Curated experiences, personalized guest services, and artisanal design rooms.",
    suggestedDepartments: ["Front Desk", "Concierge", "Housekeeping", "Boutique Dining", "Management"],
    suggestedRoomPatterns: [
      {
        categoryName: "Deluxe Heritage King",
        codePrefix: "DHK",
        defaultBaseOccupancy: 2,
        defaultMaxOccupancy: 3,
        recommendedRoomCount: 20,
        sampleAmenities: ["Espresso Machine", "Rain Shower", "Artisanal Bathrobes", "High-Speed WiFi"],
      },
      {
        categoryName: "Executive Garden Suite",
        codePrefix: "EGS",
        defaultBaseOccupancy: 2,
        defaultMaxOccupancy: 4,
        recommendedRoomCount: 10,
        sampleAmenities: ["Private Garden Balcony", "Soaking Tub", "Complimentary Minibar", "Smart TV"],
      },
    ],
    standardRoles: ["hotel_owner", "general_manager", "receptionist", "housekeeping"],
    operationalTaskTemplates: [
      "Turndown service with handwritten welcome note",
      "Boutique mini-bar replenishment check",
      "Morning artisanal breakfast setup",
    ],
    recommendedModules: ["Direct Booking Engine", "Salto Smart Locks", "WhatsApp Guest Concierge"],
    dashboardLayout: {
      primaryKpis: ["Occupancy %", "ADR", "RevPAR", "Guest Sentiment Score"],
      priorityWidgets: ["Live Arrivals", "VIP Guest Alerts", "Concierge Requests"],
    },
  },

  BUSINESS_HOTEL: {
    type: "BUSINESS_HOTEL",
    displayName: "Corporate & Business City Hotel",
    description: "High-volume corporate travel, express check-in, meeting rooms, and seamless invoicing.",
    suggestedDepartments: ["Front Desk", "Corporate Accounts", "Housekeeping", "Banquet & Events", "IT Support"],
    suggestedRoomPatterns: [
      {
        categoryName: "Corporate Single",
        codePrefix: "CS",
        defaultBaseOccupancy: 1,
        defaultMaxOccupancy: 1,
        recommendedRoomCount: 40,
        sampleAmenities: ["Ergonomic Workstation", "High-Speed Fiber WiFi", "Ironing Station", "Soundproof Windows"],
      },
      {
        categoryName: "Business Double Executive",
        codePrefix: "BDE",
        defaultBaseOccupancy: 2,
        defaultMaxOccupancy: 2,
        recommendedRoomCount: 40,
        sampleAmenities: ["Dual Monitors", "Lounge Access", "Coffee Bar", "Express Laundry"],
      },
    ],
    standardRoles: ["hotel_owner", "general_manager", "receptionist", "housekeeping", "accountant"],
    operationalTaskTemplates: [
      "Express checkout folio automated email",
      "Conference room AV check",
      "Corporate GST invoicing verification",
    ],
    recommendedModules: ["Corporate Portals", "First-Party Channel Manager", "Tally Prime ERP Bridge"],
    dashboardLayout: {
      primaryKpis: ["Occupancy %", "RevPAR", "Corporate Account Volume", "Same-Day Pickups"],
      priorityWidgets: ["Express Check-in Queue", "Corporate Folios Pending", "Meeting Room Schedules"],
    },
  },

  RESORT: {
    type: "RESORT",
    displayName: "Luxury Destination Resort & Spa",
    description: "Expansive multi-building villas, wellness retreats, recreational activities, and leisure dining.",
    suggestedDepartments: ["Front Office", "Recreation & Spa", "Housekeeping", "Culinary & F&B", "Landscaping & Maintenance", "Security"],
    suggestedRoomPatterns: [
      {
        categoryName: "Beachfront Villa",
        codePrefix: "BFV",
        defaultBaseOccupancy: 2,
        defaultMaxOccupancy: 4,
        recommendedRoomCount: 15,
        sampleAmenities: ["Private Plunge Pool", "Outdoor Sun Deck", "Butler Service", "Direct Beach Access"],
      },
      {
        categoryName: "Lagoon View Cottage",
        codePrefix: "LVC",
        defaultBaseOccupancy: 2,
        defaultMaxOccupancy: 3,
        recommendedRoomCount: 25,
        sampleAmenities: ["Open-Air Bath", "Daybed", "Hammock", "Panoramic Water Views"],
      },
    ],
    standardRoles: ["hotel_owner", "general_manager", "receptionist", "housekeeping", "maintenance", "accountant"],
    operationalTaskTemplates: [
      "Plunge pool chemical & temperature balancing",
      "Buggy transport fleet inspection",
      "Spa wellness intake schedule distribution",
    ],
    recommendedModules: ["Direct Booking Engine", "WhatsApp Concierge", "Salto Locks", "POS Terminals"],
    dashboardLayout: {
      primaryKpis: ["Total RevPAR", "Spa & Ancillary Revenue", "Length of Stay", "Staff Response Times"],
      priorityWidgets: ["Villa Occupancy Map", "Activity Bookings", "Daily Weather & Excursion Status"],
    },
  },

  HOSTEL: {
    type: "HOSTEL",
    displayName: "Youth & Backpacker Social Hostel",
    description: "Shared dorms, social events, community kitchen, and budget-friendly private bunks.",
    suggestedDepartments: ["Reception", "Community & Events", "Housekeeping", "Cafe & Bar"],
    suggestedRoomPatterns: [
      {
        categoryName: "8-Bed Mixed Dorm",
        codePrefix: "D8M",
        defaultBaseOccupancy: 8,
        defaultMaxOccupancy: 8,
        recommendedRoomCount: 5,
        sampleAmenities: ["Individual Privacy Curtains", "Lockers", "Personal Reading Light", "USB Ports"],
      },
      {
        categoryName: "Private Pod Room",
        codePrefix: "PPR",
        defaultBaseOccupancy: 1,
        defaultMaxOccupancy: 2,
        recommendedRoomCount: 10,
        sampleAmenities: ["Compact Double Bed", "Shared Bath", "Keycard Entry", "Compact Work Shelf"],
      },
    ],
    standardRoles: ["hotel_owner", "general_manager", "receptionist", "housekeeping"],
    operationalTaskTemplates: [
      "Bunk linen sanitization and locker inspection",
      "Evening social meetup announcement",
      "Shared kitchen refrigeration cleanout",
    ],
    recommendedModules: ["Direct Booking Engine", "OTA Channel Manager", "Digital Key Access"],
    dashboardLayout: {
      primaryKpis: ["Bed Occupancy %", "Average Bed Rate", "Bar & Cafe Sales", "Hostelworld Inflow"],
      priorityWidgets: ["Bed Status Grid", "Community Events Schedule", "Upcoming Guest Check-ins"],
    },
  },

  SERVICED_APARTMENTS: {
    type: "SERVICED_APARTMENTS",
    displayName: "Serviced Residences & Extended Stay",
    description: "Fully furnished apartments with kitchenettes, weekly housekeeping, and monthly leasing.",
    suggestedDepartments: ["Front Desk & Security", "Housekeeping", "Facilities & Maintenance", "Leasing & Finance"],
    suggestedRoomPatterns: [
      {
        categoryName: "One-Bedroom Executive Apartment",
        codePrefix: "1BA",
        defaultBaseOccupancy: 2,
        defaultMaxOccupancy: 3,
        recommendedRoomCount: 25,
        sampleAmenities: ["Full Kitchen", "Washer/Dryer", "Dining Area", "Separate Living Room"],
      },
      {
        categoryName: "Two-Bedroom Family Residence",
        codePrefix: "2BA",
        defaultBaseOccupancy: 4,
        defaultMaxOccupancy: 5,
        recommendedRoomCount: 15,
        sampleAmenities: ["Two Ensuite Bathrooms", "Dishwasher", "Balcony", "Dedicated Parking"],
      },
    ],
    standardRoles: ["hotel_owner", "general_manager", "receptionist", "housekeeping", "maintenance", "accountant"],
    operationalTaskTemplates: [
      "Weekly deep cleaning & appliance inspection",
      "Monthly utility meter readings",
      "Lease agreement renewal reminders",
    ],
    recommendedModules: ["Long-Stay Billing", "Tally Prime ERP", "Salto Smart Locks"],
    dashboardLayout: {
      primaryKpis: ["Average Length of Stay", "Occupancy %", "Monthly Recurring Revenue", "Lease Renewals"],
      priorityWidgets: ["Upcoming Lease Expirations", "Scheduled Maintenance", "Utility Invoices Due"],
    },
  },

  MULTI_PROPERTY_GROUP: {
    type: "MULTI_PROPERTY_GROUP",
    displayName: "Multi-Property Hotel Chain / Portfolio",
    description: "Centralized brand standards, multi-property consolidated reporting, and shared rate classes.",
    suggestedDepartments: ["Corporate Headquarters", "Central Reservations", "Revenue Management", "Group Finance", "Brand Operations"],
    suggestedRoomPatterns: [
      {
        categoryName: "Standard Brand Room",
        codePrefix: "SBR",
        defaultBaseOccupancy: 2,
        defaultMaxOccupancy: 2,
        recommendedRoomCount: 50,
        sampleAmenities: ["Brand Signature Bedding", "Smart TV", "Work Desk", "Safe"],
      },
    ],
    standardRoles: ["super_admin", "hotel_owner", "general_manager", "accountant"],
    operationalTaskTemplates: [
      "Cross-property inventory balancing audit",
      "Centralized group revenue optimization run",
      "Brand compliance inspection reporting",
    ],
    recommendedModules: ["Enterprise Fleet Manager", "Consolidated Financial Ledger", "First-Party Channel Manager"],
    dashboardLayout: {
      primaryKpis: ["Portfolio RevPAR", "Total Group Revenue", "Brand Parity Compliance", "Chain Occupancy"],
      priorityWidgets: ["Property Performance Matrix", "Group Rate Recommendations", "Critical Escalations"],
    },
  },
};

export class HotelTemplateEngine {
  public static getTemplate(type: HotelTemplateType): HotelTemplateDefinition {
    const template = APPROVED_HOTEL_TEMPLATES[type];
    if (!template) {
      throw new Error(`Unknown hotel template type: ${type}`);
    }
    return template;
  }

  public static generateInitialDraftConfig(type: HotelTemplateType, propertyName: string) {
    const template = this.getTemplate(type);
    return {
      propertyName,
      templateType: type,
      isDraft: true,
      departments: template.suggestedDepartments,
      roomCategories: template.suggestedRoomPatterns.map((p) => ({
        name: p.categoryName,
        codePrefix: p.codePrefix,
        baseOccupancy: p.defaultBaseOccupancy,
        maxOccupancy: p.defaultMaxOccupancy,
        count: p.recommendedRoomCount,
        amenities: p.sampleAmenities,
      })),
      roles: template.standardRoles,
      recommendedModules: template.recommendedModules,
      // Strict guardrail: zero live bank details or tax rates generated
      bankingConfigured: false,
      taxConfigured: false,
      notes: "Generated from approved template. All fields must be reviewed and approved by hotel owner.",
    };
  }
}
