/**
 * AI HOTEL OS — DEMAND RADAR GEOGRAPHIC ENGINE
 * Normalized Country, State, City, Venue hierarchy and Hotel Catchment calculations.
 */

import type { GeoCity, GeoCountry, GeoState, GeoVenue, HotelCatchment } from "./types";

export class GeoEngine {
  private static countries: Map<string, GeoCountry> = new Map([
    ["IN", { countryCode: "IN", countryName: "India" }],
    ["US", { countryCode: "US", countryName: "United States" }],
    ["GB", { countryCode: "GB", countryName: "United Kingdom" }],
    ["AE", { countryCode: "AE", countryName: "United Arab Emirates" }],
  ]);

  private static states: Map<string, GeoState> = new Map([
    // India
    ["IN-GJ", { stateCode: "IN-GJ", stateName: "Gujarat", countryCode: "IN" }],
    ["IN-MH", { stateCode: "IN-MH", stateName: "Maharashtra", countryCode: "IN" }],
    ["IN-RJ", { stateCode: "IN-RJ", stateName: "Rajasthan", countryCode: "IN" }],
    ["IN-GA", { stateCode: "IN-GA", stateName: "Goa", countryCode: "IN" }],
    ["IN-KA", { stateCode: "IN-KA", stateName: "Karnataka", countryCode: "IN" }],
    ["IN-DL", { stateCode: "IN-DL", stateName: "Delhi NCR", countryCode: "IN" }],
    // US & UK
    ["US-CA", { stateCode: "US-CA", stateName: "California", countryCode: "US" }],
    ["US-NY", { stateCode: "US-NY", stateName: "New York", countryCode: "US" }],
    ["GB-ENG", { stateCode: "GB-ENG", stateName: "England", countryCode: "GB" }],
  ]);

  private static cities: Map<string, GeoCity> = new Map([
    [
      "city_ahmedabad",
      {
        cityId: "city_ahmedabad",
        cityName: "Ahmedabad",
        stateCode: "IN-GJ",
        countryCode: "IN",
        latitude: 23.0225,
        longitude: 72.5714,
        timezone: "Asia/Kolkata",
        metroAreaPopulation: 8400000,
      },
    ],
    [
      "city_mumbai",
      {
        cityId: "city_mumbai",
        cityName: "Mumbai",
        stateCode: "IN-MH",
        countryCode: "IN",
        latitude: 19.076,
        longitude: 72.8777,
        timezone: "Asia/Kolkata",
        metroAreaPopulation: 21000000,
      },
    ],
    [
      "city_jaipur",
      {
        cityId: "city_jaipur",
        cityName: "Jaipur",
        stateCode: "IN-RJ",
        countryCode: "IN",
        latitude: 26.9124,
        longitude: 75.7873,
        timezone: "Asia/Kolkata",
        metroAreaPopulation: 4000000,
      },
    ],
    [
      "city_goa",
      {
        cityId: "city_goa",
        cityName: "Goa (Panaji & North Coast)",
        stateCode: "IN-GA",
        countryCode: "IN",
        latitude: 15.4989,
        longitude: 73.8278,
        timezone: "Asia/Kolkata",
        metroAreaPopulation: 1500000,
      },
    ],
    [
      "city_san_francisco",
      {
        cityId: "city_san_francisco",
        cityName: "San Francisco",
        stateCode: "US-CA",
        countryCode: "US",
        latitude: 37.7749,
        longitude: -122.4194,
        timezone: "America/Los_Angeles",
        metroAreaPopulation: 4700000,
      },
    ],
    [
      "city_london",
      {
        cityId: "city_london",
        cityName: "London",
        stateCode: "GB-ENG",
        countryCode: "GB",
        latitude: 51.5074,
        longitude: -0.1278,
        timezone: "Europe/London",
        metroAreaPopulation: 9000000,
      },
    ],
  ]);

