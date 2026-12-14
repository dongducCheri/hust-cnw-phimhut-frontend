// URL gốc của backend API. Production: đặt VITE_API_BASE_URL lúc build
// (vd https://phimhut-api.onrender.com/api/v1). Dev: mặc định localhost.
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/+$/, '')
