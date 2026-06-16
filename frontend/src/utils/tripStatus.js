// Izračunava status putovanja (nadolazeće / u tijeku / završeno) na temelju datuma
function startOfDay(d) {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function getTripStatus(trip) {
  if (!trip?.start_date || !trip?.end_date) return null;

  const today = startOfDay(new Date());
  const start = startOfDay(trip.start_date);
  const end = startOfDay(trip.end_date);

  if (today < start) {
    const daysUntil = Math.round((start - today) / (1000 * 60 * 60 * 24));
    return {
      type: 'upcoming',
      label: daysUntil === 0 ? 'Sutra' : daysUntil === 1 ? 'Za 1 dan' : `Za ${daysUntil} dana`,
      icon: '🕓'
    };
  }

  if (today > end) {
    return { type: 'past', label: 'Završeno', icon: '✅' };
  }

  const totalDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  const currentDay = Math.round((today - start) / (1000 * 60 * 60 * 24)) + 1;
  return {
    type: 'ongoing',
    label: `U tijeku · dan ${currentDay}/${totalDays}`,
    icon: '🟢'
  };
}
