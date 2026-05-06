import { Response } from 'express';
import { REFRESH_COOKIE_OPTIONS } from '../constants/cookie-options';

/**
 * Establece la cookie del refresh token en la respuesta
 */
export function setRefreshCookie(res: Response, refreshToken: string) {
  res.cookie('refresh_token', refreshToken, REFRESH_COOKIE_OPTIONS);
}

/**
 * Limpia la cookie del refresh token de la respuesta
 */
export function clearRefreshCookie(res: Response) {
  res.clearCookie('refresh_token', { path: '/' });
}
