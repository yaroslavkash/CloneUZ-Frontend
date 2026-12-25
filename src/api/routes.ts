import api from "./axios";
import type { Route } from "../types/Route";

export const searchRoutes = async (
    from: string,
    to: string,
    date: string
): Promise<Route[]> => {
    const response = await api.get("/routes/search", {
        params: { from, to, date },
    });

    return response.data;
};