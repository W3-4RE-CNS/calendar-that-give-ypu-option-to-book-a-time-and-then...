import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { Booking } from '../../shared/models/booking.model';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private apiUrl = 'http://localhost:3000/bookings';

  constructor(private http: HttpClient) {}

  getBookings(resourceId?: string, startDate?: Date, endDate?: Date): Observable<Booking[]> {
    console.log('Запрос бронирований с параметрами:', { resourceId, startDate, endDate });
    
    let params = new HttpParams();
    
    if (resourceId) {
      params = params.set('resourceId', resourceId);
    }
    
    // Исправленная логика фильтрации для json-server
    if (startDate && endDate) {
      // Ищем бронирования, которые пересекаются с диапазоном
      params = params
        .set('start_lte', endDate.toISOString())  // начало брони <= концу диапазона
        .set('end_gte', startDate.toISOString()); // конец брони >= началу диапазона
    } else {
      if (startDate) {
        params = params.set('start_gte', startDate.toISOString());
      }
      if (endDate) {
        params = params.set('end_lte', endDate.toISOString());
      }
    }
    
    console.log('Параметры запроса:', params.toString());
    
    return this.http.get<Booking[]>(this.apiUrl, { params }).pipe(
      tap(bookings => {
        console.log('Получено бронирований с сервера:', bookings.length);
        if (bookings.length > 0) {
          console.log('Первое бронирование:', bookings[0]);
        }
      }),
      catchError(error => {
        console.error('Ошибка загрузки бронирований:', error);
        return of([]);
      })
    );
  }

  getBooking(id: string): Observable<Booking> {
    console.log('Запрос бронирования по ID:', id);
    return this.http.get<Booking>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error('Ошибка загрузки бронирования:', error);
        throw error;
      })
    );
  }

  createBooking(booking: Partial<Booking>): Observable<Booking> {
    console.log('Создание бронирования:', booking);
    return this.http.post<Booking>(this.apiUrl, booking).pipe(
      tap(response => console.log('Бронирование создано:', response)),
      catchError(error => {
        console.error('Ошибка создания бронирования:', error);
        throw error;
      })
    );
  }

  updateBooking(id: string, booking: Partial<Booking>): Observable<Booking> {
    console.log('Обновление бронирования', id, booking);
    return this.http.put<Booking>(`${this.apiUrl}/${id}`, booking).pipe(
      tap(response => console.log('Бронирование обновлено:', response)),
      catchError(error => {
        console.error('Ошибка обновления бронирования:', error);
        throw error;
      })
    );
  }

  deleteBooking(id: string): Observable<void> {
    console.log('Удаление бронирования:', id);
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => console.log('Бронирование удалено')),
      catchError(error => {
        console.error('Ошибка удаления бронирования:', error);
        throw error;
      })
    );
  }

  getUserBookings(userId: string): Observable<Booking[]> {
    console.log('Запрос бронирований пользователя:', userId);
    return this.http.get<Booking[]>(`${this.apiUrl}?userId=${userId}`).pipe(
      tap(bookings => console.log(`Найдено бронирований пользователя ${userId}:`, bookings.length)),
      catchError(error => {
        console.error('Ошибка загрузки бронирований пользователя:', error);
        return of([]);
      })
    );
  }

  checkAvailability(resourceId: string, start: Date, end: Date, excludeBookingId?: string): Observable<boolean> {
    return this.getBookings(resourceId, start, end).pipe(
      map(bookings => {
        const filtered = bookings.filter(b => 
          (!excludeBookingId || b.id !== excludeBookingId) && 
          b.status === 'confirmed'
        );
        
        const hasOverlap = filtered.some(b => {
          const bookingStart = new Date(b.start);
          const bookingEnd = new Date(b.end);
          return start < bookingEnd && end > bookingStart;
        });
        
        return !hasOverlap;
      })
    );
  }
}