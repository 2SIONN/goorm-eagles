import React, { useState } from 'react'

import Footer from './Footer.js'
import Header from './Header.js'
import Sidebar from './Sidebar.js'

export default function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const toggle = () => setSidebarOpen((v) => !v)
  const close = () => setSidebarOpen(false)
  return (
    <div className="min-h-dvh bg-gray-50 text-gray-900">
      <div className="container h-full mx-auto grid grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[240px_1fr]">
        <Sidebar open={sidebarOpen} onClose={close} />
        <div className="flex flex-col gap-6 h-full">
          <Header onToggleSidebar={toggle} isOpen={sidebarOpen} />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </div>
    </div>
  )
}
