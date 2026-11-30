import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Image,
  BookOpen,
  Star,
  Plus,
  Trash2,
  Sparkles,
  MapPin,
  Calendar,
  AlertCircle,
  ArrowRight,
  Compass,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { PostTripSummary, PhotoJournal, Review, Trip } from '../types';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';

export const AfterTravelPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTripId = searchParams.get('trip_id');
  const parsedTripId = rawTripId ? Number(rawTripId) : NaN;
  const selectedTripId = Number.isInteger(parsedTripId) && parsedTripId > 0 ? parsedTripId : null;

  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripsLoaded, setTripsLoaded] = useState(false);
  const [summary, setSummary] = useState<PostTripSummary | null>(null);
  const [photos, setPhotos] = useState<PhotoJournal[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [tripError, setTripError] = useState<string | null>(null);

  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoLocation, setNewPhotoLocation] = useState('');

  const [reviewPlace, setReviewPlace] = useState('');
  const [reviewRating, setReviewRating] = useState(5.0);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    let cancelled = false;
    setSummary(null);
    setPhotos([]);
    setTripError(null);
    setTripsLoaded(false);

    const loadInitial = async () => {
      try {
        const [tripList, reviewList] = await Promise.all([
          api.getTrips(),
          api.getReviews().catch(() => [] as Review[]),
        ]);
        if (cancelled) return;
        setTrips(Array.isArray(tripList) ? tripList : []);
        setReviews(Array.isArray(reviewList) ? reviewList : []);
      } catch (e: any) {
        if (cancelled) return;
        setTrips([]);
        const detail = e?.response?.data?.detail || 'Could not load your trips.';
        addToast({
          type: 'error',
          title: 'Trips Load Failed',
          message: detail,
        });
      } finally {
        if (!cancelled) {
          setTripsLoaded(true);
        }
      }
    };

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!tripsLoaded) return;

    if (selectedTripId === null) {
      setSummary(null);
      setPhotos([]);
      setTripError(null);
      return;
    }

    const ownedTrip = trips.find((t) => t.id === selectedTripId);
    if (!ownedTrip) {
      setSummary(null);
      setPhotos([]);
      setTripError(
        'This trip was not found in your account or you do not have permission to view it.'
      );
      return;
    }

    loadTripAfterTravelData(selectedTripId);
  }, [selectedTripId, tripsLoaded, trips]);

  const loadTripAfterTravelData = async (tripId: number) => {
    setIsLoading(true);
    setTripError(null);
    try {
      const [sum, photoList] = await Promise.all([
        api.getTripSummary(tripId),
        api.getPhotos(tripId),
      ]);
      setSummary(sum);
      setPhotos(photoList);
    } catch (e: any) {
      setSummary(null);
      setPhotos([]);
      const status = e?.response?.status;
      if (status === 403) {
        const msg = 'Access denied (403): You are not authorized to view this trip.';
        setTripError(msg);
        addToast({ type: 'error', title: 'Unauthorized Trip', message: msg });
      } else if (status === 404) {
        const msg = 'Trip not found (404): This trip may have been deleted.';
        setTripError(msg);
        addToast({ type: 'error', title: 'Trip Not Found', message: msg });
      } else {
        const msg = e?.response?.data?.detail || 'Could not load after-travel summary.';
        setTripError(msg);
        addToast({ type: 'error', title: 'Load Failed', message: msg });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectTrip = (tripId: number | null) => {
    if (tripId === null) {
      setSearchParams({});
    } else {
      setSearchParams({ trip_id: String(tripId) });
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoCaption || !newPhotoUrl || selectedTripId === null) return;

    try {
      const added = await api.addPhoto({
        trip_id: selectedTripId,
        caption: newPhotoCaption,
        image_url: newPhotoUrl,
        location_name: newPhotoLocation,
        tags: ['memory', 'exploration'],
      });

      setPhotos((prev) => [added, ...prev]);
      setNewPhotoCaption('');
      setNewPhotoUrl('');
      setNewPhotoLocation('');
      setShowPhotoModal(false);
      addToast({
        type: 'success',
        title: 'Photo Added to Journal',
        message: "Your photo has been saved to this trip journal.",
      });
    } catch (e: any) {
      const status = e?.response?.status;
      addToast({
        type: 'error',
        title: status === 403 ? 'Unauthorized' : 'Upload Failed',
        message: e?.response?.data?.detail || 'Please try again.',
      });
    }
  };

  const handleDeletePhoto = async (id: number) => {
    try {
      await api.deletePhoto(id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      addToast({
        type: 'info',
        title: 'Photo Removed',
        message: 'Removed from memory gallery.',
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: e?.response?.data?.detail || 'Could not remove photo.',
      });
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewPlace || !reviewComment) return;

    try {
      const added = await api.addReview({
        place_name: reviewPlace,
        rating: reviewRating,
        comment: reviewComment,
        photos: [],
      });

      setReviews((prev) => [added, ...prev]);
      setReviewPlace('');
      setReviewComment('');
      addToast({
        type: 'success',
        title: 'Review Published',
        message: 'Your review was submitted successfully.',
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Submission Failed',
        message: e?.response?.data?.detail || 'Please try again.',
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header & Trip Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-brand-teal text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>After Travel & Memory Journal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            Post-Trip Summary, Photos & Reviews
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Recorded trip expenses, personal photos, and traveler-submitted reviews.
          </p>
        </div>

        {trips.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto">
            <label htmlFor="after-travel-trip-select" className="text-xs font-bold text-brand-muted dark:text-dark-muted shrink-0">
              Trip:
            </label>
            <select
              id="after-travel-trip-select"
              value={selectedTripId ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                handleSelectTrip(val ? Number(val) : null);
              }}
              className="w-full sm:w-auto px-3 py-2 min-h-[40px] text-xs font-bold tm-input cursor-pointer"
            >
              <option value="">-- Select a Trip --</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.destination})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Trip Error State */}
      {tripError && (
        <div
          role="alert"
          className="p-5 sm:p-6 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 space-y-3"
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
            <span>Unable to Load Trip Summary</span>
          </div>
          <p className="text-xs">{tripError}</p>
          <button
            type="button"
            onClick={() => handleSelectTrip(null)}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Select One of Your Trips
          </button>
        </div>
      )}

      {/* Selection Screen when no trip is selected */}
      {!tripError && selectedTripId === null && (
        <div className="p-5 sm:p-8 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-5">
          <div className="flex items-start gap-2.5">
            <Compass className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-extrabold text-brand-text dark:text-dark-text">
                Select a Trip for Your After-Travel Summary
              </h2>
              <p className="text-xs text-brand-muted dark:text-dark-muted">
                Choose a saved trip to view recorded expenses, budget comparison, and photos.
              </p>
            </div>
          </div>

          {!tripsLoaded ? (
            <p className="text-xs text-brand-muted dark:text-dark-muted">Loading your trips...</p>
          ) : trips.length === 0 ? (
            <div className="p-8 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-dashed border-brand-border dark:border-dark-border text-center space-y-3">
              <Calendar className="w-8 h-8 text-brand-muted dark:text-dark-muted mx-auto" />
              <h3 className="font-bold text-sm text-brand-text dark:text-dark-text">No Saved Trips Yet</h3>
              <p className="text-xs text-brand-muted dark:text-dark-muted max-w-md mx-auto">
                Create and save a trip in the AI Trip Planner to unlock post-trip travelogues and photo journals.
              </p>
              <Link
                to="/planner"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-blue-700 text-white text-xs font-bold"
              >
                <span>Plan a Trip</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {trips.map((trip) => (
                <button
                  key={trip.id}
                  type="button"
                  onClick={() => handleSelectTrip(trip.id)}
                  className="text-left p-5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-brand-teal transition-colors space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-brand-teal">
                      {trip.status}
                    </span>
                    <span className="text-xs font-bold text-brand-blue dark:text-blue-400">
                      Open Summary →
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-brand-text dark:text-dark-text">{trip.title}</h3>
                  <p className="text-xs text-brand-muted dark:text-dark-muted">
                    {trip.destination} • {trip.start_date} to {trip.end_date}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Trip Summary Content */}
      {selectedTripId !== null && !tripError && (
        <>
          {isLoading && (
            <div className="p-8 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-center text-xs text-brand-muted dark:text-dark-muted">
              Loading post-trip dossier...
            </div>
          )}

          {summary && (
            <div className="p-5 sm:p-8 rounded-2xl bg-brand-navy text-white border border-dark-border space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs uppercase tracking-wider font-extrabold text-brand-teal flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Recorded Expense Summary</span>
                  </span>
                  <h2 className="text-2xl font-extrabold">{summary.title}</h2>
                  <p className="text-xs text-slate-300">
                    {summary.destination} • Dates: {summary.dates}
                  </p>
                </div>

                <div className="sm:text-right">
                  <span className="text-xs text-slate-300 block">
                    {summary.excluded_currency_expense_count > 0
                      ? 'Recorded Spending (Trip Currency Only)'
                      : 'Total Recorded Spending'}
                  </span>
                  <span className="text-2xl font-extrabold text-brand-teal">
                    {summary.budget_currency} {summary.total_spent.toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-300 block mt-2">Budget Used</span>
                  <span className="text-lg font-bold text-white">
                    {summary.budget_adherence_percent != null ? `${summary.budget_adherence_percent}%` : 'Unavailable'}
                  </span>
                  {summary.excluded_currency_expense_count > 0 && (
                    <span className="text-xs text-amber-200 block mt-1">
                      {summary.excluded_currency_expense_count} expense(s) in other currencies excluded.
                    </span>
                  )}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed pt-3 border-t border-white/15 italic">
                "{summary.ai_travelogue}"
              </p>
            </div>
          )}

          {summary && (
            <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
              <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-blue dark:text-blue-400" />
                <span>Recorded Visited Places</span>
              </h3>

              {summary.places_visited && summary.places_visited.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {summary.places_visited.map((p, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-brand-text dark:text-dark-text text-sm">
                          {p.name}
                        </span>
                        {p.rating_given && (
                          <span className="text-amber-500 font-bold shrink-0">★ {p.rating_given}</span>
                        )}
                      </div>
                      <span className="text-[11px] text-teal-700 dark:text-brand-teal font-semibold block">
                        {p.category} • Visited {p.visit_date}
                      </span>
                      <p className="text-xs text-brand-muted dark:text-dark-muted leading-snug">
                        {p.highlights}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-brand-muted dark:text-dark-muted">No visited-place records are available for this trip yet.</p>
              )}
            </div>
          )}

          {/* Photo Journal Gallery */}
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Image className="w-5 h-5 text-brand-blue dark:text-blue-400" />
                <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text">
                  Trip Photo Journal & Memories ({photos.length})
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowPhotoModal(true)}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Memory Photo</span>
              </button>
            </div>

            {photos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group rounded-2xl overflow-hidden bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border relative flex flex-col justify-between"
                  >
                    <div className="relative h-48 w-full overflow-hidden">
                      <img
                        src={photo.image_url}
                        alt={photo.caption}
                        className="w-full h-full object-cover"
                      />
                      {photo.id && (
                        <button
                          type="button"
                          aria-label={`Remove ${photo.caption}`}
                          onClick={() => handleDeletePhoto(photo.id!)}
                          className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-brand-navy/80 text-white hover:text-red-400 transition-colors cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="p-4 space-y-1">
                      <h4 className="font-bold text-xs text-brand-text dark:text-dark-text">
                        {photo.caption}
                      </h4>
                      <p className="text-[11px] text-brand-muted dark:text-dark-muted flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-red-500" /> {photo.location_name}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-brand-muted dark:text-dark-muted py-4 text-center">
                No memory photos added for this trip yet. Click "Add Memory Photo" to save your moments.
              </p>
            )}
          </div>

          {/* Future Trip Recommendations */}
          {summary?.future_trip_recommendations && summary.future_trip_recommendations.length > 0 && (
            <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
              <div className="space-y-1">
                <span className="text-xs font-bold text-brand-blue dark:text-blue-400 uppercase tracking-wider block">
                  Next Chapter
                </span>
                <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text">
                  Future Trip Recommendations
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {summary.future_trip_recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-2 text-xs flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-bold text-teal-700 dark:text-brand-teal uppercase">
                        {rec.ideal_duration}
                      </span>
                      <h4 className="font-bold text-sm text-brand-text dark:text-dark-text">
                        {rec.destination}
                      </h4>
                      <p className="text-[11px] text-brand-muted dark:text-dark-muted mt-1 leading-snug">
                        {rec.reason}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-brand-border dark:border-dark-border flex items-center justify-between font-bold">
                      <span className="text-brand-text dark:text-dark-text">Est. {rec.estimated_budget}</span>
                      <Link
                        to={`/planner?destination=${encodeURIComponent(rec.destination)}`}
                        className="text-brand-blue dark:text-blue-400 hover:underline"
                      >
                        Plan Next →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Reviews and Ratings Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
          <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-current" />
            <span>Your Saved Place Reviews</span>
          </h3>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            These reviews are associated with your account and are not linked to the selected trip.
          </p>

          {reviews.length > 0 ? (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-brand-text dark:text-dark-text">
                      {rev.place_name}
                    </span>
                    <span className="text-amber-500 font-bold shrink-0">★ {rev.rating}</span>
                  </div>
                  <p className="text-brand-muted dark:text-dark-muted text-xs leading-relaxed">
                    "{rev.comment}"
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-brand-muted dark:text-dark-muted">
              No reviews submitted yet. Share a review on the right!
            </p>
          )}
        </div>

        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
          <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text">
            Write a Place Review
          </h3>

          <form onSubmit={handleAddReview} className="space-y-3">
            <input
              type="text"
              aria-label="Place name"
              required
              value={reviewPlace}
              onChange={(e) => setReviewPlace(e.target.value)}
              placeholder="Place name (e.g. Amber Fort)"
              className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input"
            />
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="review-rating-select" className="font-bold text-brand-muted dark:text-dark-muted">Rating:</label>
              <select
                id="review-rating-select"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="px-3 py-2 min-h-[38px] text-xs tm-input cursor-pointer"
              >
                <option value="5.0">★ 5.0 (Exceptional)</option>
                <option value="4.0">★ 4.0 (Very Good)</option>
                <option value="3.0">★ 3.0 (Average)</option>
              </select>
            </div>
            <textarea
              aria-label="Review comment"
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share authentic tips for future travelers..."
              className="w-full px-3.5 py-2.5 text-xs tm-input"
            />
            <button
              type="submit"
              className="w-full py-2.5 min-h-[42px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Post Review
            </button>
          </form>
        </div>
      </div>

      {/* Add Photo Modal */}
      {showPhotoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-photo-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-brand-navy/60 backdrop-blur-xs"
        >
          <div className="bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border p-5 sm:p-6 rounded-2xl max-w-md w-full space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 id="add-photo-modal-title" className="font-extrabold text-base text-brand-text dark:text-dark-text">
                Add Photo to Memory Journal
              </h3>
              <button
                type="button"
                aria-label="Close photo modal"
                onClick={() => setShowPhotoModal(false)}
                className="p-1.5 rounded-lg text-brand-muted hover:text-brand-text dark:text-dark-muted dark:hover:text-dark-text cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPhoto} className="space-y-3">
              <input
                type="text"
                aria-label="Photo caption"
                required
                value={newPhotoCaption}
                onChange={(e) => setNewPhotoCaption(e.target.value)}
                placeholder="Caption (e.g. Sunset at Nahargarh Fort)"
                className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input"
              />
              <input
                type="url"
                aria-label="Photo URL"
                required
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Image URL (Unsplash or direct image link)"
                className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input"
              />
              <input
                type="text"
                aria-label="Photo location"
                value={newPhotoLocation}
                onChange={(e) => setNewPhotoLocation(e.target.value)}
                placeholder="Location (e.g. Jaipur, Rajasthan)"
                className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 min-h-[40px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
                >
                  Add Memory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
