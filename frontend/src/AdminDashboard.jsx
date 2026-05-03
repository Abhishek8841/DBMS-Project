import { useState, useEffect } from 'react';

const API = 'http://localhost:3000';

function AdminDashboard({ token }) {
  const [activeTab, setActiveTab] = useState('stats');

  return (
    <div className="admin-dashboard">
      <h2>Admin Dashboard</h2>
      <div className="admin-tabs">
        <button
          className={`admin-tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          Analytics
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          Bookings
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'rooms' ? 'active' : ''}`}
          onClick={() => setActiveTab('rooms')}
        >
          Manage Rooms
        </button>
      </div>

      {activeTab === 'stats' && <StatsTab token={token} />}
      {activeTab === 'bookings' && <BookingsTab token={token} />}
      {activeTab === 'rooms' && <RoomsTab token={token} />}
    </div>
  );
}

// ============================================
// ANALYTICS TAB
// ============================================
function StatsTab({ token }) {
  const [stats, setStats] = useState({ rooms: [], slots: [], days: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API}/admin/stats/rooms`, { headers }).then((r) => r.json()),
      fetch(`${API}/admin/stats/slots`, { headers }).then((r) => r.json()),
      fetch(`${API}/admin/stats/days`, { headers }).then((r) => r.json()),
    ])
      .then(([rooms, slots, days]) => {
        setStats({ rooms, slots, days });
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [token]);

  if (loading) return <div className="loading">Loading analytics...</div>;

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <h3>🏆 Most Popular Rooms</h3>
        <ul className="stat-list">
          {stats.rooms.map((r, i) => (
            <li key={i} className="stat-item">
              <span className="stat-rank">#{i + 1}</span>
              <span className="stat-name">{r.name}</span>
              <span className="stat-count">{r.total_bookings} bookings</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="stat-card">
        <h3>⏰ Peak Time Slots</h3>
        <ul className="stat-list">
          {stats.slots.slice(0, 5).map((s, i) => (
            <li key={i} className="stat-item">
              <span className="stat-rank">#{i + 1}</span>
              <span className="stat-name">
                {s.start_time} – {s.end_time}
              </span>
              <span className="stat-count">{s.usage_count} uses</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="stat-card">
        <h3>📊 Bookings Per Day</h3>
        <ul className="stat-list">
          {stats.days.map((d, i) => (
            <li key={i} className="stat-item">
              <span className="stat-name">
                {new Date(d.booking_date).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
              <span className="stat-count">{d.total} bookings</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ============================================
// BOOKINGS TAB
// ============================================
function BookingsTab({ token }) {
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/bookings/date/${date}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setBookings(data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div className="admin-bookings">
      <div className="date-filter">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button className="btn-search" onClick={fetchBookings}>
          Trawl Date
        </button>
      </div>

      {loading && <div className="loading">Loading...</div>}

      {!loading && bookings.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>User</th>
              <th>Room</th>
              <th>Time</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td>{b.id}</td>
                <td>{b.user_name}</td>
                <td>{b.room_name}</td>
                <td>
                  <div className="slot-badges-row">
                    {b.slots.map((s, i) => (
                      <span key={i} className="slot-badge">
                        {s.start_time}–{s.end_time}
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <span
                    className={`status-badge ${
                      b.status === 'CONFIRMED' ? 'confirmed' : 'cancelled'
                    }`}
                  >
                    {b.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!loading && bookings.length === 0 && (
        <p className="no-data">No bookings found for this date. Click "Trawl Date" to search.</p>
      )}
    </div>
  );
}

// ============================================
// MANAGE ROOMS TAB
// ============================================
function RoomsTab({ token }) {
  const [subTab, setSubTab] = useState('add');
  const [roomTypes, setRoomTypes] = useState([]);
  const [rooms, setRooms] = useState([]);

  // Form state
  const [newName, setNewName] = useState('');
  const [newTypeId, setNewTypeId] = useState('');
  const [newCapacity, setNewCapacity] = useState(30);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch(`${API}/room_types`)
      .then((r) => r.json())
      .then((data) => {
        setRoomTypes(data);
        if (data.length > 0) setNewTypeId(data[0].id);
      });
    fetchRooms();
  }, []);

  const fetchRooms = () => {
    fetch(`${API}/rooms`)
      .then((r) => r.json())
      .then((data) => setRooms(data));
  };

  const handleAddRoom = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const res = await fetch(`${API}/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName,
          room_type_id: parseInt(newTypeId),
          capacity: parseInt(newCapacity),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(`Error: ${data.error}`);
        return;
      }
      setMessage(`Room "${newName}" created successfully!`);
      setNewName('');
      setNewCapacity(30);
      fetchRooms();
    } catch (err) {
      setMessage('Error creating room');
    }
  };

  const handleDeleteRoom = async (roomId, roomName) => {
    if (!window.confirm(`Deactivate room "${roomName}"? Historical bookings will be preserved.`))
      return;
    try {
      const res = await fetch(`${API}/rooms/${roomId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert(`Room "${roomName}" deactivated.`);
        fetchRooms();
      }
    } catch (err) {
      alert('Error deleting room');
    }
  };

  return (
    <div className="rooms-management">
      <div className="sub-tabs">
        <button
          className={`sub-tab-btn ${subTab === 'add' ? 'active' : ''}`}
          onClick={() => setSubTab('add')}
        >
          Add Room
        </button>
        <button
          className={`sub-tab-btn ${subTab === 'delete' ? 'active' : ''}`}
          onClick={() => setSubTab('delete')}
        >
          Delete Room
        </button>
      </div>

      {subTab === 'add' && (
        <div className="add-room-form">
          {message && (
            <div
              className={`form-message ${
                message.startsWith('Error') ? 'error' : 'success'
              }`}
            >
              {message}
            </div>
          )}
          <form onSubmit={handleAddRoom}>
            <div className="form-group">
              <label htmlFor="new-room-name">Room Name</label>
              <input
                id="new-room-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., LT-501"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="new-room-type">Room Type</label>
              <select
                id="new-room-type"
                value={newTypeId}
                onChange={(e) => setNewTypeId(e.target.value)}
              >
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.type_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="new-room-capacity">Capacity</label>
              <input
                id="new-room-capacity"
                type="number"
                min="1"
                value={newCapacity}
                onChange={(e) => setNewCapacity(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-confirm">
              Create Room
            </button>
          </form>
        </div>
      )}

      {subTab === 'delete' && (
        <div className="delete-room-list">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Capacity</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room.id}>
                  <td>{room.id}</td>
                  <td>{room.name}</td>
                  <td>{room.type_name}</td>
                  <td>{room.capacity}</td>
                  <td>
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteRoom(room.id, room.name)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
