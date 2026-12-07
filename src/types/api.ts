export interface ContactRequestPayload {
  name?: string;
  phone?: string;
  description?: string;
  email?: string;
  services?: string;
  estimatedCost?: string;
  notes?: string;
  firstName?: string;
  lastName?: string;
  contact?: boolean;
}

export interface EstimateEmailPayload {
  recipients: string[];
  subject: string;
  message: string;
  firstName: string;
  lastName: string;
  columns: string[];
  rows: Record<string, string | number>[];
  lang: string;
}

export interface ContactEmailPayload {
  recipients: string[];
  firstName: string;
  lastName: string;
  lang: string;
}

export interface BasicApiResponse {
  success?: boolean;
  message?: string;
}

export interface MastersQueryArgs {
  page?: number;
  limit?: number;
  search?: string;
  regionId?: string;
  cityId?: string;
  topRated?: boolean;
  availableNow?: boolean;
  sortBy?: 'relevance' | 'rating';
  /** Skill keys - masters with any of them match. */
  skills?: string[];
  minRating?: number;
  maxRating?: number;
  /** The price range only applies within one unit (per day or per m²). */
  priceUnit?: 'daily' | 'sqm';
  minPrice?: number;
  maxPrice?: number;
}

export interface BrigadesQueryArgs {
  page?: number;
  limit?: number;
  search?: string;
  regionId?: string;
  cityId?: string;
  topRated?: boolean;
  availableNow?: boolean;
  sortBy?: 'relevance' | 'rating' | 'members' | 'jobs';
  /** Skill keys - a brigade matches if any crew member has one. */
  skills?: string[];
  minRating?: number;
  maxRating?: number;
}

export interface TechniquesQueryArgs {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: 'newest' | 'rating';
}
