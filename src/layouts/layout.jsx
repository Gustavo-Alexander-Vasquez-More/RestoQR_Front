import React from 'react'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

export default function Layout({ children }) {
  return (
    <div className='min-h-screen w-full flex flex-col'>
        <NavBar />
        <main className='flex-1'>
          {children}
        </main>
        <Footer />
    </div>
  )
}
