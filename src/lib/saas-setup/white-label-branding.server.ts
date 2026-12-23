/**
 * White-Label Branding & Custom Styling Engine
 * 
 * Manages hotel-level visual identity and reseller portal white-labeling.
 * Invariant: Visual branding cannot conceal statutory legal entity details on tax invoices.
 */

export interface HotelBrandingConfig {
  propertyId: string;
  brandDisplayName: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  bookingHeroTitle: string;
  bookingHeroSubtitle: string;
  customSupportEmail: string;
  customSupportPhone?: string;
  updatedAt: string;
}

export interface ResellerBrandingConfig {
  resellerId: string;
  portalTitle: string;
  resellerLogoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  customDomain?: string;
  supportHelpdeskUrl?: string;
  updatedAt: string;
}

export class WhiteLabelBrandingService {
  private hotelBrandings = new Map<string, HotelBrandingConfig>();
  private resellerBrandings = new Map<string, ResellerBrandingConfig>();

  public configureHotelBranding(params: {
    propertyId: string;
    brandDisplayName: string;
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor?: string;
    accentColor?: string;
    fontFamily?: string;
    bookingHeroTitle?: string;
    bookingHeroSubtitle?: string;
    customSupportEmail: string;
    customSupportPhone?: string;
  }): HotelBrandingConfig {
    const config: HotelBrandingConfig = {
      propertyId: params.propertyId,
      brandDisplayName: params.brandDisplayName,
      logoUrl: params.logoUrl,
      faviconUrl: params.faviconUrl,
      primaryColor: params.primaryColor ?? '#0F172A',
      accentColor: params.accentColor ?? '#059669',
      fontFamily: params.fontFamily ?? 'Inter, sans-serif',
      bookingHeroTitle: params.bookingHeroTitle ?? `Welcome to ${params.brandDisplayName}`,
      bookingHeroSubtitle: params.bookingHeroSubtitle ?? 'Direct bookings with guaranteed best rates.',
      customSupportEmail: params.customSupportEmail,
      customSupportPhone: params.customSupportPhone,
      updatedAt: new Date().toISOString(),
    };

    this.hotelBrandings.set(params.propertyId, config);
    return config;
  }

  public configureResellerBranding(params: {
    resellerId: string;
    portalTitle: string;
    resellerLogoUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    customDomain?: string;
    supportHelpdeskUrl?: string;
  }): ResellerBrandingConfig {
    const config: ResellerBrandingConfig = {
      resellerId: params.resellerId,
      portalTitle: params.portalTitle,
      resellerLogoUrl: params.resellerLogoUrl,
      primaryColor: params.primaryColor ?? '#1E293B',
      secondaryColor: params.secondaryColor ?? '#3B82F6',
      customDomain: params.customDomain,
      supportHelpdeskUrl: params.supportHelpdeskUrl,
      updatedAt: new Date().toISOString(),
    };

    this.resellerBrandings.set(params.resellerId, config);
    return config;
  }

  /**
   * Generates dynamic CSS variables for white-label client runtime injection
   */
  public generateDynamicCssVariables(propertyId: string): string {
    const brand = this.hotelBrandings.get(propertyId);
    if (!brand) {
      return ':root { --brand-primary: #0F172A; --brand-accent: #059669; }';
    }

    return `:root {
  --brand-primary: ${brand.primaryColor};
  --brand-accent: ${brand.accentColor};
  --brand-font: ${brand.fontFamily};
}`;
  }

  public getHotelBranding(propertyId: string): HotelBrandingConfig | undefined {
    return this.hotelBrandings.get(propertyId);
  }

  public getResellerBranding(resellerId: string): ResellerBrandingConfig | undefined {
    return this.resellerBrandings.get(resellerId);
  }

  public reset(): void {
    this.hotelBrandings.clear();
    this.resellerBrandings.clear();
  }
}

export const whiteLabelBranding = new WhiteLabelBrandingService();
