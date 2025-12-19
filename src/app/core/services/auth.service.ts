import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from '../../shared/models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor() {
    // Mock пользователь для демо
    const mockUser: User = {
      id: '1',
      email: 'user@example.com',
      name: 'Тестовый Пользователь',
      role: 'user',
      department: 'IT'
    };
    this.currentUserSubject.next(mockUser);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAdmin(): boolean {
    return this.currentUserSubject.value?.role === 'admin';
  }

  login(email: string, password: string): Observable<User> {
    // Mock логин
    const user: User = {
      id: '1',
      email: email,
      name: email.split('@')[0],
      role: email.includes('admin') ? 'admin' : 'user'
    };
    this.currentUserSubject.next(user);
    return new Observable(observer => {
      setTimeout(() => {
        observer.next(user);
        observer.complete();
      }, 500);
    });
  }

  logout(): void {
    this.currentUserSubject.next(null);
  }
}
