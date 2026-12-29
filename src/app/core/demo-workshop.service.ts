import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { demoWorkshops } from './demo-data';
import { Booking, BookingRequest, Workshop } from './workshop.model';

const LATENCY_MS = 300;
const STORAGE_KEY = 'taller-reservas-demo';

/** Solo se guarda lo necesario para descontar plazas: ni nombre ni correo. */
interface StoredBooking {
  slug: string;
  seats: number;
}

function readBookings(): StoredBooking[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.filter((b) => typeof b?.slug === 'string' && Number.isInteger(b?.seats) && b.seats > 0);
  } catch {
    return []; // Almacenamiento bloqueado o datos dañados: la demo empieza de cero.
  }
}

function saveBookings(bookings: StoredBooking[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Sin almacenamiento la demo sigue funcionando, pero solo hasta recargar.
  }
}

/** Borra las reservas de prueba de este navegador. */
export function clearDemoBookings(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nada que borrar.
  }
}

/**
 * Misma interfaz que WorkshopService, pero con datos de ejemplo y las reservas en localStorage.
 * Se usa en GitHub Pages, donde no hay API Laravel: así la demo se puede probar entera.
 * Reproduce las mismas reglas que la API (aforo, 404, error 422).
 */
@Injectable()
export class DemoWorkshopService {
  private readonly bookings = readBookings();
  private readonly workshops = demoWorkshops().map((w) => {
    const booked = this.bookings.filter((b) => b.slug === w.slug).reduce((sum, b) => sum + b.seats, 0);
    return { ...w, seats_left: Math.max(0, w.seats_left - booked) };
  });

  list(discipline?: string | null): Observable<Workshop[]> {
    const result = discipline ? this.workshops.filter((w) => w.discipline.value === discipline) : this.workshops;
    return of(result.map((w) => ({ ...w }))).pipe(delay(LATENCY_MS));
  }

  get(slug: string): Observable<Workshop> {
    const workshop = this.workshops.find((w) => w.slug === slug);
    return workshop
      ? of({ ...workshop }).pipe(delay(LATENCY_MS))
      : throwError(() => new HttpErrorResponse({ status: 404 }));
  }

  book(slug: string, booking: BookingRequest): Observable<Booking> {
    const workshop = this.workshops.find((w) => w.slug === slug);
    if (!workshop) {
      return throwError(() => new HttpErrorResponse({ status: 404 }));
    }

    if (booking.seats > workshop.seats_left) {
      const message =
        workshop.seats_left === 0
          ? 'El taller está completo.'
          : workshop.seats_left === 1
            ? 'Solo queda 1 plaza disponible.'
            : `Solo quedan ${workshop.seats_left} plazas disponibles.`;
      return throwError(() => new HttpErrorResponse({ status: 422, error: { message } })).pipe(delay(LATENCY_MS));
    }

    workshop.seats_left -= booking.seats;
    this.bookings.push({ slug, seats: booking.seats });
    saveBookings(this.bookings);

    return of({
      id: this.bookings.length,
      workshop: slug,
      name: booking.name,
      seats: booking.seats,
      created_at: new Date().toISOString(),
    }).pipe(delay(LATENCY_MS));
  }
}
