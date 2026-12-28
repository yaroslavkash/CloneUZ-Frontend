import api from "./axios";
import type { TicketsAnswer } from "../types/Route";

export interface FindTicketRequest {
  from: number;
  to: number;
  date: string; // "YYYY-MM-DD"
  transfersCount: number;
  timeStartLimits?: string[];
  fullRouteTimeLimit?: number;
  trainsType?: string[];
  priceFrom: number;
  priceTo: number;
}

export const searchRoutes = async (
  request: FindTicketRequest
): Promise<TicketsAnswer[]> => {
  const response = await api.post<TicketsAnswer[]>("/api/ticket/search", request);
  return response.data;
};

export async function getTicketDraft(draftId: string): Promise<TicketsAnswer> {
  const { data } = await api.get<TicketsAnswer>(
    `/api/tickets/druft/${encodeURIComponent(draftId)}`
  );
  return data;
}