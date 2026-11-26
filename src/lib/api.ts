const rawBase = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = rawBase
  ? (rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`)
  : '/api';

