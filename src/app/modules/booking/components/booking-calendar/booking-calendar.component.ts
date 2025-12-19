import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';
import { BookingService } from '../../../../core/services/booking.service';
import { ResourceService } from '../../../../core/services/resource.service';

@Component({
  selector: 'app-booking-calendar',
  standalone: true,
  imports: [
    CommonModule, 
    MatCardModule, 
    MatButtonModule, 
    MatSelectModule,
    MatIconModule,
    RouterModule
  ],
  template: `
    <div class="calendar">
      <div class="calendar-header">
        <h2>Календарь бронирований</h2>
        <div class="header-controls">
          <button mat-button (click)="previousWeek()">←</button>
          <span>{{ currentWeekStart | date:'dd.MM' }} - {{ currentWeekEnd | date:'dd.MM.yyyy' }}</span>
          <button mat-button (click)="nextWeek()">→</button>
          <button mat-button (click)="today()">Сегодня</button>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" routerLink="/booking/new">
            + Новое бронирование
          </button>
          <button mat-button (click)="loadBookings()">
            Обновить
          </button>
        </div>
      </div>
      
      <!-- Модальное окно для просмотра деталей бронирования -->
      @if (selectedEvent) {
        <div class="event-modal-overlay" (click)="closeModal()">
          <div class="event-modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>📋 Детали бронирования</h3>
              <button class="close-btn" (click)="closeModal()">×</button>
            </div>
            <div class="modal-content">
              <div class="detail-row">
                <strong>Название:</strong> {{ selectedEvent.title }}
              </div>
              <div class="detail-row">
                <strong>Кто бронировал:</strong> {{ selectedEvent.userName || 'Не указано' }}
              </div>
              <div class="detail-row">
                <strong>Ресурс:</strong> {{ getResourceName(selectedEvent.resourceId) }}
              </div>
              <div class="detail-row">
                <strong>Дата и время:</strong>
                <div class="time-details">
                  <div>Начало: {{ selectedEvent.start | date:'dd.MM.yyyy HH:mm' }}</div>
                  <div>Конец: {{ selectedEvent.end | date:'dd.MM.yyyy HH:mm' }}</div>
                  <div class="duration">Длительность: {{ getDuration(selectedEvent.start, selectedEvent.end) }}</div>
                </div>
              </div>
              <div class="detail-row">
                <strong>Статус:</strong>
                <span class="status-badge" [style.background]="getStatusColor(selectedEvent.status)">
                  {{ getStatusText(selectedEvent.status) }}
                </span>
              </div>
              @if (selectedEvent.description) {
                <div class="detail-row">
                  <strong>Описание:</strong>
                  <div class="description-box">{{ selectedEvent.description }}</div>
                </div>
              }
              <div class="modal-actions">
                <button mat-button (click)="closeModal()">Закрыть</button>
                <button mat-raised-button color="warn" (click)="deleteBooking(selectedEvent)">
                  Удалить
                </button>
                <button mat-raised-button color="primary" (click)="editBooking(selectedEvent)">
                  Редактировать
                </button>
              </div>
            </div>
          </div>
        </div>
      }
      
      <!-- ОТЛАДОЧНАЯ ИНФОРМАЦИЯ (важная часть!) -->
      <div class="debug-info">
        <p><strong>Загружено событий: {{ events.length }}</strong></p>
        <p>Неделя: {{ currentWeekStart | date:'dd.MM.yyyy' }} - {{ currentWeekEnd | date:'dd.MM.yyyy' }}</p>
        <p>Ресурсы загружено: {{ resources.length }}</p>
        <p>Запрос к API: {{ apiRequestUrl }}</p>
        <div class="debug-buttons">
          <button mat-button (click)="testDirectApi()">Тест прямого API</button>
          <button mat-button (click)="loadAllBookings()">Загрузить ВСЕ бронирования</button>
          <button mat-button (click)="checkDateRange()">Проверить диапазон дат</button>
        </div>
      </div>
      
      <!-- Отладочная консоль -->
      @if (debugLogs.length > 0) {
        <div class="debug-console">
          <h4>Логи отладки:</h4>
          @for (log of debugLogs.slice(-5); track log.timestamp) {
            <div class="log-entry" [class]="log.type">
              [{{ log.timestamp | date:'HH:mm:ss' }}] {{ log.message }}
            </div>
          }
        </div>
      }
      
      <div class="calendar-grid">
        <div class="time-column">
          <div class="time-header">Время</div>
          @for (hour of hours; track hour) {
            <div class="time-slot">{{ hour }}:00</div>
          }
        </div>
        
        @for (day of days; track day.date) {
          <div class="day-column">
            <div class="day-header">
              {{ day.name }}<br>
              {{ day.date | date:'dd.MM' }}
            </div>
            @for (hour of hours; track hour) {
              <div 
                class="time-slot" 
                (click)="addBooking(day.date, hour)">
                @for (event of getEvents(day.date, hour); track event.id) {
                  <div 
                    class="event" 
                    [style.background]="event.color || '#1e90ff'"
                    [title]="getEventTooltip(event)"
                    (click)="$event.stopPropagation(); viewEvent(event)">
                    {{ event.title }}
                    <div class="event-time">{{ getEventTime(event.start) }}</div>
                  </div>
                }
              </div>
            }
          </div>
        }
      </div>
      
      @if (events.length === 0) {
        <div class="empty-state">
          <p>На этой неделе нет бронирований</p>
          <p><small>Или произошла ошибка загрузки. Проверьте консоль браузера.</small></p>
          <button mat-raised-button color="primary" routerLink="/booking/new">
            Создать первое бронирование
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .calendar {
      padding: 20px;
      position: relative;
    }
    .calendar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 15px;
    }
    .header-controls {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .header-actions {
      display: flex;
      gap: 10px;
    }
    /* ОТЛАДОЧНАЯ ИНФОРМАЦИЯ - важно оставить! */
    .debug-info {
      background: #f0f8ff;
      padding: 15px;
      border-radius: 4px;
      margin-bottom: 15px;
      border-left: 4px solid #1e90ff;
      font-family: monospace;
      font-size: 14px;
    }
    .debug-info p {
      margin: 5px 0;
    }
    .debug-buttons {
      display: flex;
      gap: 10px;
      margin-top: 10px;
      flex-wrap: wrap;
    }
    .debug-console {
      background: #2d2d2d;
      color: #fff;
      padding: 10px 15px;
      border-radius: 4px;
      margin-bottom: 15px;
      max-height: 150px;
      overflow-y: auto;
      font-family: monospace;
      font-size: 11px;
    }
    .debug-console h4 {
      margin: 0 0 8px 0;
      color: #4fc3f7;
      font-size: 12px;
    }
    .log-entry {
      padding: 3px 0;
      border-bottom: 1px solid #444;
    }
    .log-entry.info {
      color: #4fc3f7;
    }
    .log-entry.success {
      color: #81c784;
    }
    .log-entry.error {
      color: #f44336;
    }
    .log-entry.warning {
      color: #ffb74d;
    }
    .calendar-grid {
      display: flex;
      border: 1px solid #ddd;
      min-height: 500px;
      border-radius: 4px;
      overflow: hidden;
    }
    .time-column {
      width: 80px;
      flex-shrink: 0;
      background: #f9f9f9;
    }
    .day-column {
      flex: 1;
      min-width: 120px;
    }
    .time-header, .day-header {
      padding: 10px;
      background: #f5f5f5;
      border-bottom: 1px solid #ddd;
      border-right: 1px solid #ddd;
      text-align: center;
      font-weight: bold;
      height: 50px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .time-slot {
      height: 60px;
      border-bottom: 1px solid #eee;
      border-right: 1px solid #ddd;
      padding: 5px;
      position: relative;
      cursor: pointer;
      transition: background-color 0.2s;
    }
    .time-slot:hover {
      background-color: #f9f9f9;
    }
    .event {
      position: absolute;
      left: 2px;
      right: 2px;
      top: 2px;
      bottom: 2px;
      background: #1e90ff;
      color: white;
      padding: 4px;
      border-radius: 4px;
      font-size: 12px;
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: center;
      transition: transform 0.2s, box-shadow 0.2s;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .event:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 8px rgba(0,0,0,0.15);
    }
    .event-time {
      font-size: 10px;
      opacity: 0.9;
      margin-top: 2px;
    }
    .empty-state {
      text-align: center;
      padding: 40px;
      color: #666;
    }
    
    /* Модальное окно стили */
    .event-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeIn 0.3s ease;
    }
    
    .event-modal {
      background: white;
      border-radius: 12px;
      width: 90%;
      max-width: 500px;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
      animation: slideIn 0.3s ease;
    }
    
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #eee;
      background: linear-gradient(135deg, #1e90ff 0%, #4169e1 100%);
      color: white;
      border-radius: 12px 12px 0 0;
    }
    
    .modal-header h3 {
      margin: 0;
      font-size: 18px;
    }
    
    .close-btn {
      background: rgba(255, 255, 255, 0.2);
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: white;
      line-height: 1;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background-color 0.2s;
    }
    
    .close-btn:hover {
      background: rgba(255, 255, 255, 0.3);
    }
    
    .modal-content {
      padding: 24px;
    }
    
    .detail-row {
      margin-bottom: 16px;
      padding-bottom: 16px;
      border-bottom: 1px solid #f0f0f0;
    }
    
    .detail-row:last-child {
      border-bottom: none;
      margin-bottom: 0;
    }
    
    .time-details {
      margin-top: 8px;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 6px;
      font-size: 14px;
    }
    
    .duration {
      font-style: italic;
      color: #666;
      margin-top: 4px;
    }
    
    .status-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      color: white;
      font-size: 12px;
      font-weight: 500;
      margin-left: 8px;
    }
    
    .description-box {
      margin-top: 8px;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 6px;
      font-size: 14px;
      line-height: 1.5;
    }
    
    .modal-actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid #eee;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    
    @keyframes slideIn {
      from { 
        opacity: 0;
        transform: translateY(-20px);
      }
      to { 
        opacity: 1;
        transform: translateY(0);
      }
    }
  `]
})
export class BookingCalendarComponent implements OnInit {
  hours = Array.from({length: 12}, (_, i) => i + 9);
  
