import { CookieOptions } from 'express';

/**
 * Opciones estándar para la cookie del refresh token
 */
export const REFRESH_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true, // No accesible por JS del navegador
  secure: process.env.NODE_ENV === 'production', // Solo HTTPS en prod
  sameSite: 'lax', // Protección CSRF básica
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 días en ms
  path: '/',
};
