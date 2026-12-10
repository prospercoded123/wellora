import type { Request } from 'express';
import type { AuthSession } from './auth.service';

export interface AuthenticatedRequest extends Request {
  welloraUser?: AuthSession['user'];
}
