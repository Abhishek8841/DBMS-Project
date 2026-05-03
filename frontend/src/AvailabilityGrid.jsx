function AvailabilityGrid({ data, selectedSlots, onSelectionChange }) {
  if (!data || data.length === 0) return null;

  // Extract unique slots (columns), sorted by start_time
  const slotsMap = new Map();
  data.forEach((item) => {
    const key = item.slot_id;
    if (!slotsMap.has(key)) {
      slotsMap.set(key, {
        slot_id: item.slot_id,
        label: `${item.start_time}–${item.end_time}`,
        start_time: item.start_time,
      });
    }
  });
  const slots = Array.from(slotsMap.values()).sort((a, b) =>
    a.start_time.localeCompare(b.start_time)
  );

  // Extract unique rooms (rows)
  const roomsMap = new Map();
  data.forEach((item) => {
    if (!roomsMap.has(item.room_id)) {
      roomsMap.set(item.room_id, {
        room_id: item.room_id,
        room_name: item.room_name,
        capacity: item.capacity,
      });
    }
  });
  const rooms = Array.from(roomsMap.values());

  // Status lookup: "roomId-slotId" → "AVAILABLE" | "BOOKED"
  const statusLookup = {};
  data.forEach((item) => {
    statusLookup[`${item.room_id}-${item.slot_id}`] = item.status;
  });

  const isSelected = (roomId, slotId) =>
    selectedSlots.some((s) => s.room_id === roomId && s.slot_id === slotId);

  const handleCellClick = (roomId, slotId) => {
    const key = `${roomId}-${slotId}`;
    if (statusLookup[key] === 'BOOKED') return;

    // Check if selecting from a different room
    if (selectedSlots.length > 0 && selectedSlots[0].room_id !== roomId) {
      alert('Please select slots for a single room at a time.');
      return;
    }

    if (isSelected(roomId, slotId)) {
      // Deselect
      onSelectionChange(
        selectedSlots.filter(
          (s) => !(s.room_id === roomId && s.slot_id === slotId)
        )
      );
    } else {
      // Select
      onSelectionChange([...selectedSlots, { room_id: roomId, slot_id: slotId }]);
    }
  };

  return (
    <div className="availability-grid-container">
      <h2>Availability Grid</h2>
      <div className="grid-scroll-wrapper">
        <table className="availability-table">
          <thead>
            <tr>
              <th className="room-header">Room</th>
              <th className="room-header">Cap.</th>
              {slots.map((slot) => (
                <th key={slot.slot_id} className="slot-header">
                  {slot.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => (
              <tr key={room.room_id}>
                <td className="room-name-cell">{room.room_name}</td>
                <td className="capacity-cell">{room.capacity}</td>
                {slots.map((slot) => {
                  const key = `${room.room_id}-${slot.slot_id}`;
                  const status = statusLookup[key];
                  const selected = isSelected(room.room_id, slot.slot_id);

                  let cellClass = 'slot-cell';
                  let content = '';

                  if (status === 'BOOKED') {
                    cellClass += ' booked';
                    content = '✕';
                  } else if (selected) {
                    cellClass += ' selected';
                    content = '✓';
                  } else {
                    cellClass += ' available';
                  }

                  return (
                    <td
                      key={key}
                      className={cellClass}
                      onClick={() => handleCellClick(room.room_id, slot.slot_id)}
                    >
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AvailabilityGrid;
