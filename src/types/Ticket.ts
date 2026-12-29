export interface TicketDto {
  id: string;
  from: string;
  to: string;
  price: number;
  fromOrigin: string;
  toOrigin: string;
  trainNumber: number;
  wagonNumbers: number[];
  seats: number[];
  firstName: string;
  lastName: string;
  wagonTypes: string[];
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string;
  fullDuration: string;
  extraOffers: string[];
  qrToken: string;
}
