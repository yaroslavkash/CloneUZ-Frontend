import api from "./axios";
import type { Station } from "../types/Station";

export const getStations = async (): Promise<Station[]> => {
    const response = await api.get("/stations");
    return response.data;
};