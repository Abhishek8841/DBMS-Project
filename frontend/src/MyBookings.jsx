import { useState, useEffect } from 'react';

const API = 'http://localhost:3000';

function MyBookings({ token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/my-bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch bookings');
      setBookings(data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [token]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      const res = await fetch(`${API}/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cancel failed');
      alert('Booking cancelled successfully');
      fetchBookings();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="loading">Loading bookings...</div>;
  if (error) return <div className="error-msg">{error}</div>;

  return (
    <div className="my-bookings-container">
      <h2>My Bookings</h2>
      {bookings.length === 0 ? (
        <p className="no-data">No bookings found.</p>
      ) : (
        <div className="bookings-grid">
          {bookings.map((booking) => (
            <div key={booking.booking_id} className="booking-card">
              <div className="booking-card-header">
                <h3>{booking.room_name}</h3>
                <span
                  className={`status-badge ${
                    booking.status === 'CONFIRMED' ? 'confirmed' : 'cancelled'
                  }`}
                >
                  {booking.status}
                </span>
              </div>
              <p className="booking-date">
                📅 {new Date(booking.booking_date).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
              <div className="booking-slots">
                {booking.slots.map((slot, idx) => (
                  <span key={idx} className="slot-badge">
                    {slot.start_time} – {slot.end_time}
                  </span>
                ))}
              </div>
              {booking.status === 'CONFIRMED' && (
                <button
                  className="btn-cancel"
                  onClick={() => handleCancel(booking.booking_id)}
                >
                  Cancel Booking
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyBookings;
