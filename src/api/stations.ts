import api from "./axios";
import type { Station } from "../types/Station";

export interface StationQueryParams {
    name?: string;
    city?: string;
    code?: number;
}

function normalizeStation(raw: any): Station {
    return {
        code: Number(raw?.code ?? raw?.Code ?? 0),
        name: String(raw?.name ?? raw?.Name ?? ""),
        city: String(raw?.city ?? raw?.City ?? ""),
    } as Station;
}

export const getStations = async (
    params?: StationQueryParams
): Promise<Station[]> => {
    try {
        const response = await api.get("/stations", { params });
        const data = response.data;

        const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.items)
              ? data.items
              : [];

        return list.map(normalizeStation);
    } catch (error: any) {
        if (error?.response?.status === 404) {
            return [];
        }
        throw error;
    }
};