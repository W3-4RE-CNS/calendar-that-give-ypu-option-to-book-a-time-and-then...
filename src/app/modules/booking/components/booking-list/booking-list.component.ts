import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BookingService } from '../../../../core/services/booking.service';
import { ResourceService } from '../../../../core/services/resource.service';

// Material импорты - ИСПРАВЛЕНО: MatChipsModule вместо MatChipModule
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';

@Component({
  selector: 'app-booking-list',
  templateUrl: './booking-list.component.html',
  styleUrls: ['./booking-list.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    DatePipe,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule  // ИСПРАВЛЕНО
  ]
})
export class BookingListComponent implements OnInit {
  bookings: any[] = [];
  resources: any[] = [];
  
  constructor(
    private bookingService: BookingService,
    private resourceService: ResourceService
  ) {}

  ngOnInit(): void {
    this.loadResources();
    this.loadBookings();
  }

  loadResources(): void {
    this.resourceService.getResources().subscribe(resources => {
      this.resources = resources;
    });
  }

  loadBookings(): void {
    this.bookingService.getBookings().subscribe(bookings => {
      this.bookings = bookings.map(booking => ({
        ...booking,
        resource: this.resources.find(r => r.id === booking.resourceId)
      }));
    });
  }

  deleteBooking(id: string): void {
    if (confirm('Удалить бронирование?')) {
      this.bookingService.deleteBooking(id).subscribe(() => {
        this.loadBookings();
      });
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'confirmed': return 'primary';
      case 'pending': return 'accent';
      case 'cancelled': return 'warn';
      default: return '';
    }
  }
}