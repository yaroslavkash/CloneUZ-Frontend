import api from "./axios";

export async function getDraftTotalPrice(draftId: string): Promise<number> {
  const { data } = await api.get<number | string>(
    `/api/price/${encodeURIComponent(draftId)}`
  );
  const parsed = Number(data);
  if (!Number.isFinite(parsed)) {
    throw new Error("Некоректний формат ціни з сервера.");
  }
  return parsed;
}