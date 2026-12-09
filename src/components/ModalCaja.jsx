import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { X, Banknote, Landmark, TrendingUp } from 'lucide-react'

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

// Formatea '2026-12-01' -> 'Diciembre 2026' sin problemas de zona horaria
const formatearMes = (fechaISO) => {
  const [anio, mes] = fechaISO.split('-').map(Number)
  return `${MESES[mes - 1]} ${anio}`
}

const formatearPlata = (monto) => `$${Number(monto || 0).toLocaleString('es-AR')}`

export default function ModalCaja({ onClose }) {
  const [meses, setMeses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const cargarCaja = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('vista_caja_mensual')
        .select('*')
        .order('mes', { ascending: false })

      if (!error && data) setMeses(data)
      setLoading(false)
    }
    cargarCaja()
  }, [])

  const ultimoMes = meses[0]

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Caja Mensual</h2>
            <p className="text-xs text-slate-400">Resumen de ingresos cobrados por mes</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <p className="text-center text-slate-400 py-8">Cargando resumen...</p>
        ) : meses.length === 0 ? (
          <p className="text-center text-slate-400 py-8">Todavía no hay pagos registrados.</p>
        ) : (
          <div className="space-y-5 overflow-y-auto">
            {/* Tarjetas destacadas del mes más reciente */}
            {ultimoMes && (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Último período: {formatearMes(ultimoMes.mes)} ({ultimoMes.cantidad_pagos} pagos)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                      <TrendingUp size={15} className="text-emerald-400" />
                      <span>Total Recaudado</span>
                    </div>
                    <p className="text-2xl font-bold text-emerald-400">
                      {formatearPlata(ultimoMes.total_recaudado)}
                    </p>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                      <Banknote size={15} className="text-slate-300" />
                      <span>Efectivo</span>
                    </div>
                    <p className="text-xl font-bold text-white">
                      {formatearPlata(ultimoMes.total_efectivo)}
                    </p>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                      <Landmark size={15} className="text-slate-300" />
                      <span>Transferencia</span>
                    </div>
                    <p className="text-xl font-bold text-white">
                      {formatearPlata(ultimoMes.total_transferencia)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tabla histórica */}
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="py-3 px-4">Mes</th>
                    <th className="py-3 px-4 text-center">Pagos</th>
                    <th className="py-3 px-4 text-right">Efectivo</th>
                    <th className="py-3 px-4 text-right">Transferencia</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {meses.map((m) => (
                    <tr key={m.mes} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-medium text-white">
                        {formatearMes(m.mes)}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-300">
                        {m.cantidad_pagos}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-300">
                        {formatearPlata(m.total_efectivo)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-300">
                        {formatearPlata(m.total_transferencia)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-400">
                        {formatearPlata(m.total_recaudado)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}