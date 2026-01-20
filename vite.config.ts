
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    // Это критически важная строка: она заменяет process.env.API_KEY 
    // в коде на реальное значение из переменных окружения Vercel при сборке.
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY)
  },
  server: {
    port: 3000
  }
});
