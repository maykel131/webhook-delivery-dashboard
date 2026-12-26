import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createDemoApi } from './api/demo'
import { createHttpApi } from './api/http'
import { App } from './App'
import './index.css'

const apiUrl: string | undefined = import.meta.env.VITE_API_URL
const api = apiUrl ? createHttpApi(apiUrl) : createDemoApi()
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App api={api} isDemo={!apiUrl} />
    </QueryClientProvider>
  </StrictMode>,
)
