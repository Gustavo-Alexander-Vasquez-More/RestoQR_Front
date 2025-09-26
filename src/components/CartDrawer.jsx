import React, { useState, useEffect } from 'react'
import { useCart } from '../utils/CartContext'
import { useApi } from '../utils/ApiContext'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

export default function CartDrawer({ tableId: propTableId, tableNumber: propTableNumber }) {
  const { items, isOpen, setIsOpen, updateQty, removeItem, total, clear } = useCart()
  const api = useApi()
  // preferir props; si no vienen, detectar desde query params
  const tableId = propTableId ? String(propTableId).padStart(2, '0') : (() => {
    try {
      const p = new URLSearchParams(window.location.search)
      return String(p.get('table') || p.get('tableId') || '02').padStart(2, '0')
    } catch (e) {
      return '02'
    }
  })()
  const tableNumber = (typeof propTableNumber === 'number' && !isNaN(propTableNumber)) ? propTableNumber : parseInt(tableId, 10)
  const [loading, setLoading] = useState(false)
  const [orderResult, setOrderResult] = useState(null)
  const [showNameModal, setShowNameModal] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [showConfirmationModal, setShowConfirmationModal] = useState(false)

  // cerrar el modal de confirmación automáticamente después de 4 segundos
  useEffect(() => {
    if (!showConfirmationModal) return
    const t = setTimeout(() => setShowConfirmationModal(false), 4000)
    return () => clearTimeout(t)
  }, [showConfirmationModal])

  function buildTicketHtml({ orderId, items, total, nameClient = 'Cliente QR', numberTable = 2 }) {
    const date = new Date().toLocaleString()
    const itemsRows = items.map(i => `
      <tr>
        <td style="padding:6px 8px;">${i.product.nameProduct}</td>
        <td style="padding:6px 8px; text-align:center;">${i.qty}</td>
        <td style="padding:6px 8px; text-align:right;">$${(i.product.price || 0).toFixed(2)}</td>
        <td style="padding:6px 8px; text-align:right;">$${((i.product.price || 0) * i.qty).toFixed(2)}</td>
      </tr>
    `).join('')

    const displayOrder = orderId ? `#${orderId}` : '—'
    return `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Ticket - ${orderId || ''}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; padding:20px; color:#111 }
            .brand { font-weight:700; font-size:18px; margin-bottom:6px }
            .muted { color:#666; font-size:12px }
            table { width:100%; border-collapse:collapse; margin-top:10px }
            td, th { border-top:1px dashed #ddd }
            .total { font-weight:700; font-size:16px; margin-top:12px }
          </style>
        </head>
        <body>
          <div class="brand">RestoQR</div>
          <div class="muted">Orden: ${displayOrder} · Fecha: ${date}</div>
          <div class="muted">Cliente: ${nameClient} · Mesa: ${numberTable}</div>

          <table>
            <thead>
              <tr>
                <th style="text-align:left; padding:6px 8px">Artículo</th>
                <th style="padding:6px 8px; text-align:center">Cant</th>
                <th style="padding:6px 8px; text-align:right">Precio</th>
                <th style="padding:6px 8px; text-align:right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>

          <div class="total">Total: $${(total || 0).toFixed(2)}</div>
          <div class="muted" style="margin-top:10px;">Gracias por su preferencia.</div>
        </body>
      </html>
    `
  }

  function openPrintWindow(html) {
    try {
      const w = window.open('', '_blank')
      if (!w) return
      w.document.write(html)
      w.document.close()
      w.focus()
      // intentar abrir diálogo de impresión
      w.print()
      // cerrar ventana después de un rato para no dejar pestañas abiertas
      setTimeout(() => w.close(), 1500)
    } catch (e) {
      console.error('No se pudo abrir la ventana de impresión', e)
    }
  }

  function downloadHtmlFile(html, filename = 'ticket.html') {
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  async function generatePdfFromHtml(html, filename = 'ticket.pdf') {
    try {
      // crear un contenedor temporal oculto
      const container = document.createElement('div')
      container.style.position = 'fixed'
      container.style.left = '-10000px'
      container.style.top = '0'
      container.style.width = '700px' // ancho razonable para captura
      container.style.background = '#ffffff'
      container.style.padding = '20px'
      container.innerHTML = html
      document.body.appendChild(container)

      // esperar un tick para que se renderice
      await new Promise(resolve => setTimeout(resolve, 50))

  const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff' })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
      const imgProps = pdf.getImageProperties(imgData)
  const pdfWidth = pdf.internal.pageSize.getWidth()
  // añadir margen en puntos (pt)
  const margin = 20
  const imgWidth = pdfWidth - margin * 2
  const imgHeight = (imgProps.height * imgWidth) / imgProps.width
  pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, imgHeight)
      pdf.save(filename)

      // limpiar
      container.remove()
    } catch (e) {
      console.error('Error generando PDF', e)
    }
  }

  async function handleCheckout(nameClientParam) {
    if (items.length === 0) return
    // require customer name
    const nameClient = (typeof nameClientParam === 'string' && nameClientParam.trim().length > 0) ? nameClientParam.trim() : null
    if (!nameClient) {
      alert('Por favor ingresa el nombre del cliente antes de continuar.')
      return
    }
    setLoading(true)
    try {
      // Construir products para el endpoint: enviar objetos de producto tal cual o ids.
      // Basado en ENDPOINTS.txt, POST /orders/create espera un Order con products (ProductOrderDTO).
      const productsPayload = items.map(i => ({ id: i.product.id || i.product._id, nameProduct: i.product.nameProduct, price: i.product.price, qty: i.qty }))
      const body = {
        nameClient: nameClient,
        numberTable: tableNumber || (parseInt(tableId, 10) || 2),
        products: productsPayload,
        status: 1,
        totalPrice: total
      }
  const res = await api.post('/orders/create', body)
  // respuesta: el Order creado
  // capturar snapshot de items y total antes de limpiar el carrito
  const itemsSnapshot = items.map(i => ({ ...i }))
  const totalSnapshot = total
  // ahora limpiar carrito
  clear()
  // no cerramos el drawer para que el usuario vea el mensaje
  // preferir numOrden (número de orden) si viene desde el backend
  const orderNumber = res.data?.numOrden || res.data?.id || null
  const result = { ok: true, orderNumber, items: itemsSnapshot, total: totalSnapshot, nameClient: body.nameClient, numberTable: body.numberTable }
  setOrderResult(result)
  // Mostrar modal de confirmación con el nombre del cliente
  setShowConfirmationModal(true)
  try {
    const key = `table_status_${String(tableId).padStart(2, '0')}`
    localStorage.setItem(key, 'Ocupada')
    window.dispatchEvent(new CustomEvent('tableStatusChanged', { detail: { status: 'Ocupada', tableId: String(tableId).padStart(2, '0') } }))
  } catch (e) {
    console.error('No se pudo actualizar estado de mesa en localStorage', e)
  }
  // generar y ofrecer descarga/impresión del ticket usando snapshots
    try {
  const html = buildTicketHtml({ orderId: orderNumber, items: itemsSnapshot, total: totalSnapshot, nameClient: body.nameClient, numberTable: body.numberTable })
  // Generar PDF y descargar (usar orderNumber si existe)
  const filename = `ticket-${orderNumber || Date.now()}.pdf`
    generatePdfFromHtml(html, filename)
  } catch (e) {
    console.error('Error generando ticket', e)
  }
    } catch (err) {
      console.error(err)
      alert('Error al crear la orden')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`fixed inset-0 z-50 pointer-events-none ${isOpen ? '' : 'opacity-0'} transition`}> 
      <div
        className={`absolute inset-0 bg-black/40 ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        onClick={() => {
          // no cerrar el drawer si ya hay una orden creada o si está el modal de confirmación
          if (orderResult || showConfirmationModal) return
          setIsOpen(false)
        }}
      />
      <aside className={`absolute right-0 top-0 h-full w-full max-w-sm bg-white shadow-xl transform ${isOpen ? 'translate-x-0' : 'translate-x-full'} transition-transform pointer-events-auto`}> 
        <div className="p-4 flex items-center justify-between border-b">
          <h3 className="font-semibold">Mi pedido</h3>
          <button onClick={() => setIsOpen(false)} className="text-gray-500">Cerrar</button>
        </div>
        <div className="p-4 overflow-y-auto h-[60vh]">
          {items.length === 0 ? (
            <div className="text-gray-500">Tu carrito está vacío.</div>
          ) : (
            items.map(i => (
              <div key={i.id} className="flex items-center gap-3 py-2 border-b">
                <div className="flex-1">
                  <div className="font-medium text-sm">{i.product.nameProduct}</div>
                  <div className="text-xs text-gray-500">${(i.product.price || 0).toFixed(2)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQty(i.id, i.qty - 1)} className="px-2 py-1 bg-gray-100 rounded">-</button>
                  <div className="text-sm">{i.qty}</div>
                  <button onClick={() => updateQty(i.id, i.qty + 1)} className="px-2 py-1 bg-gray-100 rounded">+</button>
                </div>
                <button onClick={() => removeItem(i.id)} className="text-red-500 text-sm ml-2">Eliminar</button>
              </div>
            ))
          )}
        </div>
        <div className="p-4 border-t">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm text-textMuted">Total</div>
            <div className="text-lg font-semibold">${total.toFixed(2)}</div>
          </div>
          {orderResult ? (
            <div className="bg-green-50 p-3 rounded text-sm">
              <div className="font-semibold">Orden creada</div>
                <div className="text-xs text-textMuted">Espere, le traeremos su pedido en breve.</div>
                {orderResult.orderNumber && <div className="mt-2 text-xs">Número de orden: <span className="font-medium">#{orderResult.orderNumber}</span></div>}
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      try {
                        const html = buildTicketHtml({ orderId: orderResult.orderNumber, items: orderResult.items || [], total: orderResult.total || 0, nameClient: orderResult.nameClient, numberTable: orderResult.numberTable })
                        const filename = `ticket-${orderResult.orderNumber || Date.now()}.pdf`
                        generatePdfFromHtml(html, filename)
                      } catch (e) {
                        console.error('Error generando ticket desde Drawer', e)
                      }
                    }}
                    className="px-3 py-2 bg-primary text-white rounded text-sm"
                  >
                    Descargar ticket
                  </button>
                  <button
                    onClick={() => {
                      try {
                        const html = buildTicketHtml({ orderId: orderResult.orderNumber, items: orderResult.items || [], total: orderResult.total || 0, nameClient: orderResult.nameClient, numberTable: orderResult.numberTable })
                        openPrintWindow(html)
                      } catch (e) {
                        console.error('Error imprimiendo ticket desde Drawer', e)
                      }
                    }}
                    className="px-3 py-2 bg-white border text-textMuted rounded text-sm"
                  >
                    Imprimir ticket
                  </button>
                </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => clear()} className="flex-1 py-2 bg-white border text-textMuted rounded">Vaciar</button>
              <button onClick={() => setShowNameModal(true)} disabled={loading} className={`flex-1 py-2 ${loading ? 'bg-gray-300' : 'bg-primary text-white'} rounded`}>
                {loading ? 'Procesando...' : 'Hacer pedido'}
              </button>
            </div>
          )}
        </div>
      </aside>
      {/* Modal para nombre del cliente */}
      {showNameModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/40 pointer-events-auto">
          <div className="bg-white p-4 rounded w-[90%] max-w-md">
            <h3 className="font-semibold mb-2">Nombre del cliente</h3>
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full border px-3 py-2 rounded mb-3" placeholder="Ej: Juan Pérez" />
            <div className="flex gap-2">
              <button onClick={() => setShowNameModal(false)} className="flex-1 py-2 bg-white border rounded">Cancelar</button>
              <button onClick={() => { setShowNameModal(false); handleCheckout(customerName); }} className="flex-1 py-2 bg-primary text-white rounded">Confirmar</button>
            </div>
          </div>
        </div>
      )}
      {/* Modal de confirmación después de crear la orden */}
      {showConfirmationModal && orderResult && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/40 pointer-events-auto">
          <div className="bg-white p-4 rounded w-[90%] max-w-sm text-center">
            <img src="https://cdn-icons-png.flaticon.com/512/5643/5643764.png" alt="listo" className="mx-auto mb-3 w-12 h-12" />
            <h3 className="font-semibold mb-2">Pedido enviado</h3>
            {orderResult.orderNumber && (
              <div className="text-sm mb-1">Número de orden: <span className="font-medium">#{orderResult.orderNumber}</span></div>
            )}
            <p className="text-sm mb-2">Cliente: <span className="font-medium">{orderResult.nameClient}</span></p>
            <p className="text-sm text-textMuted">Espere a que un mesero le traiga su pedido. Gracias por su preferencia.</p>
            <div className="mt-4 text-right">
              <button onClick={() => setShowConfirmationModal(false)} className="px-3 py-2 bg-primary text-white rounded">Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
