import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Resource, ResourceType } from '../../shared/models/resource.model';

@Injectable({ providedIn: 'root' })
export class ResourceService {
  private apiUrl = 'http://localhost:3000/resources';

  constructor(private http: HttpClient) {}

  getResources(): Observable<Resource[]> {
    console.log('Запрос ресурсов с API:', this.apiUrl);
    
    return this.http.get<Resource[]>(this.apiUrl).pipe(
      tap(resources => {
        console.log('Получено ресурсов:', resources.length);
      }),
      catchError(error => {
        console.error('Ошибка загрузки ресурсов:', error);
        
        console.log('Использую тестовые данные');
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
            name: 'Проектор Sony',
            type: ResourceType.PROJECTOR,
            description: 'Портативный проектор высокой четкости',
            location: 'Склад техники',
            isActive: true,
            features: ['Full HD', 'портативный', 'HDMI']
          }
        ];
        return of(testResources);
      })
    );
  }

  getResource(id: string): Observable<Resource> {
    console.log('Запрос ресурса по ID:', id);
    return this.http.get<Resource>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error('Ошибка загрузки ресурса:', error);
        throw error;
      })
    );
  }

  createResource(resource: Partial<Resource>): Observable<Resource> {
    console.log('Создание ресурса:', resource);
    return this.http.post<Resource>(this.apiUrl, resource).pipe(
      tap(response => console.log('Ресурс создан:', response)),
      catchError(error => {
        console.error('Ошибка создания ресурса:', error);
        throw error;
      })
    );
  }

  updateResource(id: string, resource: Partial<Resource>): Observable<Resource> {
    console.log('Обновление ресурса', id, resource);
    return this.http.put<Resource>(`${this.apiUrl}/${id}`, resource).pipe(
      tap(response => console.log('Ресурс обновлен:', response)),
      catchError(error => {
        console.error('Ошибка обновления ресурса:', error);
        throw error;
      })
    );
  }

  deleteResource(id: string): Observable<void> {
    console.log('Удаление ресурса:', id);
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => console.log('Ресурс удален')),
      catchError(error => {
        console.error('Ошибка удаления ресурса:', error);
        throw error;
      })
    );
  }
}