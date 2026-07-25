/**
 * Client for Facebook Marketplace's unofficial web GraphQL endpoint.
 *
 * Facebook does not publish a public Marketplace API. This client issues the
 * same GraphQL requests the facebook.com web client makes. Persisted query
 * doc_ids rotate over time, so both are overridable via environment
 * variables without a code change:
 *
 *   FB_MARKETPLACE_SEARCH_DOC_ID  - MarketplaceSearchContentContainerQuery
 *   FB_MARKETPLACE_ITEM_DOC_ID    - MarketplacePDPContainerQuery
 *   FB_COOKIE                     - optional facebook.com cookie header for
 *                                   authenticated requests (some regions and
 *                                   listings are login-walled)
 */
const GRAPHQL_URL = "https://www.facebook.com/api/graphql/";
const DEFAULT_SEARCH_DOC_ID = "7897271487009937";
const DEFAULT_ITEM_DOC_ID = "7616889011758848";
const BROWSER_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    Accept: "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Content-Type": "application/x-www-form-urlencoded",
    Origin: "https://www.facebook.com",
    Referer: "https://www.facebook.com/marketplace/",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-origin",
    "X-FB-Friendly-Name": "MarketplaceSearchContentContainerQuery",
};
export class MarketplaceError extends Error {
}
function docId(envVar, fallback) {
    const v = process.env[envVar]?.trim();
    return v && /^\d+$/.test(v) ? v : fallback;
}
async function graphql(friendlyName, variables, doc) {
    const body = new URLSearchParams({
        av: "0",
        __a: "1",
        __comet_req: "15",
        fb_api_caller_class: "RelayModern",
        fb_api_req_friendly_name: friendlyName,
        variables: JSON.stringify(variables),
        server_timestamps: "true",
        doc_id: doc,
    });
    const headers = {
        ...BROWSER_HEADERS,
        "X-FB-Friendly-Name": friendlyName,
    };
    const cookie = process.env.FB_COOKIE?.trim();
    if (cookie) {
        headers.Cookie = cookie;
    }
    let response;
    try {
        response = await fetch(GRAPHQL_URL, { method: "POST", headers, body });
    }
    catch (err) {
        throw new MarketplaceError(`Network error reaching facebook.com: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (!response.ok) {
        throw new MarketplaceError(`Facebook returned HTTP ${response.status}. Facebook may be rate-limiting or blocking this IP; ` +
            `setting FB_COOKIE to a logged-in facebook.com cookie often helps.`);
    }
    const text = await response.text();
    // Facebook prefixes some responses with "for (;;);" and may return multiple
    // newline-delimited JSON objects; the first line carries the data.
    const cleaned = text.replace(/^for \(;;\);/, "");
    const firstLine = cleaned.split("\n")[0];
    let json;
    try {
        json = JSON.parse(firstLine);
    }
    catch {
        throw new MarketplaceError("Facebook returned a non-JSON response (usually a login wall or bot check). " +
            "Try setting FB_COOKIE, or the persisted-query doc_id may have rotated — " +
            "override it with FB_MARKETPLACE_SEARCH_DOC_ID / FB_MARKETPLACE_ITEM_DOC_ID.");
    }
    if (json.errors?.length) {
        const summary = json.errors
            .map((e) => e.summary ?? e.message ?? "unknown error")
            .join("; ");
        throw new MarketplaceError(`Facebook GraphQL error: ${summary}`);
    }
    return json.data;
}
function firstString(...values) {
    for (const v of values) {
        if (typeof v === "string" && v.length > 0)
            return v;
    }
    return null;
}
function parseListingNode(node) {
    const listing = node?.listing ?? node;
    const id = firstString(listing?.id);
    if (!id)
        return null;
    const price = listing?.listing_price ?? listing?.formatted_price;
    return {
        id,
        title: firstString(listing?.marketplace_listing_title, listing?.custom_title, listing?.title) ?? "(untitled)",
        price: firstString(price?.formatted_amount, price?.text, listing?.formatted_price?.text),
        currency: firstString(price?.currency),
        location: firstString(listing?.location?.reverse_geocode?.city_page?.display_name, listing?.location?.reverse_geocode?.city, listing?.location_text?.text),
        imageUrl: firstString(listing?.primary_listing_photo?.image?.uri, listing?.primary_listing_photo?.listing_image?.uri),
        url: `https://www.facebook.com/marketplace/item/${id}/`,
        isSold: Boolean(listing?.is_sold),
        deliveryTypes: Array.isArray(listing?.delivery_types) ? listing.delivery_types : [],
    };
}
export async function searchListings(params) {
    const variables = {
        buyLocation: { latitude: params.latitude, longitude: params.longitude },
        contextual_data: null,
        count: params.count,
        cursor: params.cursor ?? null,
        params: {
            bqf: { callsite: "COMMERCE_MKTPLACE_WWW", query: params.query },
            browse_request_params: {
                commerce_enable_local_pickup: true,
                commerce_enable_shipping: true,
                commerce_search_and_rp_available: true,
                commerce_search_and_rp_category_id: [],
                commerce_search_and_rp_condition: null,
                commerce_search_and_rp_ctime_days: params.daysSinceListed ?? null,
                commerce_search_sort_by: params.sortBy && params.sortBy !== "best_match" ? params.sortBy.toUpperCase() : null,
                filter_location_latitude: params.latitude,
                filter_location_longitude: params.longitude,
                filter_price_lower_bound: params.minPrice != null ? Math.round(params.minPrice * 100) : 0,
                filter_price_upper_bound: params.maxPrice != null ? Math.round(params.maxPrice * 100) : 214748364700,
                filter_radius_km: params.radiusKm,
            },
            custom_request_params: {
                browse_context: null,
                contextual_filters: [],
                referral_code: null,
                saved_search_strid: null,
                search_vertical: "C2C",
                seo_url: null,
                surface: "SEARCH",
                virtual_contextual_filters: [],
            },
        },
        savedSearchID: null,
        savedSearchQuery: params.query,
        scale: 1,
        shouldIncludePopularSearches: false,
        topicPageParams: { location_id: null, url: null },
    };
    const data = await graphql("MarketplaceSearchContentContainerQuery", variables, docId("FB_MARKETPLACE_SEARCH_DOC_ID", DEFAULT_SEARCH_DOC_ID));
    const feed = data?.marketplace_search?.feed_units;
    const edges = Array.isArray(feed?.edges) ? feed.edges : [];
    const listings = edges
        .map((edge) => parseListingNode(edge?.node))
        .filter((l) => l !== null);
    if (listings.length === 0 && edges.length === 0 && !data?.marketplace_search) {
        throw new MarketplaceError("Facebook responded but without marketplace results. The search doc_id has likely rotated; " +
            "override it with FB_MARKETPLACE_SEARCH_DOC_ID, or set FB_COOKIE if the response was a login wall.");
    }
    const pageInfo = feed?.page_info;
    return {
        listings,
        nextCursor: pageInfo?.has_next_page ? (pageInfo.end_cursor ?? null) : null,
    };
}
export async function getListing(listingId) {
    const variables = {
        targetId: listingId,
        referralCode: null,
        referralStoryType: null,
        trackingParams: null,
    };
    const data = await graphql("MarketplacePDPContainerQuery", variables, docId("FB_MARKETPLACE_ITEM_DOC_ID", DEFAULT_ITEM_DOC_ID));
    const target = data?.viewer?.marketplace_product_details_page?.target ?? data?.node;
    const summary = parseListingNode(target);
    if (!summary) {
        throw new MarketplaceError(`No listing details returned for id ${listingId}. The listing may be deleted or login-walled ` +
            "(set FB_COOKIE), or the item doc_id has rotated (override FB_MARKETPLACE_ITEM_DOC_ID).");
    }
    const photos = Array.isArray(target?.listing_photos) ? target.listing_photos : [];
    const creationTime = typeof target?.creation_time === "number" ? new Date(target.creation_time * 1000).toISOString() : null;
    return {
        ...summary,
        description: firstString(target?.redacted_description?.text, target?.description?.text),
        creationTime,
        condition: firstString(target?.condition, ...(Array.isArray(target?.attribute_data)
            ? target.attribute_data
                .filter((a) => a?.attribute_name === "Condition")
                .map((a) => a?.value)
            : [])),
        category: firstString(target?.marketplace_listing_category_name),
        sellerName: firstString(target?.marketplace_listing_seller?.name, target?.story?.actors?.[0]?.name),
        photoUrls: photos
            .map((p) => firstString(p?.image?.uri, p?.listing_image?.uri))
            .filter((u) => u !== null),
    };
}
/** Extract a numeric listing id from a raw id or a marketplace item URL. */
export function normalizeListingId(input) {
    const trimmed = input.trim();
    const urlMatch = trimmed.match(/marketplace\/item\/(\d+)/);
    if (urlMatch)
        return urlMatch[1];
    const idMatch = trimmed.match(/^\d+$/);
    if (idMatch)
        return trimmed;
    throw new MarketplaceError(`"${input}" is not a listing id or marketplace item URL (expected digits or a facebook.com/marketplace/item/<id> URL).`);
}
