import { useState, useEffect } from 'react';

const API = 'http://localhost:3000';

function SearchForm({ onSearch }) {
  const [roomTypes, setRoomTypes] = useState([]);
  const [typeId, setTypeId] = useState('');
  const [minCapacity, setMinCapacity] = useState(30);
  const [date, setDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  useEffect(() => {
    fetch(`${API}/room_types`)
      .then((res) => res.json())
      .then((data) => {
        setRoomTypes(data);
        if (data.length > 0) setTypeId(data[0].id);
      })
      .catch((err) => console.error('Failed to fetch room types:', err));
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({ type_id: typeId, min_capacity: minCapacity, date });
  };

  return (
    <div className="search-form-container">
      <h2>Search Available Rooms</h2>
      <form onSubmit={handleSubmit} className="search-form">
        <div className="form-group">
          <label htmlFor="room-type">Room Type</label>
          <select
            id="room-type"
            value={typeId}
            onChange={(e) => setTypeId(e.target.value)}
          >
            {roomTypes.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {rt.type_name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="min-capacity">Min Capacity</label>
          <input
            id="min-capacity"
            type="number"
            min="1"
            value={minCapacity}
            onChange={(e) => setMinCapacity(parseInt(e.target.value) || 1)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="search-date">Date</label>
          <input
            id="search-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <button type="submit" className="btn-search">
          Search
        </button>
      </form>
    </div>
  );
}

export default SearchForm;
