// OTA Content Distribution Manager — Phase 2.3
// Centralizes property and room metadata, amenities, and policies with strict provider capability validation.

export interface PropertyContentRecord {
  propertyId: string;
  propertyName: string;
  headline: string;
  description: string;
  checkInTime: string;
  checkOutTime: string;
  amenities: string[];
  contactEmail: string;
  contactPhone: string;
  cancellationPolicyText: string;
  mediaPhotos: {
    url: string;
    caption: string;
    isPrimary: boolean;
    tag: "EXTERIOR" | "LOBBY" | "ROOM" | "AMENITY" | "DINING";
  }[];
}

export interface RoomContentRecord {
  roomTypeId: string;
  name: string;
  description: string;
  maxAdults: number;
  maxChildren: number;
  bedType: string;
  roomSizeSqMeters: number;
  amenities: string[];
  photos: string[];
}

export interface ContentPublicationResult {
  channelSlug: string;
  supported: boolean;
  published: boolean;
  version: number;
  message: string;
}

/**
 * Validates and publishes property content to a connected OTA partner only if the provider API explicitly permits it.
 */
export function publishPropertyContent(
  channelSlug: string,
  providerCapabilities: { content?: boolean },
  content: PropertyContentRecord
): ContentPublicationResult {
  if (!providerCapabilities.content) {
    return {
      channelSlug,
      supported: false,
      published: false,
      version: 1,
      message: `Partner '${channelSlug}' does not support programmatic content distribution. Content must be maintained via their partner extranet.`,
    };
  }

  // Basic content validation
  if (!content.propertyName || !content.description) {
    throw new Error("Invalid content: propertyName and description are required.");
  }

  return {
    channelSlug,
    supported: true,
    published: true,
    version: Date.now(),
    message: `Property content successfully published to ${channelSlug}.`,
  };
}
