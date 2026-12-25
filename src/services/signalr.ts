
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

export const getSeatMapConnection = (): HubConnection => {
    if (!connection) {
        connection = new HubConnectionBuilder()
            .withUrl(`${API_URL}/hubs/seat-map`)
            .withAutomaticReconnect()
            .configureLogging(LogLevel.Information)
            .build();

        connection.onreconnected(async () => {
            for (const key of joinedWagons) {
                const [tripId, wagonNumber] = key.split(":");

                await connection!.invoke(
                    "JoinWagon",
                    tripId,
                    Number(wagonNumber)
                );
            }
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
    const hub = getSeatMapConnection();

    await startConnection(hub);

    const key = `${tripId}:${wagonNumber}`;

    if (!joinedWagons.has(key)) {
        await hub.invoke("JoinWagon", tripId, wagonNumber);
        joinedWagons.add(key);
    }

    return hub;
};

export const disconnectSeatMap = async (
    tripId: string,
    wagonNumber: number
): Promise<void> => {
    if (!connection || connection.state !== HubConnectionState.Connected) {
        return;
    }

    const key = `${tripId}:${wagonNumber}`;

    if (joinedWagons.has(key)) {
        await connection.invoke("LeaveWagon", tripId, wagonNumber);
        joinedWagons.delete(key);
    }
};
