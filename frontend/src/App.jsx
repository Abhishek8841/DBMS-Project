import { useState, useEffect } from 'react';
import LoginPage from './LoginPage';
import SearchForm from './SearchForm';
import AvailabilityGrid from './AvailabilityGrid';
import MyBookings from './MyBookings';
import AdminDashboard from './AdminDashboard';
import './App.css';

const API = 'http://localhost:3000';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [searchParams, setSearchParams] = useState(null);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [activeTab, setActiveTab] = useState('book');

  // Restore auth from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    setSearchResults([]);
    setSearchParams(null);
    setSelectedSlots([]);
    setActiveTab('book');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const handleSearch = async (formData) => {
    try {
      const params = new URLSearchParams({
        type_id: formData.type_id,
        min_capacity: formData.min_capacity,
        date: formData.date,
      });
      const res = await fetch(`${API}/rooms/availability?${params}`);
      const data = await res.json();
      setSearchResults(data);
      setSearchParams(formData);
      setSelectedSlots([]);
    } catch (err) {
      console.error('Search failed:', err);
      alert('Failed to fetch availability');
    }
  };

  const handleConfirmBooking = async () => {
    if (selectedSlots.length === 0) {
      alert('Please select at least one slot.');
      return;
    }

    const roomId = selectedSlots[0].room_id;
    const slotIds = selectedSlots.map((s) => s.slot_id);

    try {
      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          room_id: roomId,
          date: searchParams.date,
          slot_ids: slotIds,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Booking failed');
        return;
      }

      alert('Booking successful!');
      setSelectedSlots([]);

      // Re-fetch availability to update grid
      if (searchParams) {
        handleSearch(searchParams);
      }
    } catch (err) {
      console.error('Booking error:', err);
      alert('Booking failed');
    }
  };

  // If not logged in, show login page
  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  // Get summary for confirm button
  const selectedRoom =
    selectedSlots.length > 0
      ? searchResults.find((r) => r.room_id === selectedSlots[0].room_id)
      : null;

  return (
    <div className="app-container fade-in">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1>Campus Facility Booking</h1>
          <div className="user-info">
            <span>
              Welcome, <strong>{user.name}</strong> ({user.role})
            </span>
            <button className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'book' ? 'active' : ''}`}
          onClick={() => setActiveTab('book')}
        >
          Book Room
        </button>
        <button
          className={`tab-btn ${activeTab === 'my_bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('my_bookings')}
        >
          My Bookings
        </button>
        {user.role === 'ADMIN' && (
          <button
            className={`tab-btn ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin')}
          >
            Admin Dashboard
          </button>
        )}
      </nav>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'book' && (
          <div className="slide-in">
            <SearchForm onSearch={handleSearch} />

            {searchResults.length > 0 && (
              <>
                <AvailabilityGrid
                  data={searchResults}
                  selectedSlots={selectedSlots}
                  onSelectionChange={setSelectedSlots}
                />

                {selectedSlots.length > 0 && (
                  <div className="booking-summary">
                    <h3>Booking Summary</h3>
                    <p>
                      <strong>Room:</strong> {selectedRoom?.room_name}
                    </p>
                    <p>
                      <strong>Date:</strong> {searchParams?.date}
                    </p>
                    <p>
                      <strong>Slots selected:</strong> {selectedSlots.length}
                    </p>
                    <button
                      className="btn-confirm"
                      onClick={handleConfirmBooking}
                    >
                      CONFIRM BOOKING
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'my_bookings' && (
          <div className="slide-in">
            <MyBookings token={token} />
          </div>
        )}

        {activeTab === 'admin' && user.role === 'ADMIN' && (
          <div className="slide-in">
            <AdminDashboard token={token} />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
