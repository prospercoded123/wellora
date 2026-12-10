import { SetMetadata } from '@nestjs/common';

export const AUTHENTICATED_KEY = 'auth_required';

export const Authenticated = () => SetMetadata(AUTHENTICATED_KEY, true);
