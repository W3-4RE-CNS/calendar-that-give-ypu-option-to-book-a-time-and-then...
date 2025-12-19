import { Component, OnInit, Input } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

import { BookingValidatorService } from '../../../../core/services/booking-validator.service';
import { BookingService } from '../../../../core/services/booking.service';
import { ResourceService } from '../../../../core/services/resource.service';
import { AuthService } from '../../../../core/services/auth.service';
import { Resource, ResourceType } from '../../../../shared/models/resource.model';
import { Booking } from '../../../../shared/models/booking.model';

// Material imports
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

@Component({
  selector: 'app-booking-form',
  templateUrl: './booking-form.component.html',
  styleUrls: ['./booking-form.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    DatePipe,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDatepickerModule,
    MatNativeDateModule
  ]
})
export class BookingFormComponent implements OnInit {
  @Input() existingBooking?: Booking;
  
  bookingForm: FormGroup;
  minDate: Date = new Date();
  isSubmitting = false;
  isEditMode = false;
  
  resources: Resource[] = [];
  currentUser: any;

  constructor(
    private fb: FormBuilder,
    private bookingValidator: BookingValidatorService,
    private bookingService: BookingService,
    private resourceService: ResourceService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.bookingForm = this.createForm();
  }

  ngOnInit(): void {
    this.loadResources();
    this.currentUser = this.authService.getCurrentUser();
    
    const bookingId = this.route.snapshot.params['id'];
    if (bookingId) {
      this.isEditMode = true;
      this.loadBooking(bookingId);
    } else {
      this.setupAsyncValidation();
    }
    
    if (this.currentUser) {
      this.bookingForm.patchValue({
        userName: this.currentUser.name
      });
    }
  }

  createForm(): FormGroup {
    return this.fb.group({
      id: [null],
      resourceId: [null, Validators.required],
      title: ['', [Validators.required, Validators.maxLength(100)]],
      date: [null, Validators.required],
      startTime: [null, Validators.required],
      endTime: [null, Validators.required],
      description: ['', Validators.maxLength(500)],
      userName: ['', Validators.required]
    }, {
      validators: this.timeOrderValidator.bind(this)
    });
  }

  setupAsyncValidation(): void {
    const availabilityValidator = this.bookingValidator.availabilityValidator(
      'resourceId',
      this.existingBooking?.id
    );
    
    this.bookingForm.setAsyncValidators(availabilityValidator);
    
    ['resourceId', 'date', 'startTime', 'endTime'].forEach(controlName => {
      this.bookingForm.get(controlName)?.valueChanges.subscribe(() => {
        if (this.bookingForm.get('date')?.value && 
            this.bookingForm.get('startTime')?.value && 
            this.bookingForm.get('endTime')?.value) {
          this.bookingForm.updateValueAndValidity({ onlySelf: false, emitEvent: false });
        }
      });
    });
  }

  loadResources(): void {
    this.resourceService.getResources().pipe(
      tap(resources => {
        console.log('Ресурсы загружены:', resources);
        this.resources = resources.filter(r => r.isActive);
      }),
      catchError(error => {
        console.error('Ошибка загрузки ресурсов:', error);
        // Возвращаем тестовые данные если API недоступно
        const testResources: Resource[] = [
          {
            id: '1',
            name: 'Переговорная А',
            type: ResourceType.MEETING_ROOM,
            description: 'Большая переговорная с проектором',
            capacity: 12,
            location: '3 этаж, комната 301',
            isActive: true,
            features: ['проектор', 'кондиционер', 'флипчарт']
          },
          {
            id: '2',
            name: 'Переговорная Б',
            type: ResourceType.MEETING_ROOM,
            description: 'Малая переговорная',
            capacity: 6,
            location: '3 этаж, комната 302',
            isActive: true,
            features: ['телевизор', 'кондиционер']
          },
          {
            id: '3',
            name: 'Проектор Sony',
            type: ResourceType.PROJECTOR,
            description: 'Портативный проектор высокой четкости',
            location: 'Склад техники',
            isActive: true,
            features: ['Full HD', 'портативный', 'HDMI']
          }
        ];
        this.resources = testResources;
        return of(testResources);
      })
    ).subscribe();
  }

