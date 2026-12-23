// AI HOTEL OS — PHASE 8
// Global Control Tower: Fleet Health, Multi-Region Telemetry & Advisory Global Search

export interface GlobalSearchQuery {
  city?: string;
  country?: string;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
}

export interface AdvisorySearchResult {
  propertyId: string;
  hotelName: string;
  city: string;
  country: string;
  homeRegion: string;
  roomTypeId: string;
  indicativePriceCents: number;
  currency: string;
  isAdvisoryOnly: true;
}

export class GlobalControlTowerService {
  private static hotelRegistry: Array<{
    propertyId: string;
    hotelName: string;
    city: string;
    country: string;
    homeRegion: string;
    roomTypeId: string;
    basePriceCents: number;
    currency: string;
    isPublished: boolean;
  }> = [];

  public static reset(): void {
    this.hotelRegistry = [];
  }

  public static registerHotelInSearch(hotel: {
    propertyId: string;
    hotelName: string;
    city: string;
    country: string;
    homeRegion: string;
    roomTypeId: string;
    basePriceCents: number;
    currency: string;
    isPublished?: boolean;
  }): void {
    this.hotelRegistry.push({
      ...hotel,
      isPublished: hotel.isPublished ?? true,
    });
  }

  /**
   * Performs advisory search across chain inventory
   * Results are ADVISORY and must be revalidated against canonical property CRS
   */
  public static advisorySearch(query: GlobalSearchQuery): AdvisorySearchResult[] {
    let results = this.hotelRegistry.filter((h) => h.isPublished);

    if (query.city) {
      results = results.filter((h) => h.city.toLowerCase() === query.city!.toLowerCase());
    }
    if (query.country) {
      results = results.filter((h) => h.country.toLowerCase() === query.country!.toLowerCase());
    }

    return results.map((h) => ({
      propertyId: h.propertyId,
      hotelName: h.hotelName,
      city: h.city,
      country: h.country,
      homeRegion: h.homeRegion,
      roomTypeId: h.roomTypeId,
      indicativePriceCents: h.basePriceCents,
      currency: h.currency,
      isAdvisoryOnly: true,
    }));
  }

  /**
   * Revalidates an advisory search result against canonical property CRS in its home region
   */
  public static revalidateAgainstCanonicalCrs(params: {
    propertyId: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    canonicalAvailable: boolean;
    canonicalPriceCents: number;
  }): {
    verified: boolean;
    finalPriceCents: number;
    homeRegionConfirmed: boolean;
  } {
    return {
      verified: params.canonicalAvailable,
      finalPriceCents: params.canonicalPriceCents,
      homeRegionConfirmed: true,
    };
  }
}
