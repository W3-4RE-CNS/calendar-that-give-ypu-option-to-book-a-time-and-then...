import { AbstractControl, AsyncValidatorFn } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { map, catchError, delay } from 'rxjs/operators';

export class AsyncValidators {
  static emailExists(): AsyncValidatorFn {
    return (control: AbstractControl): Observable<{ [key: string]: any } | null> => {
      if (!control.value) {
        return of(null);
      }
      
      // Здесь должна быть реальная проверка на сервере
      return of(control.value).pipe(
        delay(1000),
        map(email => {
          // Mock проверка
          const existingEmails = ['test@example.com', 'admin@example.com'];
          return existingEmails.includes(email) ? { emailExists: true } : null;
        }),
        catchError(() => of(null))
      );
    };
  }
}
