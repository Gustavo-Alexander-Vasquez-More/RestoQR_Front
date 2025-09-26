import React, { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(null)

function getId(product) {
  return product.id || product._id || product._id || product.nameProduct
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem('resto_cart')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    try { localStorage.setItem('resto_cart', JSON.stringify(items)) } catch {}
  }, [items])

  function addItem(product, qty = 1) {
    const id = getId(product)
    setItems(prev => {
      const found = prev.find(i => i.id === id)
      if (found) {
        return prev.map(i => i.id === id ? { ...i, qty: i.qty + qty } : i)
      }
      return [{ id, product, qty }, ...prev]
    })
    setIsOpen(true)
  }

  function removeItem(id) {
    setItems(prev => prev.filter(i => i.id !== id))
  }

  function updateQty(id, qty) {
    if (qty <= 0) return removeItem(id)
    setItems(prev => prev.map(i => i.id === id ? { ...i, qty } : i))
  }

  function clear() {
    setItems([])
  }

  const total = items.reduce((s, it) => s + (it.product.price || 0) * it.qty, 0)
  const count = items.reduce((s, it) => s + it.qty, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clear, total, count, isOpen, setIsOpen }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)

export default CartContext
