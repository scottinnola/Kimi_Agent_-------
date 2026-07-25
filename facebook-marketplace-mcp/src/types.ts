export interface SearchParams {
  query: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  minPrice?: number;
  maxPrice?: number;
  daysSinceListed?: number;
  sortBy?: "best_match" | "price_ascend" | "price_descend" | "creation_time_descend" | "distance_ascend";
  count: number;
  cursor?: string;
}

export interface ListingSummary {
  id: string;
  title: string;
  price: string | null;
  currency: string | null;
  location: string | null;
  imageUrl: string | null;
  url: string;
  isSold: boolean;
  deliveryTypes: string[];
}

export interface SearchResult {
  listings: ListingSummary[];
  nextCursor: string | null;
}

export interface ListingDetails extends ListingSummary {
  description: string | null;
  creationTime: string | null;
  condition: string | null;
  category: string | null;
  sellerName: string | null;
  photoUrls: string[];
}
