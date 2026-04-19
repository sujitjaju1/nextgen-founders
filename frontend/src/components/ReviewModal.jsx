import { useState } from 'react'
import { X, Star, Send } from 'lucide-react'
import api from '../api/axios'
import toast from 'react-hot-toast'

export default function ReviewModal({ doctor, appointment, isOpen, onClose, onReviewSubmitted }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [hoveredRating, setHoveredRating] = useState(0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (rating === 0) {
      toast.error('Please select a rating')
      return
    }

    if (!comment.trim()) {
      toast.error('Please enter a comment')
      return
    }

    setLoading(true)
    try {
      await api.post('/reviews', {
        doctor_id: doctor.id,
        appointment_id: appointment?.id || null,
        rating: rating,
        comment: comment.trim(),
      })

      toast.success('Review submitted successfully!')
      setRating(0)
      setComment('')
      onClose()
      
      if (onReviewSubmitted) {
        onReviewSubmitted()
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit review')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-lg bg-[var(--background-island)] border border-[var(--border)] rounded-[2rem] p-8 shadow-2xl">
        
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-black text-[var(--text-main)]">Rate & Review</h2>
            <p className="text-xs font-bold text-[var(--text-muted)] mt-1 uppercase tracking-wider">Share your experience</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[var(--background-primary)] rounded-xl transition-colors"
          >
            <X size={20} className="text-[var(--text-muted)]" />
          </button>
        </div>

        {/* Doctor Info */}
        <div className="mb-8 p-4 rounded-xl bg-[var(--background-primary)]/50 border border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[var(--text-accent)] to-cyan-500 flex items-center justify-center text-white font-black text-lg">
              {doctor.name?.charAt(0) || 'D'}
            </div>
            <div>
              <p className="font-bold text-sm">{doctor.name || 'Dr. Unknown'}</p>
              <p className="text-xs text-[var(--text-muted)]">{doctor.specialization || 'Specialist'}</p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Rating Stars */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3 block">
              Your Rating
            </label>
            <div className="flex gap-3 justify-center py-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    size={40}
                    className={`${
                      star <= (hoveredRating || rating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-gray-400'
                    } transition-colors`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-center text-sm font-bold text-[var(--text-accent)] mt-2">
                {rating === 5 && 'Excellent!'}
                {rating === 4 && 'Very Good!'}
                {rating === 3 && 'Good'}
                {rating === 2 && 'Fair'}
                {rating === 1 && 'Poor'}
              </p>
            )}
          </div>

          {/* Comment */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3 block">
              Your Comment
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell other patients about your experience..."
              className="w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--background-primary)] text-[var(--text-main)] placeholder-[var(--text-muted)] focus:border-[var(--text-accent)] focus:outline-none transition-colors resize-none h-32"
            />
            <p className="text-xs text-[var(--text-muted)] mt-2">
              {comment.length}/500 characters
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-main)] font-bold hover:bg-[var(--background-primary)] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || rating === 0 || !comment.trim()}
              className="flex-1 px-4 py-3 rounded-xl bg-[var(--text-accent)] text-white font-bold hover:scale-105 transition-transform disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
            >
              <Send size={16} />
              Submit Review
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
