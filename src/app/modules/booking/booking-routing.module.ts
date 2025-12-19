import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./components/booking-calendar/booking-calendar.component')
      .then(m => m.BookingCalendarComponent) 
  },
  { 
    path: 'new', 
    loadComponent: () => import('./components/booking-form/booking-form.component')
      .then(m => m.BookingFormComponent) 
  },
  { 
    path: 'edit/:id', 
    loadComponent: () => import('./components/booking-form/booking-form.component')
      .then(m => m.BookingFormComponent) 
  },
  { 
    path: 'list', 
    loadComponent: () => import('./components/booking-list/booking-list.component')
      .then(m => m.BookingListComponent) 
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BookingRoutingModule { }
