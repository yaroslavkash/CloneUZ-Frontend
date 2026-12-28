import type { Station } from "./Station";


export interface RouteStationDto {
    stationOrder: number;
    arrivalTime: string; // TimeOnly
    departTime: string;  // TimeOnly
    station: Station;
}

export interface RouteDto {
    name: string;
    sations: RouteStationDto[]; // увага: у C# одруківка "Sations"
}

export interface TicketsAnswer {
    customTicketId: string; // Guid
    routesIds: string[]; // Guid[]
    trainsId: string[]; // Guid[]
    tripsId: string[]; // Guid[]

    routesOrigin: RouteDto[];
    stationsTransfer: RouteStationDto[] | null;
    routesClientOrder: RouteDto[];

    number: number;
    type: string;

    stationFromName: string;
    stationToName: string;

    startedDate: string; // DateOnly ("YYYY-MM-DD")
    endedDate: string; // DateOnly ("YYYY-MM-DD")

    startedTime: string; // TimeOnly ("HH:mm:ss")
    endedTime: string; // TimeOnly ("HH:mm:ss")

    fullRouteTime: string; // TimeSpan
    price: number; // decimal
}