const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const baseUrl = (configuredBaseUrl || '/api').replace(/\/+$/, '');

export const API = /\/api$/i.test(baseUrl) ? baseUrl : `${baseUrl}/api`;

if (import.meta.env.PROD && !/^https?:\/\//i.test(API)) {
  console.error('Set VITE_API_BASE_URL in the Vercel project to the public Render API URL.');
}