  private static venues: Map<string, GeoVenue> = new Map([
    [
      "venue_motera_stadium",
      {
        venueId: "venue_motera_stadium",
        venueName: "Narendra Modi Stadium",
        cityId: "city_ahmedabad",
        latitude: 23.0917,
        longitude: 72.5975,
        capacity: 132000,
        venueType: "STADIUM",
      },
    ],
    [
      "venue_mahatma_mandir",
      {
        venueId: "venue_mahatma_mandir",
        venueName: "Mahatma Mandir Convention & Exhibition Centre",
        cityId: "city_ahmedabad",
        latitude: 23.2156,
        longitude: 72.6369,
        capacity: 15000,
        venueType: "CONVENTION_CENTER",
      },
    ],
    [
      "venue_jio_convention",
      {
        venueId: "venue_jio_convention",
        venueName: "Jio World Convention Centre, BKC",
        cityId: "city_mumbai",
        latitude: 19.0657,
        longitude: 72.8688,
        capacity: 18000,
        venueType: "CONVENTION_CENTER",
      },
    ],
    [
      "venue_wankhede_stadium",
      {
        venueId: "venue_wankhede_stadium",
        venueName: "Wankhede Cricket Stadium",
        cityId: "city_mumbai",
        latitude: 18.9389,
        longitude: 72.8258,
        capacity: 33100,
        venueType: "STADIUM",
      },
    ],
    [
      "venue_jecc_jaipur",
      {
        venueId: "venue_jecc_jaipur",
        venueName: "Jaipur Exhibition & Convention Centre (JECC)",
        cityId: "city_jaipur",
        latitude: 26.7725,
        longitude: 75.8569,
        capacity: 20000,
        venueType: "EXHIBITION_GROUND",
      },
    ],
    [
      "venue_goa_sp_mukherjee",
      {
        venueId: "venue_goa_sp_mukherjee",
        venueName: "Dr Shyama Prasad Mukherjee Stadium",
        cityId: "city_goa",
        latitude: 15.4589,
        longitude: 73.8344,
        capacity: 12000,
        venueType: "ARENA",
      },
    ],
    [
      "venue_moscone_center",
      {
        venueId: "venue_moscone_center",
        venueName: "The Moscone Center",
        cityId: "city_san_francisco",
        latitude: 37.7842,
        longitude: -122.4016,
        capacity: 45000,
        venueType: "CONVENTION_CENTER",
      },
    ],
  ]);

  /**
   * Calculates Haversine distance in kilometers between two geographic coordinates.
   */
  public static calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  /**
   * Evaluates whether a property is within the event venue's demand catchment area.
   */
  public static calculateHotelCatchment(params: {
    propertyId: string;
    propertyName: string;
    cityId: string;
    hotelLat: number;
    hotelLon: number;
    venueId: string;
  }): HotelCatchment {
    const venue = this.venues.get(params.venueId);
    if (!venue) {
      return {
        propertyId: params.propertyId,
        propertyName: params.propertyName,
        cityId: params.cityId,
        latitude: params.hotelLat,
        longitude: params.hotelLon,
        distanceKmToVenue: 999,
        estimatedTravelMinutes: 999,
        isWithinCatchment: false,
        catchmentRadiusKm: 20,
      };
    }

    const distKm = this.calculateDistanceKm(params.hotelLat, params.hotelLon, venue.latitude, venue.longitude);
    // Stadiums/Mega-festivals have 35km catchment, convention/exhibition centers have 28km, arenas/theaters have 18km
    const catchmentRadius =
      venue.venueType === "STADIUM"
        ? 35
        : venue.venueType === "CONVENTION_CENTER" || venue.venueType === "EXHIBITION_GROUND"
        ? 28
        : 18;
    const isWithin = distKm <= catchmentRadius;
    // Estimate transit speed: ~25 km/h in city traffic + 5 min buffer
    const travelMins = Math.round((distKm / 25) * 60 + 5);

    return {
      propertyId: params.propertyId,
      propertyName: params.propertyName,
      cityId: params.cityId,
      latitude: params.hotelLat,
      longitude: params.hotelLon,
      distanceKmToVenue: distKm,
      estimatedTravelMinutes: travelMins,
      isWithinCatchment: isWithin,
      catchmentRadiusKm: catchmentRadius,
    };
  }

  public static listCountries(): GeoCountry[] {
    return Array.from(this.countries.values());
  }

  public static listStates(countryCode?: string): GeoState[] {
    const all = Array.from(this.states.values());
    return countryCode ? all.filter((s) => s.countryCode === countryCode) : all;
  }

  public static listCities(stateCode?: string): GeoCity[] {
    const all = Array.from(this.cities.values());
    return stateCode ? all.filter((c) => c.stateCode === stateCode) : all;
  }

  public static getCity(cityId: string): GeoCity | undefined {
    return this.cities.get(cityId);
  }

  public static getVenue(venueId: string): GeoVenue | undefined {
    return this.venues.get(venueId);
  }

  public static listVenues(cityId?: string): GeoVenue[] {
    const all = Array.from(this.venues.values());
    return cityId ? all.filter((v) => v.cityId === cityId) : all;
  }
}
