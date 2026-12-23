// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Headless Booking Engine API & Embeddable Widget Gateway
// All monetary values in integer minor units (cents / paise)

import { DirectBookingEngine, type BookingQuote, type DirectBookingConfirmation } from './direct-booking.server';

export type HeadlessConsumerType = 'CONSUMER_WEB' | 'CONSUMER_MOBILE' | 'CONSUMER_CORPORATE' | 'CONSUMER_AGENCY';

export interface HeadlessClientConfig {
  clientId: string;
  organizationId: string;
  allowedOrigins: string[];
  consumerType: HeadlessConsumerType;
  rateLimitPerMinute: number;
  isActive: boolean;
}

export interface EmbeddableWidgetConfig {
  widgetId: string;
  organizationId: string;
  propertyId: string;
  theme: {
    primaryColor: string;
    borderRadius: string;
    fontFamily: string;
  };
  supportedCurrencies: string[];
  supportedLanguages: string[];
  scriptUrl: string;
  iframeOrigin: string;
}

export class HeadlessBookingEngine {
  private static registeredClients: Map<string, HeadlessClientConfig> = new Map();
  private static requestCounts: Map<string, { count: number; windowStart: number }> = new Map();
  private static modifications: Map<string, { reservationId: string; changes: any; status: string }> = new Map();
  private static cancellations: Map<string, { reservationId: string; reason: string; cancelledAt: string }> = new Map();

  static registerClient(config: HeadlessClientConfig): void {
    this.registeredClients.set(config.clientId, config);
  }

  static validateClient(clientId: string, requestOrigin?: string): HeadlessClientConfig {
    const client = this.registeredClients.get(clientId);
    if (!client || !client.isActive) {
      throw new Error(`Unauthorized headless client: '${clientId}'`);
    }

    if (requestOrigin && client.allowedOrigins.length > 0 && !client.allowedOrigins.includes('*')) {
      if (!client.allowedOrigins.includes(requestOrigin)) {
        throw new Error(`Forbidden origin: '${requestOrigin}' not allowed for client ${clientId}`);
      }
    }

    // Rate Limiting Check
    const now = Date.now();
    const currentWindow = this.requestCounts.get(clientId) ?? { count: 0, windowStart: now };
    if (now - currentWindow.windowStart > 60000) {
      currentWindow.count = 1;
      currentWindow.windowStart = now;
    } else {
      currentWindow.count++;
      if (currentWindow.count > client.rateLimitPerMinute) {
        throw new Error(`Rate limit exceeded (${client.rateLimitPerMinute} req/min). Try again shortly.`);
      }
    }
    this.requestCounts.set(clientId, currentWindow);

    return client;
  }

  static searchAvailability(params: {
    clientId: string;
    propertyId: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    origin?: string;
  }) {
    this.validateClient(params.clientId, params.origin);
    return DirectBookingEngine.checkAvailability(params.propertyId, params.roomTypeId, params.checkInDate, params.checkOutDate);
  }

  static createQuote(params: {
    clientId: string;
    propertyId: string;
    roomTypeId: string;
    roomTypeName: string;
    ratePlanId: string;
    ratePlanName: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    nightlyRateCents: number;
    promoCode?: string;
    origin?: string;
  }): BookingQuote {
    this.validateClient(params.clientId, params.origin);
    return DirectBookingEngine.createQuote(params);
  }

  static confirmBooking(params: {
    clientId: string;
    quoteToken: string;
    guestName: string;
    guestEmail: string;
    idempotencyKey: string;
    origin?: string;
  }): DirectBookingConfirmation {
    this.validateClient(params.clientId, params.origin);
    return DirectBookingEngine.confirmBooking(params);
  }

  static requestModification(params: {
    clientId: string;
    reservationId: string;
    changes: { newCheckInDate?: string; newCheckOutDate?: string; guests?: number };
    origin?: string;
  }): { success: boolean; status: string } {
    this.validateClient(params.clientId, params.origin);
    this.modifications.set(params.reservationId, {
      reservationId: params.reservationId,
      changes: params.changes,
      status: 'SUBMITTED_FOR_PMS_REVIEW',
    });
    return { success: true, status: 'SUBMITTED_FOR_PMS_REVIEW' };
  }

  static requestCancellation(params: {
    clientId: string;
    reservationId: string;
    reason: string;
    origin?: string;
  }): { success: boolean; cancellationId: string; status: string } {
    this.validateClient(params.clientId, params.origin);
    const cancellationId = `cnc_${Date.now()}`;
    this.cancellations.set(params.reservationId, {
      reservationId: params.reservationId,
      reason: params.reason,
      cancelledAt: new Date().toISOString(),
    });
    return { success: true, cancellationId, status: 'CANCELLED_RECORDED' };
  }

  static generateWidgetConfig(params: {
    organizationId: string;
    propertyId: string;
    primaryColor?: string;
    fontFamily?: string;
  }): EmbeddableWidgetConfig {
    return {
      widgetId: `wgt_${params.propertyId}`,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      theme: {
        primaryColor: params.primaryColor || '#0F766E',
        borderRadius: '0.5rem',
        fontFamily: params.fontFamily || 'Inter, sans-serif',
      },
      supportedCurrencies: ['USD', 'EUR', 'GBP', 'INR', 'AED', 'SGD'],
      supportedLanguages: ['en', 'fr', 'de', 'es', 'hi', 'ja', 'ar'],
      scriptUrl: 'https://cdn.hoteljoy.ai/v1/booking-widget.js',
      iframeOrigin: 'https://checkout.hoteljoy.ai',
    };
  }

  static reset(): void {
    this.registeredClients.clear();
    this.requestCounts.clear();
    this.modifications.clear();
    this.cancellations.clear();
  }
}
