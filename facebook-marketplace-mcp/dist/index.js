#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { MarketplaceError, getListing, normalizeListingId, searchListings } from "./client.js";
import { knownCities, lookupCity } from "./cities.js";
const server = new McpServer({
    name: "facebook-marketplace",
    version: "0.1.0",
});
function errorResult(err) {
    const message = err instanceof MarketplaceError
        ? err.message
        : `Unexpected error: ${err instanceof Error ? err.message : String(err)}`;
    return { content: [{ type: "text", text: message }], isError: true };
}
function jsonResult(value) {
    return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}
server.registerTool("search_marketplace", {
    title: "Search Facebook Marketplace",
    description: "Search Facebook Marketplace listings around a location. Provide either `city` " +
        "(a known city name — see the list_known_cities tool) or explicit `latitude`/`longitude`. " +
        "Returns listing summaries with id, title, price, location, image, and URL, plus a " +
        "`nextCursor` for pagination.",
    inputSchema: {
        query: z.string().min(1).describe("Search terms, e.g. 'road bike' or 'mid century dresser'"),
        city: z
            .string()
            .optional()
            .describe("City name to search near (alternative to latitude/longitude)"),
        latitude: z.number().min(-90).max(90).optional().describe("Latitude of the search center"),
        longitude: z.number().min(-180).max(180).optional().describe("Longitude of the search center"),
        radiusKm: z.number().min(1).max(500).default(65).describe("Search radius in kilometers"),
        minPrice: z.number().min(0).optional().describe("Minimum price in the local currency"),
        maxPrice: z.number().min(0).optional().describe("Maximum price in the local currency"),
        daysSinceListed: z
            .number()
            .int()
            .min(1)
            .optional()
            .describe("Only include listings created within this many days"),
        sortBy: z
            .enum(["best_match", "price_ascend", "price_descend", "creation_time_descend", "distance_ascend"])
            .default("best_match")
            .describe("Sort order for results"),
        count: z.number().int().min(1).max(50).default(24).describe("Number of results to return"),
        cursor: z.string().optional().describe("Pagination cursor from a previous search's nextCursor"),
    },
}, async (args) => {
    try {
        let latitude = args.latitude;
        let longitude = args.longitude;
        if ((latitude == null || longitude == null) && args.city) {
            const loc = lookupCity(args.city);
            if (!loc) {
                return errorResult(new MarketplaceError(`Unknown city "${args.city}". Use list_known_cities for supported names, ` +
                    "or pass latitude/longitude directly."));
            }
            latitude = loc.latitude;
            longitude = loc.longitude;
        }
        if (latitude == null || longitude == null) {
            return errorResult(new MarketplaceError("Provide either `city` or both `latitude` and `longitude`."));
        }
        const result = await searchListings({
            query: args.query,
            latitude,
            longitude,
            radiusKm: args.radiusKm,
            minPrice: args.minPrice,
            maxPrice: args.maxPrice,
            daysSinceListed: args.daysSinceListed,
            sortBy: args.sortBy,
            count: args.count,
            cursor: args.cursor,
        });
        return jsonResult(result);
    }
    catch (err) {
        return errorResult(err);
    }
});
server.registerTool("get_listing", {
    title: "Get Marketplace listing details",
    description: "Fetch full details for one Facebook Marketplace listing: description, photos, condition, " +
        "category, seller name, and creation time. Accepts a numeric listing id or a " +
        "facebook.com/marketplace/item/... URL.",
    inputSchema: {
        listing: z
            .string()
            .min(1)
            .describe("Listing id (digits) or marketplace item URL"),
    },
}, async (args) => {
    try {
        const id = normalizeListingId(args.listing);
        return jsonResult(await getListing(id));
    }
    catch (err) {
        return errorResult(err);
    }
});
server.registerTool("list_known_cities", {
    title: "List known city names",
    description: "List the city names the search_marketplace tool resolves to coordinates. Any other " +
        "location can be searched by passing latitude/longitude directly.",
    inputSchema: {},
}, async () => jsonResult({ cities: knownCities() }));
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("facebook-marketplace MCP server running on stdio");
}
main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
