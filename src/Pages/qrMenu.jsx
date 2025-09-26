import React, { use, useEffect, useState } from 'react'
import { useApi } from '../utils/ApiContext'
import ProductCard from '../components/ProductCard'
import SubcategoryPills from '../components/SubcategoryPills'
import CartDrawer from '../components/CartDrawer'
import { useCart } from '../utils/CartContext'
import { useParams } from 'react-router-dom'

export default function QrMenu() {
  const {id}=useParams();
  const urlTableId = (() => {
    try {
      const p = new URLSearchParams(window.location.search)
      return p.get('table') || p.get('tableId') || id || '02'
    } catch (e) {
      return id || '02'
    }
  })()
  const tableId = String(urlTableId).padStart(2, '0')
  const api = useApi()
  const [subcategories, setSubcategories] = useState([])
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [selectedSub, setSelectedSub] = useState(null)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(false)
  const cart = useCart()
  const [tableStatus, setTableStatus] = useState(() => {
    try {
      const key = `table_status_${tableId}`
      const v = localStorage.getItem(key)
      return v ? v : 'Libre'
    } catch (e) {
      return 'Libre'
    }
  })
  const [tableNumber, setTableNumber] = useState(() => tableId)

  // buscar la mesa por id y obtener su número
  useEffect(() => {
    let mounted = true
    async function loadTable() {
      try {
        const res = await api.get('/tables/all')
        const list = res.data || []
        const found = list.find(t => String(t.id) === String(urlTableId) || String(t._id) === String(urlTableId))
        if (mounted) {
          if (found && typeof found.number !== 'undefined') setTableNumber(String(found.number).padStart(2, '0'))
          else setTableNumber(String(urlTableId).padStart(2, '0'))
        }
      } catch (e) {
        if (mounted) setTableNumber(String(urlTableId).padStart(2, '0'))
      }
    }
    loadTable()
    return () => { mounted = false }
  }, [api, urlTableId])

  useEffect(() => {
    function onStatus(e) {
      const dt = e.detail || {}
      const incomingTable = dt.tableId ? String(dt.tableId).padStart(2, '0') : null
      if (incomingTable && incomingTable !== tableId) return
      const s = dt.status || localStorage.getItem(`table_status_${tableId}`) || 'Libre'
      setTableStatus(s)
    }
    window.addEventListener('tableStatusChanged', onStatus)
    // también actualizar al montar
    const current = localStorage.getItem(`table_status_${tableId}`) || 'Libre'
    setTableStatus(current)
    return () => window.removeEventListener('tableStatusChanged', onStatus)
  }, [])

  useEffect(() => {
    // cargar subcategorias
    api.get('/subcategories/all')
      .then(r => setSubcategories(r.data || []))
      .catch(() => setSubcategories([]))
  }, [api])

  useEffect(() => {
    fetchProducts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, selectedSub, page])

  function fetchProducts() {
    setLoading(true)
    // Usar endpoints reales: búsqueda y por subcategoría
    if (query) {
      api.get(`/products/search/${encodeURIComponent(query)}`)
        .then(r => setProducts(r.data || []))
        .catch(() => setProducts([]))
        .finally(() => setLoading(false))
      return
    }

    if (selectedSub) {
      api.get(`/products/by-subcategory/${selectedSub}?populate=true`)
        .then(r => setProducts(r.data || []))
        .catch(() => setProducts([]))
        .finally(() => setLoading(false))
      return
    }

    api.get('/products/all')
      .then(r => setProducts(r.data || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }

  // paginación simple en frontend
  const pageSize = 8
  const totalPages = Math.max(1, Math.ceil(products.length / pageSize))
  const visible = products.slice(page * pageSize, page * pageSize + pageSize)

  const selectedCategory = selectedSub ? subcategories.find(s => s.id === selectedSub || s._id === selectedSub) : null

  return (
  <div className="min-h-screen bg-bgapp p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <header className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <img src="https://cdn-icons-png.flaticon.com/512/1869/1869583.png" alt="RestoQR logo" loading="lazy" className="w-10 h-10 rounded-md shadow-sm" />
            <h1 className="text-2xl font-extrabold text-primary">RestoQR</h1>
          </div>
          <div className="text-xs text-gray-500 font-bold">Mesa.<span className={`font-bold ${tableStatus === 'Libre' ? 'text-green-700' : 'text-red-600'}`}>{tableNumber}</span>.<span className={`font-bold ${tableStatus === 'Libre' ? 'text-green-700' : 'text-red-600'}`}>{tableStatus}</span></div>
        </header>

        {/* escuchar cambios de estado de mesa desde otros componentes */}
        {/* usar efecto para suscribirse a evento custom */}
        

        <section className="mb-4">
          <label htmlFor="search" className="sr-only">Buscar productos</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.9 14.32a8 8 0 111.414-1.414l4.387 4.387a1 1 0 01-1.414 1.414l-4.387-4.387zM8 14a6 6 0 100-12 6 6 0 000 12z" clipRule="evenodd" /></svg>
            </span>
            <input
              id="search"
              value={query}
              onChange={e => { setQuery(e.target.value); setPage(0) }}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 pl-10 shadow-sm focus:ring-2 focus:ring-primary placeholder:italic placeholder:text-primary placeholder:opacity-90"
              placeholder="¿Qué se te antoja? 🍽️"
            />
            <button
              onClick={() => { setQuery(''); setPage(0) }}
              className="absolute right-2 top-2 text-xs text-gray-500 bg-white rounded px-2 py-1"
            >
              Borrar
            </button>
          </div>
        </section>

        <section className="mb-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-2">Categorías</h2>
          <SubcategoryPills items={subcategories} selectedId={selectedSub} onSelect={(id) => { setSelectedSub(id); setPage(0) }} />
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="text-lg font-bold text-textPrimary">{selectedCategory ? selectedCategory.nombre : 'Todos los productos'}</h3>
            <div className="text-sm text-textMuted">{products.length} productos</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {loading ? (
              <div className="col-span-2 text-center text-gray-500 py-10">Cargando...</div>
            ) : visible.length === 0 ? (
              <div className="col-span-2 text-center text-gray-500 py-10">No se encontraron productos.</div>
              ) : (
              visible.map(p => (
                <ProductCard key={p.id || p._id} product={p} />
              ))
            )}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-600">Mostrando {Math.min(products.length, pageSize)} de {products.length}</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1 rounded bg-white border text-sm disabled:opacity-50"
              >Anterior</button>
              <div className="text-sm text-gray-600">{page + 1} / {totalPages}</div>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-1 rounded bg-white border text-sm disabled:opacity-50"
              >Siguiente</button>
            </div>
          </div>
        </section>
      </div>
      {/* Carrito flotante */}
      <div className="fixed bottom-5 right-5 z-40">
        <button onClick={() => cart?.setIsOpen && cart.setIsOpen(true)} className="relative bg-primary text-white p-3 rounded-full shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 8h14l-2-8M9 21a1 1 0 100-2 1 1 0 000 2zm6 0a1 1 0 100-2 1 1 0 000 2z" /></svg>
          {cart?.count > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 rounded-full text-xs w-6 h-6 flex items-center justify-center">{cart.count}</span>
          )}
        </button>
      </div>
      <CartDrawer tableId={tableId} tableNumber={parseInt(tableNumber, 10)} />
    </div>
  )
}

