export type Licence = {
  licence_no: string;
  name: string;
  category: string;
  province: string;
  status: "ACTIVE" | "EXPIRED" | "SUSPENDED";
  issued_on: string;
  expires_on: string;
  district: string;
  lat: number;
  lng: number;
  price_usd: number;
  price_unit: string;
  vibes: string[];
  languages: string[];
  description: string;
  verified: boolean;
  route?: { from: string; mode: string; departures: string[]; duration_h: number; per: "person" | "vehicle"; capacity: number; pickup: string };
};

export type Attraction = {
  id: string;
  name: string;
  type: string;
  lat: number;
  lng: number;
  entry_fee_usd: number;
  vibes: string[];
  best_time: string;
  duration_h: number;
  note: string;
};

export type KEvent = {
  id: string;
  name: string;
  start: string;
  end: string;
  time: string;
  place: string;
  lat: number;
  lng: number;
  category: string;
  free: boolean;
  price_usd?: number;
};

export type Alert = {
  id: string;
  issuer: string;
  type: string;
  severity: string;
  area: string;
  start: string;
  end: string;
  advice: string;
  affects: string[];
};

export type CheckResult =
  | ({ found: true; checked_at: string } & Licence)
  | { found: false; query: string; status: "NOT_FOUND"; verified: false; checked_at: string };

export type SocialListing = { source: string; name: string; category: string; claimed_price_usd: number; note: string };

export type DemandGroup = { key: string; trips: number; visitors: number; share_of_visitors: number };
export type Demand =
  | { suppressed: true; reason: string }
  | {
      suppressed?: false;
      label: string;
      trips: number;
      planned_visitors: number;
      avg_budget_usd_per_person_day: number;
      avg_group_size: number;
      pass_uptake: number;
      traveller_type: DemandGroup[];
      origin: DemandGroup[];
      arrivals_by_date: DemandGroup[];
      interests: DemandGroup[];
    };

/** A place the traveller wants included. */
export type MustItem =
  | { k: "L"; id: string } // licensed business, by licence_no
  | { k: "A"; id: string } // public attraction, by id
  | { k: "O"; name: string }; // traveller's own place, not verified

export type TripInput = {
  from: string;
  start: string; // YYYY-MM-DD
  end: string;
  group: number;
  budget: number; // USD per person per day
  vibes: string[];
  must: MustItem[];
};

export type CommunityReview = { stars: number; text: string; real: boolean; at: string; photo?: string | null };
export type CommunityPlace = {
  id: string; name: string; kind: string; area: string; lat: number | null; lng: number | null; price_usd: number;
  gem: boolean; added_by: "traveller" | "business"; photo: string | null; description: string; vibes: string[];
  reviews: CommunityReview[]; rating: number | null; review_count: number; real_votes: number; not_real_votes: number; verified: false;
};
