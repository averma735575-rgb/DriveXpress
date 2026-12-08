const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const productionApiUrl = 'https://drivexpress-1.onrender.com/api';
const hasAbsoluteConfiguredUrl = /^https?:\/\//i.test(configuredBaseUrl || '');
const baseUrl = (import.meta.env.PROD
  ? (hasAbsoluteConfiguredUrl ? configuredBaseUrl : productionApiUrl)
  : (configuredBaseUrl || '/api')).replace(/\/+$/, '');

export const API = /\/api$/i.test(baseUrl) ? baseUrl : `${baseUrl}/api`;
