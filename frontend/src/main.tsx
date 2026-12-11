import React from "react"
import ReactDOM from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import App from "./App"
import RulesPage from "./pages/RulesPage"
import WinnersPage from "./pages/WinnersPage"
import PoolsPage from "./pages/PoolsPage"
import ProfilePage from "./pages/ProfilePage"
import MarketplacePage from "./pages/MarketplacePage"
import { WalletProvider } from "./hooks/useCompetitionState"
import "./index.css"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <WalletProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/rules" element={<RulesPage />} />
            <Route path="/winners" element={<WinnersPage />} />
            <Route path="/pools" element={<PoolsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
          </Routes>
        </BrowserRouter>
      </WalletProvider>
    </QueryClientProvider>
  </React.StrictMode>,
)