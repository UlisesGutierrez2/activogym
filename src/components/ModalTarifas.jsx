import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { X, Save } from 'lucide-react'

export default function ModalTarifas({ onClose }) {
  const [planes, setPlanes] = useState([])
  const [tiposPago, setTiposPago] = useState([])
  const [precios, setPrecios] = useState({}) // clave: `${planId}_${tipoPagoId}`
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    const cargarDatos = async () => {
      setLoading(true)
      const [{ data: dataPlanes }, { data: dataTipos }, { data: dataTarifas }] = await Promise.all([
        supabase.from('planes').select('*').eq('activo', true).order('precio_mensual'),
        supabase.from('tipos_pago').select('*').eq('activo', true).order('cantidad_meses'),
        supabase.from('tarifas').select('*'),
      ])

      if (dataPlanes) setPlanes(dataPlanes)
      if (dataTipos) setTiposPago(dataTipos)

      const mapa = {}
      dataTarifas?.forEach((t) => {
        mapa[`${t.plan_id}_${t.tipo_pago_id}`] = String(t.precio)
      })
      setPrecios(mapa)
      setLoading(false)
    }

    cargarDatos()
  }, [])

  const handleChange = (planId, tipoPagoId, valor) => {
    setPrecios((prev) => ({
      ...prev,
      [`${planId}_${tipoPagoId}`]: valor,
    }))
  }

  const handleGuardar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    setMensaje(null)

    const filas = []
    planes.forEach((plan) => {
      tiposPago.forEach((tipo) => {
        const val = precios[`${plan.id}_${tipo.id}`]
        if (val !== undefined && val !== '') {
          filas.push({
            plan_id: plan.id,
            tipo_pago_id: tipo.id,
            precio: Number(val),
          })
        }
      })
    })

    const { error } = await supabase
      .from('tarifas')
      .upsert(filas, { onConflict: 'plan_id,tipo_pago_id' })

    if (error) {
      setMensaje({ tipo: 'error', texto: 'Error al guardar las tarifas.' })
    } else {
      setMensaje({ tipo: 'ok', texto: 'Precios actualizados correctamente.' })
    }
    setGuardando(false)
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Lista de Precios (Tarifas)</h2>
            <p className="text-xs text-slate-400">
              Los cambios aplican solo a los nuevos pagos; el historial no se modifica.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {mensaje && (
          <p
            className={`text-sm p-2 rounded ${
              mensaje.tipo === 'ok'
                ? 'bg-emerald-950/60 text-emerald-400'
                : 'bg-red-950/60 text-red-400'
            }`}
          >
            {mensaje.texto}
          </p>
        )}

        {loading ? (
          <p className="text-center text-slate-400 py-8">Cargando tarifas...</p>
        ) : (
          <form onSubmit={handleGuardar} className="space-y-4 overflow-y-auto">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-4">Plan</th>
                    {tiposPago.map((tipo) => (
                      <th key={tipo.id} className="py-2 px-2 text-center">
                        {tipo.nombre}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {planes.map((plan) => (
                    <tr key={plan.id}>
                      <td className="py-3 pr-4 font-medium text-white whitespace-nowrap">
                        {plan.nombre}
                      </td>
                      {tiposPago.map((tipo) => {
                        const key = `${plan.id}_${tipo.id}`
                        return (
                          <td key={tipo.id} className="py-2 px-2">
                            <input
                              type="number"
                              min="0"
                              placeholder="-"
                              value={precios[key] ?? ''}
                              onChange={(e) => handleChange(plan.id, tipo.id, e.target.value)}
                              className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-right focus:outline-none focus:border-emerald-500"
                            />
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm"
              >
                Cerrar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg text-sm disabled:opacity-50"
              >
                <Save size={16} />
                {guardando ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}