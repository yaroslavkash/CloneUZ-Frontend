import api from "./axios";
import type { Train } from "../types/Train";

export const getBoard = async (
    stationId: string,
    type: "departure" | "arrival"
): Promise<Train[]> => {
    const response = await api.get(`/board/${stationId}`, {
        params: { type },
    });

    return response.data;
};