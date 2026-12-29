import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import type { HubConnection } from "@microsoft/signalr";

const API_URL = import.meta.env.VITE_API_URL;

export interface SeatsChangedEvent {
  tripId: string;
  wagonNumber: number;
  seats: number[] | null;
  status: "Available" | "Reserved" | "Sold";
}

let connection: HubConnection | null = null;
let startPromise: Promise<void> | null = null;

const joinedWagons = new Set<string>();

const normalizeTripId = (tripId: string) => tripId.trim().toLowerCase();

const normalizeKey = (tripId: string, wagonNumber: number) =>
  `${normalizeTripId(tripId)}:${wagonNumber}`;

const getAccessToken = (): string =>
  localStorage.getItem("accessToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("accessToken") ||
  sessionStorage.getItem("token") ||
  "";

export const getSeatMapConnection = (): HubConnection => {
  if (!connection) {
    connection = new HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/seat-map`, {
        accessTokenFactory: () => getAccessToken(),
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Information)
      .build();

    connection.onreconnected(async () => {
      for (const key of Array.from(joinedWagons)) {
        const [tripId, wagonNumber] = key.split(":");
        try {
          await connection!.invoke("JoinWagon", tripId, Number(wagonNumber));
        } catch (err) {
          console.error("[SignalR] Rejoin failed:", key, err);
        }
      }
    });

    connection.onclose(() => {
      startPromise = null;
    });
  }

  return connection;
};

const startConnection = async (hub: HubConnection): Promise<void> => {
  if (hub.state === HubConnectionState.Connected) return;

  if (!startPromise) {
    startPromise = hub.start().finally(() => {
      startPromise = null;
    });
  }

  await startPromise;
};

export const connectSeatMap = async (
  tripId: string,
  wagonNumber: number
): Promise<HubConnection> => {
  const normalizedTrip = normalizeTripId(tripId);
  const hub = getSeatMapConnection();

  await startConnection(hub);

  const key = normalizeKey(normalizedTrip, wagonNumber);

  if (!joinedWagons.has(key)) {
    await hub.invoke("JoinWagon", normalizedTrip, wagonNumber);
    joinedWagons.add(key);
  }

  return hub;
};

export const disconnectSeatMap = async (
  tripId: string,
  wagonNumber: number
): Promise<void> => {
  const normalizedTrip = normalizeTripId(tripId);
  const key = normalizeKey(normalizedTrip, wagonNumber);

  if (!connection || connection.state !== HubConnectionState.Connected) {
    joinedWagons.delete(key);
    return;
  }

  if (joinedWagons.has(key)) {
    try {
      await connection.invoke("LeaveWagon", normalizedTrip, wagonNumber);
    } finally {
      joinedWagons.delete(key);
    }
  }
};

export const leaveAllSeatMaps = async (): Promise<void> => {
  if (!connection || connection.state !== HubConnectionState.Connected) {
    joinedWagons.clear();
    return;
  }

  const keys = Array.from(joinedWagons);
  joinedWagons.clear();

  await Promise.allSettled(
    keys.map((key) => {
      const [tripId, wagonNumber] = key.split(":");
      return connection!.invoke("LeaveWagon", tripId, Number(wagonNumber));
    })
  );
};