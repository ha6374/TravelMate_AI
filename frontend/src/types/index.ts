export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string;
  role: string;
  is_active?: boolean;
  is_verified?: boolean;
  is_phone_verified?: boolean;
  avatar_url?: string;
  created_at?: string;
  preference?: UserPreference;
}

export interface UserPreference {
  travel_style: string;
  diet_preference: string;
  default_budget_level: string;
  language: string;
  theme: string;
  notifications_enabled: boolean;
  live_tracking_enabled: boolean;
}

export interface Activity {
  id?: number;
  trip_day_id?: number;
  title: string;
  description?: string;
  time_slot?: string;
  location_name?: string;
  latitude?: number;
  longitude?: number;
  estimated_cost?: number;
  booking_status?: string;
  category?: string;
  duration_hours?: number;
}

export interface TripDay {
  id?: number;
  day_number: number;
  date?: string;
  theme?: string;
  summary?: string;
  activities: Activity[];
}

export interface Trip {
  id: number;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  total_budget: number;
  budget_currency: string;
  party_type: string;
  group_size: number;
  notes?: string;
  status: string;
  cover_image_url?: string;
  ai_generated?: any;
  days: TripDay[];
}

export interface TripPlanRequest {
  destination: string;
  start_date: string;
  end_date: string;
  budget: number;
  budget_currency: string;
  party_type: 'solo' | 'group' | 'family' | 'couple';
  group_size: number;
  interests: string[];
  dietary: 'vegetarian' | 'vegan' | 'halal' | 'any';
  pace: 'relaxed' | 'moderate' | 'fast';
  notes?: string;
}

export interface ChatMessage {
  id?: number;
  conversation_id?: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  language?: string;
  metadata_json?: {
    tool_called?: string;
    category?: string;
    places_suggestions?: any[];
    emergency_contacts?: any[];
  };
  created_at?: string;
}

export interface Conversation {
  id: number;
  user_id?: number;
  title: string;
  language: string;
  context_type?: string;
  messages: ChatMessage[];
  created_at?: string;
  updated_at: string;
}

export interface PlaceItem {
  id: string;
  name: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  rating: number;
  user_ratings_total: number;
  price_level?: number;
  is_open: boolean;
  photos: string[];
  phone?: string;
  website?: string;
  distance_km: number;
  is_vegetarian: boolean;
  source: string;
}

export interface DiscoveryResponse {
  category: string;
  total_count: number;
  places: PlaceItem[];
  center_lat: number;
  center_lng: number;
  provider: string;
}

export interface CurrentWeather {
  temperature_c: number;
  feels_like_c: number;
  humidity_percent: number;
  wind_speed_kmh: number;
  condition: string;
  condition_code: number;
  is_day: boolean;
  uv_index: number;
  air_quality?: string;
}

export interface DailyForecast {
  date: string;
  day_name: string;
  temp_max_c: number;
  temp_min_c: number;
  precipitation_probability: number;
  rain_sum_mm: number;
  weather_description: string;
  icon_code: string;
}

export interface SevereAlert {
  headline: string;
  severity: string;
  description: string;
  effective: string;
  expires: string;
  recommended_action: string;
}

export interface WeatherData {
  destination: string;
  latitude: number;
  longitude: number;
  current: CurrentWeather;
  daily_forecast: DailyForecast[];
  alerts: SevereAlert[];
  ai_recommendations: string;
  packing_suggestions: string[];
}

export interface TransportOption {
  mode: 'flight' | 'train' | 'bus' | 'taxi' | 'public_transport' | 'drive';
  provider: string;
  route_name: string;
  departure_time: string;
  arrival_time: string;
  duration_str: string;
  duration_minutes: number;
  fare_estimated: number;
  fare_currency: string;
  distance_km: number;
  frequency: string;
  toll_estimate: number;
  carbon_kg: number;
  booking_reference_url?: string;
  highlights: string[];
}

export interface MultiModalRoute {
  title: string;
  total_duration_minutes: number;
  total_fare: number;
  legs: {
    step_number: number;
    mode: string;
    from_point: string;
    to_point: string;
    duration_minutes: number;
    fare: number;
    instructions: string;
  }[];
  recommended_reason: string;
}

export interface RouteComparison {
  origin: string;
  destination: string;
  distance_km: number;
  options: TransportOption[];
  multi_modal_routes: MultiModalRoute[];
  fastest_option: string;
  cheapest_option: string;
  recommended_option: string;
  toll_total_estimate: number;
  ai_route_advice: string;
}

export interface Expense {
  id?: number;
  trip_id?: number;
  category: string;
  amount: number;
  currency: string;
  description: string;
  date: string;
  payment_method: string;
  notes?: string;
}

export interface BudgetSummary {
  trip_id?: number;
  total_budget: number;
  total_spent: number;
  remaining_budget: number;
  currency: string;
  daily_average_spent: number;
  is_over_budget: boolean;
  status_alert: string;
  categories: {
    category: string;
    allocated: number;
    spent: number;
    percentage_used: number;
  }[];
  money_saving_suggestions: string[];
}

export interface EmergencyFacility {
  id: string;
  name: string;
  type: string;
  distance_km: number;
  address: string;
  phone: string;
  is_open_24x7: boolean;
  latitude: number;
  longitude: number;
}

export interface Helpline {
  name: string;
  number: string;
  description: string;
  category: string;
}

export interface SafetyHubData {
  user_location: { latitude: number; longitude: number };
  status: string;
  hospitals: EmergencyFacility[];
  police_stations: EmergencyFacility[];
  helplines: Helpline[];
  location_safety_score: number;
  safety_advisory: string;
  emergency_ai_guidance: string;
}

export interface ProactiveAlert {
  id: string;
  type: string;
  title: string;
  message: string;
  severity: string;
  timestamp: string;
  recommended_action?: string;
}

export interface ProactiveFeed {
  unread_count: number;
  alerts: ProactiveAlert[];
  suggested_departure_time?: string;
  itinerary_adjustment_suggestion?: string;
  daily_insight: string;
}

export interface PhotoJournal {
  id?: number;
  trip_id?: number;
  caption: string;
  image_url: string;
  location_name?: string;
  date_taken?: string;
  tags: string[];
}

export interface Review {
  id?: number;
  place_name: string;
  rating: number;
  comment?: string;
  photos: string[];
  created_at?: string;
}

export interface PostTripSummary {
  trip_id: number;
  title: string;
  destination: string;
  dates: string;
  total_spent: number;
  budget_adherence_percent: number;
  places_visited: {
    name: string;
    category: string;
    visit_date: string;
    rating_given?: number;
    highlights: string;
  }[];
  ai_travelogue: string;
  photo_count: number;
  reviews_count: number;
  future_trip_recommendations: {
    destination: string;
    reason: string;
    estimated_budget: string;
    ideal_duration: string;
  }[];
}
