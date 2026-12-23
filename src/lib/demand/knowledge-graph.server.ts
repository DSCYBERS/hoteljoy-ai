/**
 * AI HOTEL OS — DEMAND INTELLIGENCE 3.0 TRAVEL KNOWLEDGE GRAPH
 * Interconnects Events, Venues, Cities, Hotel Properties, Stay Dates, Audience Segments, and Recommendations.
 */

import { EventRegistryService } from "./event-registry.server";
import { GeoEngine } from "./geo-engine.server";
import { RevenueRecommenderService } from "./revenue-recommender.server";

export type GraphNodeType =
  | "EVENT"
  | "VENUE"
  | "CITY"
  | "HOTEL"
  | "STAY_DATE"
  | "AUDIENCE_SEGMENT"
  | "RECOMMENDATION";

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  details?: Record<string, any>;
}

export interface GraphEdge {
  sourceId: string;
  targetId: string;
  relationship: string;
  weight?: number;
}

export interface TravelKnowledgeGraphSnapshot {
  nodes: GraphNode[];
  edges: GraphEdge[];
  generatedAt: string;
}

export class KnowledgeGraphService {
  /**
   * Constructs the complete knowledge graph for a hotel property and its market.
   */
  public static buildKnowledgeGraph(params: {
    propertyId: string;
    propertyName: string;
    cityId: string;
    hotelLat: number;
    hotelLon: number;
  }): TravelKnowledgeGraphSnapshot {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const addedNodeIds = new Set<string>();

    const addNode = (node: GraphNode) => {
      if (!addedNodeIds.has(node.id)) {
        nodes.push(node);
        addedNodeIds.add(node.id);
      }
    };

    // 1. Hotel Node
    addNode({
      id: params.propertyId,
      type: "HOTEL",
      label: params.propertyName,
      details: { latitude: params.hotelLat, longitude: params.hotelLon },
    });

    // 2. City Node
    const city = GeoEngine.getCity(params.cityId);
    if (city) {
      addNode({
        id: city.cityId,
        type: "CITY",
        label: `${city.cityName} (${city.stateCode})`,
        details: { timezone: city.timezone, population: city.metroAreaPopulation },
      });

      edges.push({
        sourceId: params.propertyId,
        targetId: city.cityId,
        relationship: "LOCATED_IN",
      });
    }

    // 3. Events, Venues & Segments
    const events = EventRegistryService.listEvents({ cityId: params.cityId });

    for (const ev of events) {
      // Event Node
      addNode({
        id: ev.eventId,
        type: "EVENT",
        label: ev.canonicalTitle,
        details: {
          category: ev.normalizedCategory,
          attendance: ev.attendanceCount,
          dates: `${ev.startDateTime.slice(0, 10)} to ${ev.endDateTime.slice(0, 10)}`,
        },
      });

      // Venue Node
      const venue = GeoEngine.getVenue(ev.venueId);
      if (venue) {
        addNode({
          id: venue.venueId,
          type: "VENUE",
          label: venue.venueName,
          details: { capacity: venue.capacity, type: venue.venueType },
        });

        edges.push({
          sourceId: ev.eventId,
          targetId: venue.venueId,
          relationship: "HOSTED_AT",
        });

        edges.push({
          sourceId: venue.venueId,
          targetId: params.cityId,
          relationship: "LOCATED_IN",
        });

        // Catchment Edge: Venue -> Hotel
        const catchment = GeoEngine.calculateHotelCatchment({
          propertyId: params.propertyId,
          propertyName: params.propertyName,
          cityId: params.cityId,
          hotelLat: params.hotelLat,
          hotelLon: params.hotelLon,
          venueId: venue.venueId,
        });

        if (catchment.isWithinCatchment) {
          const normalizedWeight = Math.max(
            0.05,
            Math.min(1.0, Number((1 - (catchment.distanceKmToVenue / catchment.catchmentRadiusKm) * 0.8).toFixed(2)))
          );
          edges.push({
            sourceId: venue.venueId,
            targetId: params.propertyId,
            relationship: "AFFECTS_CATCHMENT",
            weight: normalizedWeight,
          });
        }
      }

      // Audience Segment Nodes & Edges
      for (const hyp of ev.audienceHypotheses) {
        const segId = `seg_${hyp.segment}`;
        addNode({
          id: segId,
          type: "AUDIENCE_SEGMENT",
          label: hyp.segment.replace(/_/g, " "),
          details: {
            stayPropensityPct: hyp.stayPropensityPct,
            alos: hyp.averageLengthOfStayDays,
          },
        });

        edges.push({
          sourceId: ev.eventId,
          targetId: segId,
          relationship: "DRAWS_AUDIENCE",
          weight: hyp.expectedSharePct / 100,
        });
      }

      // Stay Date Nodes
      const startDate = new Date(ev.startDateTime);
      const endDate = new Date(ev.endDateTime);
      const cur = new Date(startDate);
      while (cur <= endDate) {
        const dateStr = cur.toISOString().slice(0, 10);
        const dateNodeId = `date_${dateStr}`;
        addNode({
          id: dateNodeId,
          type: "STAY_DATE",
          label: dateStr,
        });

        edges.push({
          sourceId: ev.eventId,
          targetId: dateNodeId,
          relationship: "INFLUENCES_STAY_DATE",
        });

        edges.push({
          sourceId: params.propertyId,
          targetId: dateNodeId,
          relationship: "HAS_INVENTORY_FOR",
        });

        cur.setDate(cur.getDate() + 1);
      }
    }

    // 4. Recommendations
    const recs = RevenueRecommenderService.listRecommendations(params.propertyId);
    for (const rec of recs) {
      addNode({
        id: rec.recommendationId,
        type: "RECOMMENDATION",
        label: rec.title,
        details: {
          action: rec.actionType,
          status: rec.status,
          gainCents: rec.estimatedRevenueGainCents,
        },
      });

      edges.push({
        sourceId: `date_${rec.stayDate}`,
        targetId: rec.recommendationId,
        relationship: "TRIGGERS_ACTION",
      });

      edges.push({
        sourceId: params.propertyId,
        targetId: rec.recommendationId,
        relationship: "GOVERNS_ACTION",
      });
    }

    return {
      nodes,
      edges,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Traverses knowledge graph to find immediate neighbors of an event.
   */
  public static getEventNeighbors(eventId: string, propertyId: string): {
    event: GraphNode | undefined;
    venue: GraphNode | undefined;
    audiences: GraphNode[];
    affectedDates: GraphNode[];
  } {
    const graph = this.buildKnowledgeGraph({
      propertyId,
      propertyName: "Horizon Grand Heritage Hotel",
      cityId: "city_ahmedabad",
      hotelLat: 23.0300,
      hotelLon: 72.5800,
    });

    const event = graph.nodes.find((n) => n.id === eventId);
    const connectedEdges = graph.edges.filter((e) => e.sourceId === eventId);
    const targetIds = new Set(connectedEdges.map((e) => e.targetId));

    const venue = graph.nodes.find((n) => targetIds.has(n.id) && n.type === "VENUE");
    const audiences = graph.nodes.filter((n) => targetIds.has(n.id) && n.type === "AUDIENCE_SEGMENT");
    const affectedDates = graph.nodes.filter((n) => targetIds.has(n.id) && n.type === "STAY_DATE");

    return { event, venue, audiences, affectedDates };
  }
}
