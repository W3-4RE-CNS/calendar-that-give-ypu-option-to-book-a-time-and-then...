import { Injectable } from '@angular/core';
import { AbstractControl, AsyncValidatorFn } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { BookingService } from './booking.service';
import { map, catchError, debounceTime, switchMap, take } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class BookingValidatorService {
  constructor(private bookingService: BookingService) {}

  availabilityValidator(
    resourceIdControlName: string,
    excludeBookingId?: string
  ): AsyncValidatorFn {
    return (control: AbstractControl): Observable<{ [key: string]: any } | null> => {
      const formGroup = control.parent;
      if (!formGroup) {
        return of(null);
      }

      const resourceId = formGroup.get(resourceIdControlName)?.value;
      const start = formGroup.get('start')?.value;
      const end = formGroup.get('end')?.value;

      if (!resourceId || !start || !end) {
        return of(null);
      }

      const startDate = start instanceof Date ? start : new Date(start);
      const endDate = end instanceof Date ? end : new Date(end);

      if (endDate <= startDate) {
        return of(null);
      }

      return of(null).pipe(
        debounceTime(500),
        switchMap(() => 
          this.bookingService.checkAvailability(resourceId, startDate, endDate, excludeBookingId)
        ),
        map(available => available ? null : { resourceNotAvailable: true }),
        catchError(() => of(null)),
        take(1)
      );
    };
  }
}
