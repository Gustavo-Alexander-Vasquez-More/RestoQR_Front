import React from 'react'
import { useCart } from '../utils/CartContext'

export default function ProductCard({ product, onAdd }) {
  const cart = useCart()
  const add = (p) => {
    if (cart && cart.addItem) cart.addItem(p, 1)
    if (onAdd) onAdd(p)
  }

  return (
  <article className="bg-surface rounded-2xl shadow-md overflow-hidden flex flex-col animate-fade-in">
      <div className="h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
        {product.photoUrl ? (
          <img src={product.photoUrl} alt={product.nameProduct} className="w-full h-full object-cover" />
        ) : (
          <div className="text-gray-400">Sin imagen</div>
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col">
        <h3 className="text-sm font-semibold text-gray-800 line-clamp-2">{product.nameProduct}</h3>
        <p className="text-xs text-gray-500 mt-1 flex-1">{product.description}</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-sm font-bold text-primary">${product.price?.toFixed(2) ?? '0.00'}</div>
          <button
            onClick={() => add(product)}
            className="bg-primary text-white px-3 py-1 rounded-lg text-sm hover:brightness-75 transition"
          >
            Añadir
          </button>
        </div>
      </div>
    </article>
  )
}
