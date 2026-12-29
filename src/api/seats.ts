import api from "./axios";

export interface Seat {
  number: number;
  compartment: number;
  berth: "Lower" | "Upper";
  features: string;
  x: number;
  y: number;
  status: "Available" | "Reserved" | "Sold";
  isMine: boolean;
  reservedUntil: string | null;
}

export interface SeatMap {
  tripId: string;
  wagonNumber: number;
  wagonType: "Compartment" | "Platzkart" | "Lux";
  availableCount: number;
  seats: Seat[];
}

export interface HoldResponse {
  tripId: string;
  wagonNumber: number;
  seats: number[];
  expiresAt: string;
}

export interface SelectedWagonPriceRequest {
  draftId: string;
  tripId: string;
  wagonNumber: number;
}

export interface ProcessPaymentRequest {
    tripId: string;
    wagonNumber: number;
    seats: number[];
    amount: number;
    cardNumber: string;
}

export const getSeatMap = async (
  tripId: string,
  wagonNumber: number
): Promise<SeatMap> => {
  const response = await api.get(
    `/api/trips/${tripId}/wagons/${wagonNumber}/seat-map`
  );

  return response.data;
};

export const getRouteSeatMap = async (
    tripIds: string[]
): Promise<SeatMap[]> => {
    const params = new URLSearchParams();

    tripIds.forEach((id) => {
        params.append("tripIds", id);
    });

    const response = await api.get(`/api/trips/seat-map`, { params });

    return response.data;
};

export const holdSeats = async (
  tripId: string,
  wagonNumber: number,
  seats: number[]
): Promise<HoldResponse> => {
  const response = await api.post(
    `/api/trips/${tripId}/wagons/${wagonNumber}/holds`,
    { seats }
  );

  return response.data;
};

export const releaseSeats = async (
  tripId: string,
  wagonNumber: number,
  seats?: number[]
): Promise<void> => {
  const params = new URLSearchParams();

  seats?.forEach((seat) => {
    params.append("seats", String(seat));
  });

  await api.delete(`/api/trips/${tripId}/wagons/${wagonNumber}/holds`, {
    params,
  });
};

export const selectWagonPrice = async (
  request: SelectedWagonPriceRequest,
  controllerRoutePrefix = "/api/price"
): Promise<number> => {
  const response = await api.post<number>(
    `${controllerRoutePrefix}/selected-wagon`,
    request
  );

  return Number(response.data);
};

export const cancelWagonPrice = async (
  request: SelectedWagonPriceRequest,
  controllerRoutePrefix = "/api/price"
): Promise<number> => {
  const response = await api.post<number>(
    `${controllerRoutePrefix}/cancel-wagon`,
    request
  );

  return Number(response.data);
};