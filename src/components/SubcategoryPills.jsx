import React from 'react'

export default function SubcategoryPills({ items = [], selectedId, onSelect }) {
  return (
    <div className="-mx-4 px-4">
      <div className="flex gap-3 overflow-x-auto py-2">
        {/* Todas */}
        <button
          onClick={() => onSelect(null)}
          className={`flex-shrink-0 w-20 flex flex-col items-center gap-1 p-2 rounded-lg ${selectedId === null ? 'bg-primary text-white' : 'bg-white text-gray-700 border'}`}
        >
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selectedId === null ? 'bg-primary-dark' : 'bg-gray-100'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 6h18M3 14h18M3 18h18" /></svg>
          </div>
          <div className="text-xs text-center">Todas</div>
        </button>

        {items.map((s) => {
          const id = s.id || s._id
          const active = selectedId === id
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              className={`flex-shrink-0 w-20 flex flex-col items-center gap-1 p-2 rounded-lg ${active ? 'bg-primary text-white' : 'bg-white text-gray-700 border'}`}
            >
              <div className={`w-10 h-10 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center ${active ? 'ring-2 ring-white' : ''}`}>
                {s.photoUrl ? (
                  <img src={s.photoUrl} alt={s.nombre} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-gray-400 text-xs">No foto</div>
                )}
              </div>
              <div className="text-xs text-center truncate w-full">{s.nombre}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