  currentWeekStart: Date;
  currentWeekEnd: Date;
  apiRequestUrl: string = '';
  
  days: Array<{name: string, date: Date}> = [];
  events: any[] = [];
  resources: any[] = [];
  debugLogs: Array<{timestamp: Date, type: string, message: string}> = [];
  
  selectedEvent: any = null;

  constructor(
    private bookingService: BookingService,
    private resourceService: ResourceService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {
    this.addDebugLog('Компонент инициализирован', 'info');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    this.currentWeekStart = new Date(today);
    this.currentWeekStart.setDate(today.getDate() + diff);
    
    
    this.currentWeekEnd = new Date(this.currentWeekStart);
    this.currentWeekEnd.setDate(this.currentWeekStart.getDate() + 6);
    this.currentWeekEnd.setHours(23, 59, 59, 999);
    
    this.updateDays();
    
    this.addDebugLog(`Неделя установлена: ${this.currentWeekStart.toDateString()} - ${this.currentWeekEnd.toDateString()}`, 'info');
  }
  
  ngOnInit(): void {
    this.addDebugLog('ngOnInit: начало загрузки', 'info');
    console.log('=== DEBUG: Инициализация календаря ===');
    console.log('Текущая неделя:', this.currentWeekStart, 'до', this.currentWeekEnd);
    
    this.loadBookings();
    this.loadResources();
  }
  
  loadBookings(): void {
    this.addDebugLog('loadBookings: начало запроса', 'info');
    console.log('=== DEBUG: Загрузка бронирований ===');
    console.log('Период запроса (локальное время):', this.currentWeekStart.toLocaleString(), 'до', this.currentWeekEnd.toLocaleString());
    console.log('Период запроса (ISO):', this.currentWeekStart.toISOString(), 'до', this.currentWeekEnd.toISOString());
    
    
    const requestStart = new Date(this.currentWeekStart);
    const requestEnd = new Date(this.currentWeekEnd);
    
    this.apiRequestUrl = `http://localhost:3000/bookings?start_lte=${requestEnd.toISOString()}&end_gte=${requestStart.toISOString()}`;
    
    
    this.bookingService.getBookings(undefined, requestStart, requestEnd).subscribe({
      next: (bookings) => {
        this.addDebugLog(`Получено бронирований с фильтрацией: ${bookings.length}`, bookings.length > 0 ? 'success' : 'warning');
        console.log('=== DEBUG: Получены бронирования (фильтрованные):', bookings);
        
        if (bookings.length === 0) {
          this.addDebugLog('Фильтрованный запрос вернул 0 записей', 'warning');
          
          setTimeout(() => this.loadAllBookings(), 1000);
        }
        
        this.processBookings(bookings);
      },
      error: (error) => {
        this.addDebugLog(`Ошибка загрузки: ${error.message}`, 'error');
        console.error('=== DEBUG: Ошибка загрузки бронирований:', error);
      }
    });
  }
  
  loadAllBookings(): void {
    this.addDebugLog('loadAllBookings: запрос ВСЕХ бронирований', 'info');
    
    
    fetch('http://localhost:3000/bookings')
      .then(response => response.json())
      .then(data => {
        this.addDebugLog(`Получено ВСЕХ бронирований: ${data.length}`, data.length > 0 ? 'success' : 'error');
        console.log('=== DEBUG: Все бронирования с сервера:', data);
        
        if (data.length > 0) {
          
          const filtered = this.filterBookingsByDate(data, this.currentWeekStart, this.currentWeekEnd);
          this.addDebugLog(`После ручной фильтрации: ${filtered.length}`, filtered.length > 0 ? 'success' : 'warning');
          this.processBookings(filtered);
        }
      })
      .catch(error => {
        this.addDebugLog(`Ошибка загрузки всех бронирований: ${error.message}`, 'error');
      });
  }
  
  testDirectApi(): void {
    this.addDebugLog('testDirectApi: прямой запрос fetch', 'info');
    console.log('=== DEBUG: Тест прямого запроса к API ===');
    
    
    fetch('http://localhost:3000/bookings')
      .then(response => {
        console.log('=== DEBUG: Статус ответа:', response.status);
        return response.json();
      })
      .then(data => {
        this.addDebugLog(`Прямой запрос: получено ${data.length} бронирований`, 'success');
        console.log('=== DEBUG: Все бронирования с API:', data);
        console.log('=== DEBUG: Количество:', data.length);
        
        
        data.forEach((booking: any, index: number) => {
          const startDate = new Date(booking.start);
          const endDate = new Date(booking.end);
          console.log(`=== DEBUG: Бронирование ${index}:`, {
            id: booking.id,
            start: booking.start,
            startLocal: startDate.toLocaleString(),
            end: booking.end,
            endLocal: endDate.toLocaleString(),
            title: booking.title,
            inRange: this.isDateInRange(startDate, this.currentWeekStart, this.currentWeekEnd)
          });
        });
        
        
        const filtered = this.filterBookingsByDate(data, this.currentWeekStart, this.currentWeekEnd);
        this.addDebugLog(`Ручная фильтрация: ${filtered.length} из ${data.length} в диапазоне`, 
                        filtered.length > 0 ? 'success' : 'warning');
        this.processBookings(filtered);
      })
      .catch(error => {
        this.addDebugLog(`Ошибка прямого запроса: ${error.message}`, 'error');
        console.error('=== DEBUG: Ошибка теста API:', error);
      });
  }
  
  checkDateRange(): void {
    this.addDebugLog('checkDateRange: проверка диапазона дат', 'info');
    
    
    const testStart = new Date('2025-12-14T00:00:00.000Z');
    const testEnd = new Date('2025-12-21T23:59:59.999Z');
    
    console.log('=== DEBUG: Тест с фиксированными датами ===');
    console.log('Диапазон:', testStart.toISOString(), '-', testEnd.toISOString());
    
    this.bookingService.getBookings(undefined, testStart, testEnd).subscribe({
      next: (bookings) => {
        this.addDebugLog(`Фиксированные даты: получено ${bookings.length}`, bookings.length > 0 ? 'success' : 'error');
        console.log('=== DEBUG: Результат теста:', bookings);
        this.processBookings(bookings);
      },
      error: (error) => {
        this.addDebugLog(`Ошибка теста: ${error.message}`, 'error');
      }
    });
  }
  
  filterBookingsByDate(bookings: any[], start: Date, end: Date): any[] {
    return bookings.filter(booking => {
      const bookingStart = new Date(booking.start);
      const bookingEnd = new Date(booking.end);
      
      
      const isInRange = bookingStart <= end && bookingEnd >= start;
      
      if (isInRange) {
        console.log(`=== DEBUG: Бронирование ${booking.id} в диапазоне:`, {
          start: bookingStart.toLocaleString(),
          end: bookingEnd.toLocaleString(),
          title: booking.title
        });
      }
      
      return isInRange;
    });
  }
  
  isDateInRange(date: Date, start: Date, end: Date): boolean {
    return date >= start && date <= end;
  }
  
  processBookings(bookings: any[]): void {
    this.events = bookings.map(booking => ({
      id: booking.id,
      title: booking.title,
      userName: booking.userName,
      start: new Date(booking.start),
      end: new Date(booking.end),
      color: this.getEventColor(booking.status),
      resourceId: booking.resourceId,
      description: booking.description,
      status: booking.status || 'confirmed'
    }));
    
    console.log('=== DEBUG: Обработано событий:', this.events.length);
    console.log('=== DEBUG: События:', this.events);
    
    this.addDebugLog(`Обработано событий: ${this.events.length}`, this.events.length > 0 ? 'success' : 'warning');
    
    
    this.cdr.detectChanges();
  }
  
  loadResources(): void {
    this.resourceService.getResources().subscribe({
      next: (resources) => {
        console.log('Загружено ресурсов:', resources.length);
        this.resources = resources;
        this.addDebugLog(`Загружено ресурсов: ${resources.length}`, 'success');
      },
      error: (error) => {
        console.error('Ошибка загрузки ресурсов:', error);
        this.addDebugLog('Ошибка загрузки ресурсов', 'error');
      }
    });
  }
  
  getEventTooltip(event: any): string {
    const resourceName = this.getResourceName(event.resourceId);
    const startTime = new Date(event.start).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const endTime = new Date(event.end).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    return `${event.title}
Ресурс: ${resourceName}
Кто: ${event.userName || 'Не указано'}
Время: ${startTime} - ${endTime}
Статус: ${this.getStatusText(event.status)}
${event.description ? `Описание: ${event.description}` : ''}`.trim();
  }
  
  getResourceName(resourceId: string): string {
    const resource = this.resources.find(r => r.id === resourceId);
    return resource ? resource.name : `Ресурс #${resourceId}`;
  }
  
  getEventTime(date: Date): string {
    return new Date(date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  }
  
  getDuration(start: Date, end: Date): string {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffMs = endDate.getTime() - startDate.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}ч ${diffMinutes}м`;
    }
    return `${diffMinutes} минут`;
  }
  
  getStatusColor(status: string): string {
    const colors: {[key: string]: string} = {
      'confirmed': '#1e90ff',
      'pending': '#ff9800',
      'cancelled': '#f44336',
      'completed': '#4caf50'
    };
    return colors[status] || '#1e90ff';
  }
  
  getStatusText(status: string): string {
    const texts: {[key: string]: string} = {
      'confirmed': 'Подтверждено',
      'pending': 'Ожидает подтверждения',
      'cancelled': 'Отменено',
      'completed': 'Завершено'
    };
    return texts[status] || 'Подтверждено';
  }
  
  getEventColor(status: string): string {
    return this.getStatusColor(status);
  }
  
  viewEvent(event: any): void {
    console.log('Просмотр события:', event);
    this.selectedEvent = event;
    this.addDebugLog(`Открыто событие: ${event.title}`, 'info');
  }
  
  closeModal(): void {
    this.selectedEvent = null;
  }
  
  deleteBooking(event: any): void {
    if (confirm(`Вы уверены, что хотите удалить бронирование "${event.title}"?`)) {
      this.bookingService.deleteBooking(event.id).subscribe({
        next: () => {
          console.log('Бронирование удалено');
          this.addDebugLog(`Удалено бронирование: ${event.title}`, 'success');
          this.loadBookings();
          this.closeModal();
        },
        error: (error) => {
          console.error('Ошибка удаления:', error);
          this.addDebugLog(`Ошибка удаления: ${error.message}`, 'error');
          alert('Ошибка при удалении бронирования');
        }
      });
    }
  }
  
  editBooking(event: any): void {
    console.log('Редактировать:', event);
    this.addDebugLog(`Переход к редактированию: ${event.title}`, 'info');
    this.router.navigate(['/booking/edit', event.id]);
  }
  
  getEvents(day: Date, hour: number) {
    return this.events.filter(event => {
      const eventDate = new Date(event.start);
      return eventDate.getDate() === day.getDate() && 
             eventDate.getMonth() === day.getMonth() &&
             eventDate.getFullYear() === day.getFullYear() &&
             eventDate.getHours() === hour;
    });
  }
  
  addBooking(day: Date, hour: number) {
    console.log('Добавить бронирование на:', day, 'в', hour + ':00');
    const dateWithTime = new Date(day);
    dateWithTime.setHours(hour, 0, 0, 0);
    this.router.navigate(['/booking/new'], { 
      queryParams: { 
        date: dateWithTime.toISOString(),
        hour: hour 
      } 
    });
  }
  
  previousWeek() {
    this.currentWeekStart.setDate(this.currentWeekStart.getDate() - 7);
    this.currentWeekEnd.setDate(this.currentWeekEnd.getDate() - 7);
    this.updateDays();
    this.loadBookings();
    this.addDebugLog('Переход к предыдущей неделе', 'info');
  }
  
  nextWeek() {
    this.currentWeekStart.setDate(this.currentWeekStart.getDate() + 7);
    this.currentWeekEnd.setDate(this.currentWeekEnd.getDate() + 7);
    this.updateDays();
    this.loadBookings();
    this.addDebugLog('Переход к следующей неделе', 'info');
  }
  
  today() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    this.currentWeekStart = new Date(today);
    this.currentWeekStart.setDate(today.getDate() + diff);
    
    this.currentWeekEnd = new Date(this.currentWeekStart);
    this.currentWeekEnd.setDate(this.currentWeekStart.getDate() + 6);
    this.currentWeekEnd.setHours(23, 59, 59, 999);
    
    this.updateDays();
    this.loadBookings();
    this.addDebugLog('Переход к текущей неделе', 'info');
  }
  
  updateDays() {
    this.days = Array.from({length: 7}, (_, i) => {
      const date = new Date(this.currentWeekStart);
      date.setDate(this.currentWeekStart.getDate() + i);
      return {
        name: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][date.getDay()],
        date: date
      };
    });
  }
  
  private addDebugLog(message: string, type: string = 'info'): void {
    this.debugLogs.push({
      timestamp: new Date(),
      type: type,
      message: message
    });
    
    
    if (this.debugLogs.length > 50) {
      this.debugLogs.shift();
    }
  }
}