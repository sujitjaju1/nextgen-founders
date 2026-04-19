import { useState, useEffect } from 'react'
import { Star, MessageSquare, Plus, Loader2, AlertCircle } from 'lucide-react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import ReviewModal from '../components/ReviewModal'

export default function Ratings() {
  const [myReviews, setMyReviews] = useState([])
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [isDarkMode, setIsDarkMode] = useState(false)

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'))
    const observer = new MutationObserver(() => {
      setIsDarkMode(document.documentElement.classList.contains('dark'))
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [reviewsRes, doctorsRes] = await Promise.all([
        api.get('/reviews/my-reviews'),
        api.get('/doctor/list'),
      ])
      setMyReviews(reviewsRes.data || [])
      setDoctors(doctorsRes.data || [])
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenReview = (doctor) => {
    setSelectedDoctor(doctor)
    setIsModalOpen(true)
  }

  const handleReviewSubmitted = () => {
    loadData()
  }

  const getAverageRating = (doctorId) => {
    const doctorReviews = myReviews.filter(r => r.doctor_id === doctorId)
    if (doctorReviews.length === 0) return null
    const avg = doctorReviews.reduce((sum, r) => sum + r.rating, 0) / doctorReviews.length
    return avg.toFixed(1)
  }

  if (loading) {
    return (
      <div className="pt-28 min-h-screen px-4 pb-12 bg-[var(--background-primary)] text-[var(--text-main)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-[var(--text-accent)] animate-spin" />
          <p className="text-sm font-bold">Loading reviews...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="pt-28 min-h-screen px-4 pb-12 bg-[var(--background-primary)] text-[var(--text-main)]">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-black mb-2">My Reviews & Ratings</h1>
          <p className="text-[var(--text-muted)] text-lg">Share your healthcare experience with the community</p>
        </div>

        {/* My Reviews Section */}
        {myReviews.length > 0 && (
          <div className="mb-16">
            <h2 className="text-2xl font-black mb-6 flex items-center gap-2">
              <MessageSquare size={24} />
              Reviews I've Given ({myReviews.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myReviews.map((review) => {
                const doctor = doctors.find(d => d.id === review.doctor_id)
                return (
                  <div
                    key={review.id}
                    className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--background-island)] hover:border-[var(--text-accent)] transition-all"
                  >
                    {doctor && (
                      <div className="mb-4">
                        <p className="font-bold text-lg">{doctor.name}</p>
                        <p className="text-sm text-[var(--text-muted)]">{doctor.specialization}</p>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={16}
                            className={i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-400'}
                          />
                        ))}
                      </div>
                      <span className="text-sm font-bold text-amber-400">{review.rating}/5</span>
                    </div>
                    
                    <p className="text-sm text-[var(--text-main)]/80 mb-3">{review.comment}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(review.created_at).toLocaleDateString()}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {myReviews.length === 0 && (
          <div className="mb-16 p-8 rounded-2xl border border-[var(--border)] border-dashed flex flex-col items-center justify-center bg-[var(--background-island)]/50">
            <MessageSquare size={40} className="text-[var(--text-muted)] mb-3 opacity-50" />
            <p className="text-[var(--text-muted)] text-center">You haven't written any reviews yet</p>
          </div>
        )}

        {/* Leave Review Section */}
        <div>
          <h2 className="text-2xl font-black mb-6 flex items-center gap-2">
            <Plus size={24} />
            Leave a Review
          </h2>

          {doctors.length === 0 ? (
            <div className="p-8 rounded-2xl border border-[var(--border)] flex flex-col items-center justify-center bg-[var(--background-island)]">
              <AlertCircle size={40} className="text-[var(--text-muted)] mb-3 opacity-50" />
              <p className="text-[var(--text-muted)] text-center">No doctors available to review</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {doctors.map((doctor) => {
                const myRating = getAverageRating(doctor.id)
                return (
                  <div
                    key={doctor.id}
                    className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--background-island)] hover:border-[var(--text-accent)] transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="font-bold text-lg">{doctor.name}</p>
                        <p className="text-sm text-[var(--text-muted)]">{doctor.specialization}</p>
                      </div>
                      <div className="text-right">
                        <div className="flex gap-0.5 justify-end mb-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              size={14}
                              className={i < Math.round(doctor.average_rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-400'}
                            />
                          ))}
                        </div>
                        <p className="text-xs font-bold text-amber-400">{doctor.average_rating.toFixed(1)}</p>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] mb-4">{doctor.total_reviews} reviews</p>

                    {myRating ? (
                      <div className="mb-4 p-3 rounded-lg bg-[var(--text-accent)]/10 border border-[var(--text-accent)]">
                        <p className="text-xs font-bold text-[var(--text-accent)] mb-1">Your Rating</p>
                        <div className="flex items-center gap-2">
                          <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                size={12}
                                className={i < Number(myRating) ? 'fill-amber-400 text-amber-400' : 'text-gray-400'}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-bold">{myRating}/5</span>
                        </div>
                      </div>
                    ) : null}

                    <button
                      onClick={() => handleOpenReview(doctor)}
                      className="w-full py-2 px-3 rounded-lg bg-[var(--text-accent)] text-white text-sm font-bold hover:scale-105 transition-transform"
                    >
                      {myRating ? 'Update Review' : 'Leave Review'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {selectedDoctor && (
        <ReviewModal
          doctor={selectedDoctor}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onReviewSubmitted={handleReviewSubmitted}
        />
      )}
    </div>
  )
}
