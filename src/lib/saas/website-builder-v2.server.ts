// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Hotel Website Builder V2, Component CMS & Structured SEO Engine

export type CmsComponentType =
  | 'HERO_BANNER'
  | 'ROOM_CATALOGUE'
  | 'FACILITIES'
  | 'DINING_SHOWCASE'
  | 'SPA_WELLNESS'
  | 'POLICY_ACCORDION'
  | 'REVIEWS_CAROUSEL'
  | 'BOOKING_WIDGET_CONTAINER'
  | 'LOCATION_MAP'
  | 'FAQ_SECTION';

export interface CmsComponent {
  id: string;
  type: CmsComponentType;
  title: string;
  contentData: Record<string, any>;
  sortOrder: number;
}

export type PublicationStatus = 'DRAFT' | 'REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export interface WebsiteVersionRecord {
  id: string;
  propertyId: string;
  organizationId: string;
  version: number;
  status: PublicationStatus;
  components: CmsComponent[];
  seoMetadata: {
    metaTitle: string;
    metaDescription: string;
    canonicalUrl: string;
    keywords: string[];
  };
  jsonLdSchema: Record<string, any>;
  reviewedBy?: string;
  publishedAt?: string;
  createdAt: string;
}

export class WebsiteBuilderV2Service {
  private static liveVersions: Map<string, WebsiteVersionRecord> = new Map(); // propertyId -> active version
  private static history: Map<string, WebsiteVersionRecord[]> = new Map(); // propertyId -> all versions

  static sanitizeHtml(raw: string): string {
    return raw
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/\s+on\w+="[^"]*"/gi, '');
  }

  static generateJsonLd(params: {
    hotelName: string;
    address: string;
    priceRange: string;
    telephone: string;
    stars: number;
  }): Record<string, any> {
    return {
      '@context': 'https://schema.org',
      '@type': 'Hotel',
      name: params.hotelName,
      address: {
        '@type': 'PostalAddress',
        streetAddress: params.address,
      },
      priceRange: params.priceRange,
      telephone: params.telephone,
      starRating: {
        '@type': 'Rating',
        ratingValue: params.stars,
      },
    };
  }

  static saveDraft(params: {
    propertyId: string;
    organizationId: string;
    components: CmsComponent[];
    seoMetadata: {
      metaTitle: string;
      metaDescription: string;
      canonicalUrl: string;
      keywords: string[];
    };
    hotelDetails: {
      name: string;
      address: string;
      priceRange: string;
      telephone: string;
      stars: number;
    };
  }): WebsiteVersionRecord {
    const existingHistory = this.history.get(params.propertyId) ?? [];
    const nextVersion = existingHistory.length + 1;

    // Sanitize component data
    const sanitizedComponents = params.components.map((c) => ({
      ...c,
      title: this.sanitizeHtml(c.title),
    }));

    const jsonLd = this.generateJsonLd({
      hotelName: params.hotelDetails.name,
      address: params.hotelDetails.address,
      priceRange: params.hotelDetails.priceRange,
      telephone: params.hotelDetails.telephone,
      stars: params.hotelDetails.stars,
    });

    const record: WebsiteVersionRecord = {
      id: `wrec_${params.propertyId}_v${nextVersion}`,
      propertyId: params.propertyId,
      organizationId: params.organizationId,
      version: nextVersion,
      status: 'DRAFT',
      components: sanitizedComponents,
      seoMetadata: params.seoMetadata,
      jsonLdSchema: jsonLd,
      createdAt: new Date().toISOString(),
    };

    existingHistory.push(record);
    this.history.set(params.propertyId, existingHistory);
    this.liveVersions.set(params.propertyId, record);

    return record;
  }

  static advanceStatus(propertyId: string, nextStatus: PublicationStatus, actorUserId: string): WebsiteVersionRecord {
    const current = this.liveVersions.get(propertyId);
    if (!current) throw new Error('No website record found for property');

    current.status = nextStatus;
    if (nextStatus === 'APPROVED' || nextStatus === 'REVIEW') {
      current.reviewedBy = actorUserId;
    } else if (nextStatus === 'PUBLISHED') {
      current.publishedAt = new Date().toISOString();
    }

    this.liveVersions.set(propertyId, current);
    return current;
  }

  static rollback(propertyId: string, targetVersion: number): WebsiteVersionRecord {
    const versions = this.history.get(propertyId) ?? [];
    const target = versions.find((v) => v.version === targetVersion);
    if (!target) throw new Error(`Target version v${targetVersion} not found`);

    const rolledBack: WebsiteVersionRecord = {
      ...target,
      id: `wrec_${propertyId}_v${targetVersion}_restored_${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date().toISOString(),
    };

    this.liveVersions.set(propertyId, rolledBack);
    return rolledBack;
  }

  static getLiveRecord(propertyId: string): WebsiteVersionRecord | undefined {
    return this.liveVersions.get(propertyId);
  }

  static reset(): void {
    this.liveVersions.clear();
    this.history.clear();
  }
}
