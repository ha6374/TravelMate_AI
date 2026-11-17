import axios from 'axios';
import {
  User,
  Trip,
  TripPlanRequest,
  DiscoveryResponse,
  WeatherData,
  RouteComparison,
  BudgetSummary,
  Expense,
  SafetyHubData,
  ProactiveFeed,
  PostTripSummary,
  PhotoJournal,
  Review
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('travelmate_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('travelmate_token');
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login?session_expired=1';
        }
      }
    }
    return Promise.reject(error);
  }
);

export const api = {
  // Auth (Module 9)
  async login(identifier: string, password: string, rememberMe = false) {
    const res = await apiClient.post('/auth/login', {
      identifier,
      password,
      remember_me: rememberMe
    });
    return res.data;
  },

  async register(payload: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
    confirm_password?: string;
    accept_terms?: boolean;
  }) {
    const res = await apiClient.post('/auth/register', payload);
    return res.data;
  },

  async verifyEmail(token: string) {
    const res = await apiClient.get('/auth/verify-email', { params: { token } });
    return res.data;
  },

  async resendVerification(email: string) {
    const res = await apiClient.post('/auth/resend-verification', { email });
    return res.data;
  },

  async forgotPasswordEmail(email: string) {
    const res = await apiClient.post('/auth/forgot-password/email', { email });
    return res.data;
  },

  async resetPasswordEmail(payload: { token: string; new_password: string; confirm_password: string }) {
    const res = await apiClient.post('/auth/reset-password/email', payload);
    return res.data;
  },

  async forgotPasswordMobile(phone: string) {
    const res = await apiClient.post('/auth/forgot-password/mobile', { phone });
    return res.data;
  },

  async verifyOTP(payload: { phone: string; otp: string }) {
    const res = await apiClient.post('/auth/verify-otp', payload);
    return res.data;
  },

  async resetPasswordMobile(payload: { phone: string; reset_token: string; new_password: string; confirm_password: string }) {
    const res = await apiClient.post('/auth/reset-password/mobile', payload);
    return res.data;
  },

  async logout() {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      // Ignored if session already gone
    } finally {
      localStorage.removeItem('travelmate_token');
    }
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },

  // Users & Dashboard
  async getDashboard() {
    const res = await apiClient.get('/users/dashboard');
    return res.data;
  },
  async updatePreferences(pref: any) {
    const res = await apiClient.put('/users/preferences', pref);
    return res.data;
  },

  // Trips (Module 1 & 2)
  async getDestinationRecommendations(budget?: number, tag?: string, query?: string) {
    const res = await apiClient.get('/trips/destinations/recommendations', {
      params: { budget, tag, query }
    });
    return res.data;
  },
  async generateTripPlan(req: TripPlanRequest) {
    const res = await apiClient.post('/trips/generate', req);
    return res.data;
  },
  async modifyTripPlan(currentPlan: any, instruction: string) {
    const res = await apiClient.post('/trips/modify', { current_plan: currentPlan, instruction });
    return res.data;
  },
  async saveTrip(tripData: any): Promise<Trip> {
    const res = await apiClient.post('/trips/save', tripData);
    return res.data;
  },
  async getTrips(): Promise<Trip[]> {
    const res = await apiClient.get('/trips');
    return res.data;
  },
  async getTrip(id: number): Promise<Trip> {
    const res = await apiClient.get(`/trips/${id}`);
    return res.data;
  },
  async deleteTrip(id: number) {
    const res = await apiClient.delete(`/trips/${id}`);
    return res.data;
  },

  // Chat & Voice (Module 3)
  async getConversations() {
    const res = await apiClient.get('/chat/conversations');
    return res.data;
  },
  async createConversation(title?: string, language?: string) {
    const res = await apiClient.post('/chat/conversations', { title, language });
    return res.data;
  },
  async sendMessage(conversationId: number, content: string, language = 'en', coords?: { lat: number; lng: number }) {
    const res = await apiClient.post(`/chat/conversations/${conversationId}/messages`, {
      content,
      language,
      latitude: coords?.lat,
      longitude: coords?.lng
    });
    return res.data;
  },

  // Nearby Discovery (Module 4)
  async searchNearby(params: {
    latitude: number;
    longitude: number;
    category: string;
    radius_meters?: number;
    min_rating?: number;
    price_level?: number;
    open_now?: boolean;
    keyword?: string;
  }): Promise<DiscoveryResponse> {
    const res = await apiClient.post('/discovery/nearby', params);
    return res.data;
  },
  async getSavedPlaces() {
    const res = await apiClient.get('/discovery/saved-places');
    return res.data;
  },
  async savePlace(place: any) {
    const res = await apiClient.post('/discovery/saved-places', place);
    return res.data;
  },
  async deleteSavedPlace(id: number) {
    const res = await apiClient.delete(`/discovery/saved-places/${id}`);
    return res.data;
  },

  // Weather (Module 5)
  async getWeatherForecast(destination?: string, lat?: number, lng?: number): Promise<WeatherData> {
    const res = await apiClient.get('/weather/forecast', {
      params: { destination, latitude: lat, longitude: lng }
    });
    return res.data;
  },
  async compareWeather(destA: string, destB: string) {
    const res = await apiClient.get('/weather/compare', {
      params: { destination_a: destA, destination_b: destB }
    });
    return res.data;
  },

  // Route Intelligence (Module 6)
  async compareRoutes(origin: string, destination: string): Promise<RouteComparison> {
    const res = await apiClient.get('/routes/compare', {
      params: { origin, destination }
    });
    return res.data;
  },

  // Budget & Expenses (Module 7)
  async getBudgetSummary(tripId?: number): Promise<BudgetSummary> {
    const res = await apiClient.get('/budget/summary', { params: { trip_id: tripId } });
    return res.data;
  },
  async getExpenses(tripId?: number): Promise<Expense[]> {
    const res = await apiClient.get('/budget/expenses', { params: { trip_id: tripId } });
    return res.data;
  },
  async createExpense(expense: Expense): Promise<Expense> {
    const res = await apiClient.post('/budget/expenses', expense);
    return res.data;
  },
  async updateExpense(id: number, expense: Partial<Expense>): Promise<Expense> {
    const res = await apiClient.put(`/budget/expenses/${id}`, expense);
    return res.data;
  },
  async deleteExpense(id: number) {
    const res = await apiClient.delete(`/budget/expenses/${id}`);
    return res.data;
  },

  // Safety & SOS (Module 8)
  async getSafetyHub(lat = 28.6139, lng = 77.2090): Promise<SafetyHubData> {
    const res = await apiClient.get('/safety/hub', { params: { latitude: lat, longitude: lng } });
    return res.data;
  },
  async triggerSOS(lat: number, lng: number, message?: string) {
    const res = await apiClient.post('/safety/sos', { latitude: lat, longitude: lng, message });
    return res.data;
  },
  async shareLocation(lat: number, lng: number) {
    const res = await apiClient.post('/safety/share-location', { latitude: lat, longitude: lng });
    return res.data;
  },
  async getEmergencyContacts() {
    const res = await apiClient.get('/safety/contacts');
    return res.data;
  },
  async addEmergencyContact(contact: any) {
    const res = await apiClient.post('/safety/contacts', contact);
    return res.data;
  },
  async deleteEmergencyContact(id: number) {
    const res = await apiClient.delete(`/safety/contacts/${id}`);
    return res.data;
  },

  // Proactive AI (Module 10)
  async getProactiveFeed(destination = 'Jaipur'): Promise<ProactiveFeed> {
    const res = await apiClient.get('/proactive/feed', { params: { destination } });
    return res.data;
  },

  // After Travel (Module 11)
  async getTripSummary(tripId: number): Promise<PostTripSummary> {
    const res = await apiClient.get(`/after-travel/summary/${tripId}`);
    return res.data;
  },
  async getPhotos(tripId?: number): Promise<PhotoJournal[]> {
    const res = await apiClient.get('/after-travel/photos', { params: { trip_id: tripId } });
    return res.data;
  },
  async addPhoto(photo: PhotoJournal): Promise<PhotoJournal> {
    const res = await apiClient.post('/after-travel/photos', photo);
    return res.data;
  },
  async deletePhoto(id: number) {
    const res = await apiClient.delete(`/after-travel/photos/${id}`);
    return res.data;
  },
  async getReviews(): Promise<Review[]> {
    const res = await apiClient.get('/after-travel/reviews');
    return res.data;
  },
  async addReview(review: Review): Promise<Review> {
    const res = await apiClient.post('/after-travel/reviews', review);
    return res.data;
  },

  // Health & Dynamic Key Updates
  async getHealth() {
    const res = await apiClient.get('/health');
    return res.data;
  },
  async updateApiKeys(keys: { google_maps_api_key?: string; gemini_api_key?: string }) {
    const res = await apiClient.post('/health/update-keys', keys);
    return res.data;
  }
};
