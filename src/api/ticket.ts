import api from "./axios";
import type { TicketDto } from "../types/Ticket";

export type TicketDraftResponse = Record<string, unknown>;

const encodeId = (id: string) => encodeURIComponent(id.trim());

function normalizeTicketDto(raw: unknown): TicketDto {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  const str = (...keys: string[]) => {
    for (const k of keys) {
      const v = r[k];
      if (typeof v === "string") return v;
    }
    return "";
  };

  const num = (...keys: string[]) => {
    for (const k of keys) {
      const v = r[k];
      if (typeof v === "number" && Number.isFinite(v)) return v;
    }
    return 0;
  };

  const arr = <T,>(...keys: string[]): T[] => {
    for (const k of keys) {
      const v = r[k];
      if (Array.isArray(v)) return v as T[];
    }
    return [];
  };

  return {
    id: str("id", "Id"),
    from: str("from", "From"),
    to: str("to", "To"),
    price: num("price", "Price"),
    fromOrigin: str("fromOrigin", "FromOrigin"),
    toOrigin: str("toOrigin", "ToOrigin"),
    trainNumber: num("trainNumber", "TrainNumber"),
    wagonNumbers: arr<number>("wagonNumbers", "WagonNumbers", "wagon_numbers"),
    seats: arr<number>("seats", "Seats", "seatNumbers", "SeatNumbers"),
    firstName: str("firstName", "FirstName"),
    lastName: str("lastName", "LastName"),
    wagonTypes: arr<string>("wagonTypes", "WagonTypes"),
    startTime: str("startTime", "StartTime"),
    endTime: str("endTime", "EndTime"),
    startDate: str("startDate", "StartDate"),
    endDate: str("endDate", "EndDate"),
    fullDuration: str("fullDuration", "FullDuration"),
    extraOffers: arr<string>("extraOffers", "ExtraOffers"),
    qrToken: str("qrToken", "QrToken", "qrTocken", "QrTocken"),
  };
}

async function extractBlobErrorMessage(err: unknown): Promise<string> {
  const responseData = (
    err as { response?: { data?: unknown; statusText?: string } }
  )?.response?.data;

  if (responseData instanceof Blob) {
    const text = await responseData.text();
    try {
      const parsed = JSON.parse(text) as { message?: string; title?: string };
      return parsed.message || parsed.title || text || "Не вдалося завантажити PDF.";
    } catch {
      return text || "Не вдалося завантажити PDF.";
    }
  }

  return (
    (responseData as { message?: string; title?: string } | undefined)?.message ||
    (responseData as { message?: string; title?: string } | undefined)?.title ||
    (err instanceof Error ? err.message : "Не вдалося завантажити PDF.")
  );
}

/**
 * POST /api/tickets/create/{ticketId}
 */
export async function createTicket(ticketId: string): Promise<TicketDto> {
  const { data } = await api.post<unknown>(
    `/api/tickets/create/${encodeId(ticketId)}`
  );
  const payload = Array.isArray(data) ? data[0] : data;
  return normalizeTicketDto(payload);
}

/**
 * GET /api/tickets/asPDF/{ticketId}
 */
export async function getTicketPdf(ticketId: string): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      `/api/tickets/asPDF/${encodeId(ticketId)}`,
      { responseType: "blob" }
    );
    return data;
  } catch (err) {
    throw new Error(await extractBlobErrorMessage(err));
  }
}

/**
 * Завантажує PDF та запускає збереження у браузері.
 */
export async function downloadTicketPdf(
  ticketId: string,
  fileName = `ticket-${ticketId}.pdf`
): Promise<void> {
  const blob = await getTicketPdf(ticketId);
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * GET /api/tickets/user-have
 */
export async function getUserTickets(): Promise<TicketDto[]> {
  const { data } = await api.get<unknown[]>("/api/tickets/user-have");
  return Array.isArray(data) ? data.map(normalizeTicketDto) : [];
}

/**
 * GET /api/tickets/druft/{druftId}
 * Шлях лишаємо "druft", щоб не зламати сумісність із поточним контролером.
 */
export async function getTicketDraft<T = TicketDraftResponse>(
  draftId: string
): Promise<T> {
  const { data } = await api.get<T>(
    `/api/tickets/druft/${encodeId(draftId)}`
  );
  return data;
}

/**
 * GET /api/tickets/ticket/{ticketId}
 */
export async function getTicketById(ticketId: string): Promise<TicketDto> {
  const { data } = await api.get<unknown>(
    `/api/tickets/ticket/${encodeId(ticketId)}`
  );
  return normalizeTicketDto(data);
}