  loadBooking(id: string): void {
    this.bookingService.getBooking(id).subscribe({
      next: (booking: Booking) => {
        if (booking) {
          this.existingBooking = booking;
          
          // Разбираем дату и время из существующего бронирования
          const startDate = new Date(booking.start);
          const endDate = new Date(booking.end);
          
          this.bookingForm.patchValue({
            ...booking,
            date: startDate,
            startTime: this.formatTime(startDate),
            endTime: this.formatTime(endDate)
          });
          
          this.setupAsyncValidation();
        }
      },
      error: (error) => {
        console.error('Ошибка загрузки бронирования:', error);
      }
    });
  }

  timeOrderValidator(group: FormGroup): { [key: string]: any } | null {
    const date = group.get('date')?.value;
    const startTime = group.get('startTime')?.value;
    const endTime = group.get('endTime')?.value;
    
    if (date && startTime && endTime) {
      const start = this.combineDateAndTime(date, startTime);
      const end = this.combineDateAndTime(date, endTime);
      
      if (end <= start) {
        return { timeOrderInvalid: true };
      }
      
      const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      if (durationHours > 8) {
        return { maxDurationExceeded: true };
      }
    }
    
    return null;
  }

  combineDateAndTime(date: Date, timeStr: string): Date {
    const dateObj = new Date(date);
    const [hours, minutes] = timeStr.split(':').map(Number);
    dateObj.setHours(hours, minutes, 0, 0);
    return dateObj;
  }

  formatTime(date: Date): string {
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }

  getMinTime(): string {
    const selectedDate = this.bookingForm.get('date')?.value;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate && new Date(selectedDate).getTime() === today.getTime()) {
      const now = new Date();
      return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    }
    
    return '00:00';
  }

  selectResource(resourceId: string): void {
    this.bookingForm.get('resourceId')?.setValue(resourceId);
    this.bookingForm.get('resourceId')?.markAsTouched();
    this.bookingForm.updateValueAndValidity();
  }

  getSelectedResourceName(): string {
    const resourceId = this.bookingForm.get('resourceId')?.value;
    const resource = this.resources.find(r => r.id === resourceId);
    return resource ? resource.name : 'Не выбран';
  }

  getResourceTypeLabel(type: ResourceType): string {
    const labels: Record<ResourceType, string> = {
      [ResourceType.MEETING_ROOM]: 'Переговорная',
      [ResourceType.PROJECTOR]: 'Проектор',
      [ResourceType.LAPTOP]: 'Ноутбук',
      [ResourceType.OTHER]: 'Оборудование'
    };
    return labels[type] || type;
  }

  onSubmit(): void {
    if (this.bookingForm.invalid || this.isSubmitting) {
      this.markFormGroupTouched(this.bookingForm);
      return;
    }

    this.isSubmitting = true;
    const formValue = this.bookingForm.value;
    
    // Собираем дату и время
    const start = this.combineDateAndTime(formValue.date, formValue.startTime);
    const end = this.combineDateAndTime(formValue.date, formValue.endTime);
    
    const bookingData: Partial<Booking> = {
      resourceId: formValue.resourceId,
      title: formValue.title,
      description: formValue.description,
      userName: formValue.userName,
      start: start,
      end: end,
      status: 'confirmed',
      userId: this.currentUser?.id || '1',
      createdAt: new Date()
    };

    const request: Observable<Booking> = this.existingBooking
      ? this.bookingService.updateBooking(this.existingBooking.id, bookingData)
      : this.bookingService.createBooking(bookingData);

    request.subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/booking']);
      },
      error: (error) => {
        console.error('Booking error:', error);
        this.isSubmitting = false;
        alert('Произошла ошибка при сохранении бронирования. Пожалуйста, попробуйте еще раз.');
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/booking']);
  }

  markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  // Метод для отладки
  logFormData(): void {
    console.log('Form value:', this.bookingForm.value);
    console.log('Form valid:', this.bookingForm.valid);
    console.log('Form errors:', this.bookingForm.errors);
    console.log('Resource errors:', this.bookingForm.get('resourceId')?.errors);
  }
}