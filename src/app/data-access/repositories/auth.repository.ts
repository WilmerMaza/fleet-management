import { Observable } from 'rxjs';
import { AuthSession, LoginRequest, User } from '../models';

export abstract class AuthRepository {
  abstract login(request: LoginRequest): Observable<AuthSession>;
  abstract refresh(refreshToken: string): Observable<AuthSession>;
  abstract listUsers(businessId: string): Observable<User[]>;
}
