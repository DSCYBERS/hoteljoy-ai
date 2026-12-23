/**
 * Multi-Brand White-Label Website & Content Service (Phase 5)
 * Manages publishable website configurations, version rollback, theme tokens, and XSS sanitization.
 */

export interface WebsiteSection {
  id: string;
  type: 'HERO' | 'ROOMS_SHOWCASE' | 'AMENITIES' | 'DINING' | 'LOCATION_MAP' | 'REVIEWS';
  heading: string;
  subheading?: string;
  content: string; // sanitized markdown/html
  mediaUrls: string[];
}

export interface WebsiteConfigRecord {
  id: string;
  propertyId: string;
  status: 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';
  title: string;
  description: string;
  themeTokens: {
    primaryColor: string;
    secondaryColor: string;
    fontFamily: string;
    borderRadius: string;
  };
  sections: WebsiteSection[];
  version: number;
  publishedAt?: string;
  updatedAt: string;
}

export class WhiteLabelWebsiteService {
  private static liveConfigs: Map<string, WebsiteConfigRecord> = new Map(); // propertyId -> live/published config
  private static versionHistory: Map<string, WebsiteConfigRecord[]> = new Map(); // propertyId -> versions

  /**
   * Sanitizes custom hotel HTML to prevent Stored XSS.
   */
  static sanitizeContent(rawHtml: string): string {
    // Strip dangerous tags: <script>, <iframe>, <object>, <embed>, onload/onerror attributes
    return rawHtml
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
      .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
      .replace(/\s+on\w+="[^"]*"/gi, '')
      .replace(/\s+on\w+='[^']*'/gi, '');
  }

  /**
   * Saves or updates a draft website configuration.
   */
  static saveDraft(params: {
    propertyId?: string;
    organizationId?: string;
    brandId?: string;
    title?: string;
    description?: string;
    heroHeadline?: string;
    heroSubheadline?: string;
    sections?: WebsiteSection[];
    themeTokens?: any;
    customCss?: string;
  }): WebsiteConfigRecord {
    const propId = params.propertyId || 'default';
    const existing = this.liveConfigs.get(propId);
    const version = (existing?.version ?? 0) + 1;

    const rawSections = params.sections ?? [
      {
        id: 'sec_hero',
        type: 'HERO',
        heading: params.heroHeadline || params.title || 'Welcome to our Hotel',
        content: params.heroSubheadline || params.description || 'Best Rates Guaranteed Direct',
        mediaUrls: [],
      },
    ];

    // Sanitize sections content
    const sanitizedSections = rawSections.map((s) => ({
      ...s,
      content: this.sanitizeContent(s.content),
    }));

    const config: WebsiteConfigRecord = {
      id: `web_${propId}_v${version}`,
      propertyId: propId,
      status: 'DRAFT',
      title: params.heroHeadline || params.title || 'Welcome',
      description: params.heroSubheadline || params.description || '',
      themeTokens: params.themeTokens ?? {
        primaryColor: '#1E3A8A',
        secondaryColor: '#D97706',
        fontFamily: 'Inter, sans-serif',
        borderRadius: '0.75rem',
      },
      sections: sanitizedSections,
      version,
      updatedAt: new Date().toISOString(),
    };

    const history = this.versionHistory.get(propId) ?? [];
    history.push(config);
    this.versionHistory.set(propId, history);
    this.liveConfigs.set(propId, config);

    return config;
  }

  /**
   * Publishes the website configuration to live production.
   */
  static publish(propertyOrConfigId: string): WebsiteConfigRecord {
    let config = this.liveConfigs.get(propertyOrConfigId);
    if (!config) {
      for (const c of this.liveConfigs.values()) {
        if (c.id === propertyOrConfigId) {
          config = c;
          break;
        }
      }
    }
    if (!config) throw new Error('No website configuration found to publish.');

    config.status = 'PUBLISHED';
    config.publishedAt = new Date().toISOString();
    config.updatedAt = new Date().toISOString();

    this.liveConfigs.set(config.propertyId, config);
    return config;
  }

  /**
   * Rolls back live website to a specific prior version.
   */
  static rollbackToVersion(propertyId: string, targetVersion: number): WebsiteConfigRecord {
    const history = this.versionHistory.get(propertyId) ?? [];
    const target = history.find((v) => v.version === targetVersion);

    if (!target) throw new Error(`Version ${targetVersion} not found in history for property ${propertyId}.`);

    const rolledBack: WebsiteConfigRecord = {
      ...target,
      id: `web_${propertyId}_v${targetVersion}_restored`,
      status: 'PUBLISHED',
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.liveConfigs.set(propertyId, rolledBack);
    return rolledBack;
  }

  /**
   * Retrieves public published website configuration for a property.
   */
  static getPublishedConfig(propertyId: string): WebsiteConfigRecord | null {
    const config = this.liveConfigs.get(propertyId);
    if (config && config.status === 'PUBLISHED') {
      return config;
    }
    return null;
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.liveConfigs.clear();
    this.versionHistory.clear();
  }

  static getConfig(organizationOrPropertyId: string): any {
    const direct = this.liveConfigs.get(organizationOrPropertyId);
    if (direct) {
      return {
        ...direct,
        hero_headline: direct.title,
        hero_subheadline: direct.description,
      };
    }
    for (const c of this.liveConfigs.values()) {
      return {
        ...c,
        hero_headline: c.title,
        hero_subheadline: c.description,
      };
    }
    return null;
  }
}
