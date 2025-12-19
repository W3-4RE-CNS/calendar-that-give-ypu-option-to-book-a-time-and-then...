import { AbstractControl, ValidatorFn } from '@angular/forms';

export class CustomValidators {
  static timeRange(startControlName: string, endControlName: string): ValidatorFn {
    return (formGroup: AbstractControl): { [key: string]: any } | null => {
      const start = formGroup.get(startControlName)?.value;
      const end = formGroup.get(endControlName)?.value;
      
      if (!start || !end) {
        return null;
      }
      
      const startDate = new Date(start);
      const endDate = new Date(end);
      
      if (endDate <= startDate) {
        return { timeRangeInvalid: true };
      }
      
      const diffHours = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);
      if (diffHours > 24) {
        return { maxDurationExceeded: true };
      }
      
      return null;
    };
  }
  
  static futureDate(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      if (!control.value) {
        return null;
      }
      
      const selectedDate = new Date(control.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate < today) {
        return { pastDate: true };
      }
      
      return null;
    };
  }
}
