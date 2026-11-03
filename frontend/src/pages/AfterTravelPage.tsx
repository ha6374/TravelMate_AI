import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Image,
  BookOpen,
  Star,
  Plus,
  Trash2,
  Sparkles,
  MapPin,
  Calendar,
  Share2,
  Download,
  CheckCircle2,
  Compass
} from 'lucide-react';
import { api } from '../services/api';
import { PostTripSummary, PhotoJournal, Review } from '../types';
import { useUIStore } from '../store/uiStore';

export const AfterTravelPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tripIdParam = Number(searchParams.get('trip_id')) || 1;
  const { addToast } = useUIStore();

  const [summary, setSummary] = useState<PostTripSummary | null>(null);
  const [photos, setPhotos] = useState<PhotoJournal[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // New Photo Modal Form
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoLocation, setNewPhotoLocation] = useState('');

  // New Review Form
  const [reviewPlace, setReviewPlace] = useState('');
  const [reviewRating, setReviewRating] = useState(5.0);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    loadAfterTravelData();
  }, [tripIdParam]);

  const loadAfterTravelData = async () => {
    setIsLoading(true);
    try {
      const [sum, photoList, reviewList] = await Promise.all([
        api.getTripSummary(tripIdParam),
        api.getPhotos(tripIdParam),
        api.getReviews(),
      ]);
      setSummary(sum);
      setPhotos(photoList);
      setReviews(reviewList);
    } catch (e) {
      console.warn('Could not load after-travel data', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoCaption || !newPhotoUrl) return;

    try {
      const added = await api.addPhoto({
        trip_id: tripIdParam,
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
        message: 'Your memory has been archived into your travelogue.',
      });
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Upload Failed',
        message: 'Please try again.',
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
    } catch (e) {
      console.warn('Delete photo error', e);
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
        message: 'Your verified rating and recommendation was submitted!',
      });
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Submission Failed',
        message: 'Please try again.',
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 text-xs font-bold mb-2">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Module 11 — After Travel & Memory Journal</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
          Post-Trip Dossier, Photos & AI Travelogue
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Synthesized AI travel summaries, expense audit reports, memory galleries, verified ratings, and future travel recommendations.
        </p>
      </div>

      {/* AI Travelogue Hero Banner (Feature 106) */}
      {summary && (
        <div className="p-8 rounded-3xl bg-gradient-to-r from-navy-900 via-blue-950 to-navy-900 text-white shadow-xl border border-navy-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs uppercase tracking-wider font-extrabold text-teal-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 animate-pulse" />
                <span>AI Travelogue & Memory Story</span>
              </span>
              <h2 className="text-2xl font-extrabold">{summary.title}</h2>
              <p className="text-xs text-slate-300">
                {summary.destination} • Dates: {summary.dates}
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-400 block">Budget Adherence</span>
              <span className="text-2xl font-extrabold text-teal-400">
                {summary.budget_adherence_percent}%
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal pt-2 border-t border-slate-800 italic">
            "{summary.ai_travelogue}"
          </p>
        </div>
      )}

      {/* Visited Places History (Feature 103) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-2">
          <MapPin className="w-4 h-4 text-blue-600" />
          <span>Visited Places Chronicle</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {summary?.places_visited?.map((p, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy-900 dark:text-white text-sm">
                  {p.name}
                </span>
                {p.rating_given && (
                  <span className="text-amber-500 font-bold">★ {p.rating_given}</span>
                )}
              </div>
              <span className="text-[10px] text-teal-600 font-semibold block">
                {p.category} • Visited {p.visit_date}
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                {p.highlights}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Photo Journal Gallery (Feature 104) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image className="w-5 h-5 text-purple-600" />
            <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
              Trip Photo Journal & Memories ({photos.length})
            </h3>
          </div>

          <button
            onClick={() => setShowPhotoModal(true)}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Memory Photo</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group rounded-3xl overflow-hidden bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 relative flex flex-col justify-between"
            >
              <div className="relative h-48 w-full overflow-hidden">
                <img
                  src={photo.image_url}
                  alt={photo.caption}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {photo.id && (
                  <button
                    onClick={() => handleDeletePhoto(photo.id!)}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-navy-900/70 text-slate-300 hover:text-red-400 backdrop-blur transition-colors"
                    title="Remove"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="p-4 space-y-1">
                <h5 className="font-bold text-xs text-navy-900 dark:text-white">
                  {photo.caption}
                </h5>
                <p className="text-[10px] text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-red-500" /> {photo.location_name}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reviews and Ratings Section (Feature 105) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Reviews List (Left) */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-current" />
            <span>Traveler Reviews & Verified Ratings</span>
          </h3>

          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-navy-900 dark:text-white">
                    {rev.place_name}
                  </span>
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <span>★ {rev.rating}</span>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                  "{rev.comment}"
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Review (Right) */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
            Write a Place Review
          </h3>

          <form onSubmit={handleAddReview} className="space-y-3">
            <input
              type="text"
              required
              value={reviewPlace}
              onChange={(e) => setReviewPlace(e.target.value)}
              placeholder="Place name (e.g. Amber Fort)"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
            />
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-500">Rating:</span>
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none cursor-pointer"
              >
                <option value="5.0">★ 5.0 (Exceptional)</option>
                <option value="4.0">★ 4.0 (Very Good)</option>
                <option value="3.0">★ 3.0 (Average)</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share authentic tips for future travelers..."
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md transition-all"
            >
              Post Review
            </button>
          </form>
        </div>
      </div>

      {/* Future Trip Recommendations (Feature 107) */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-blue-50/70 to-teal-50/70 dark:from-navy-900 dark:to-navy-900 border border-blue-200 dark:border-blue-900 space-y-4">
        <div className="space-y-1">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
            Feature 107 — Next Chapter
          </span>
          <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
            AI Future Trip Recommendations Based on Your Travel Style
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {summary?.future_trip_recommendations?.map((rec, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-white dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase">
                  {rec.ideal_duration}
                </span>
                <h4 className="font-bold text-sm text-navy-900 dark:text-white">
                  {rec.destination}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {rec.reason}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between font-bold">
                <span className="text-slate-600 dark:text-slate-300">Est. {rec.estimated_budget}</span>
                <span className="text-blue-600 dark:text-blue-400">Plan Next →</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
              Add Photo to Memory Journal
            </h3>
            <form onSubmit={handleAddPhoto} className="space-y-3">
              <input
                type="text"
                required
                value={newPhotoCaption}
                onChange={(e) => setNewPhotoCaption(e.target.value)}
                placeholder="Caption (e.g. Sunset at Nahargarh Fort)"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
              />
              <input
                type="url"
                required
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Image URL (Unsplash or direct image link)"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
              />
              <input
                type="text"
                value={newPhotoLocation}
                onChange={(e) => setNewPhotoLocation(e.target.value)}
                placeholder="Location (e.g. Jaipur, Rajasthan)"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-md"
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
