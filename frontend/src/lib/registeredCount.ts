import { EventResponse } from "@/store/types/event.types";

interface getRegisteredCountResponse {
  registered: number;
  capacity: number;
  isFull: boolean;
  remainingSeats: number;
  capacityPct: number;
}

export const getRegisteredCount = (
  event: EventResponse,
): getRegisteredCountResponse => {
  const registered = Number(event.registeredCount ?? 0);
  const capacity = Number(event.maxCapacity ?? 0);
  const isFull = capacity > 0 && registered >= capacity;
  const remainingSeats = Math.max(0, capacity - registered);
  const capacityPct =
    capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;

  return {
    registered,
    capacity,
    isFull,
    remainingSeats,
    capacityPct,
  };
};
