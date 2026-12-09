import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { X } from 'lucide-react'

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const sumarDias = (fechaISO, dias) => {
  const [y, m, d] = fechaISO.split('-').map(Number)
  const fecha = new Date(y, m - 1, d + dias)
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

export default function ModalRegistrarPago({ socio, onClose, onGuardado }) {
  const [planes, setPlanes] = useState([])
  const [tiposPago, setTiposPago] = useState([])
  const [tarifas, setTarifas] = useState([])

  const [planId, setPlanId] = useState('')
  const [tipoPagoId, setTipoPagoId] = useState('')
  const [fechaInicio, setFechaInicio] = useState(() => {
    const hoy = hoyISO()
    return socio.fecha_vencimiento && socio.fecha_vencimiento > hoy
      ? socio.fecha_vencimiento
      : hoy
  })
  const [fechaVencimiento, setFechaVencimiento] = useState('')
  const [medioPago, setMedioPago] = useState('EFECTIVO')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargarOpciones = async () => {
      const [{ data: dataPlanes }, { data: dataTipos }, { data: dataTarifas }] = await Promise.all([
        supabase.from('planes').select('*').eq('activo', true).order('precio_mensual'),
        supabase.from('tipos_pago').select('*').eq('activo', true).order('cantidad_meses'),
        supabase.from('tarifas').select('*'),
      ])

      if (dataPlanes?.length) {
        setPlanes(dataPlanes)
        setPlanId(dataPlanes[0].id)
      }
      if (dataTipos?.length) {
        setTiposPago(dataTipos)
        setTipoPagoId(dataTipos[0].id)
      }
      if (dataTarifas?.length) {
        setTarifas(dataTarifas)
      }
    }
    cargarOpciones()
  }, [])

  // Calcula fecha de vencimiento cuando cambia tipo de pago o fecha de inicio
  useEffect(() => {
    const tipo = tiposPago.find((t) => t.id === tipoPagoId)
    if (!tipo || !fechaInicio) return
    setFechaVencimiento(sumarDias(fechaInicio, Number(tipo.duracion_dias)))
  }, [tipoPagoId, fechaInicio, tiposPago])

  // Tarifa inmutable según el plan y tipo de pago seleccionados
  const tarifaActual = tarifas.find(
    (t) => t.plan_id === planId && t.tipo_pago_id === tipoPagoId
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!tarifaActual) return

    setLoading(true)
    setError(null)

    const { error: dbError } = await supabase.from('pagos').insert([
      {
        socio_id: socio.id,
        plan_id: planId,
        tipo_pago_id: tipoPagoId,
        fecha_pago: hoyISO(),
        fecha_inicio: fechaInicio,
        fecha_vencimiento: fechaVencimiento,
        monto_cobrado: Number(tarifaActual.precio),
        medio_pago: medioPago,
        estado: 'PAGADO',
      },
    ])

    if (dbError) {
      setError('No se pudo registrar el pago. Revisá los datos.')
      setLoading(false)
      return
    }

    onGuardado()
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Registrar Pago</h2>
            <p className="text-xs text-slate-400">
              {socio.nombre_completo} (DNI: {socio.dni})
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {error && <p className="text-sm text-red-400 bg-red-950/50 p-2 rounded">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm text-slate-400 mb-1">Plan</label>
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              {planes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-slate-400 mb-1">Tipo de Pago</label>
            <select
              value={tipoPagoId}
              onChange={(e) => setTipoPagoId(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              {tiposPago.map((t) => {
                const tarifaOpt = tarifas.find(
                  (tar) => tar.plan_id === planId && tar.tipo_pago_id === t.id
                )
                const precioTexto = tarifaOpt
                  ? ` — $${Number(tarifaOpt.precio).toLocaleString('es-AR')}`
                  : ' — Sin tarifa'
                return (
                  <option key={t.id} value={t.id}>
                    {t.nombre}{precioTexto}
                  </option>
                )
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Inicio cobertura</label>
              <input
                type="date"
                required
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Vencimiento</label>
              <input
                type="date"
                required
                value={fechaVencimiento}
                onChange={(e) => setFechaVencimiento(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-400 mb-1">Medio de pago</label>
            <select
              value={medioPago}
              onChange={(e) => setMedioPago(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-emerald-500"
            >
              <option value="EFECTIVO">Efectivo</option>
              <option value="TRANSFERENCIA">Transferencia</option>
            </select>
          </div>

          {/* Resumen inmutable del monto */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm text-slate-400">Total a cobrar</span>
            {tarifaActual ? (
              <span className="text-xl font-bold text-emerald-400">
                ${Number(tarifaActual.precio).toLocaleString('es-AR')}
              </span>
            ) : (
              <span className="text-xs text-amber-400">
                Configurá esta tarifa en "Tarifas"
              </span>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !tarifaActual}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg text-sm disabled:opacity-50"
            >
              {loading ? 'Registrando...' : 'Confirmar Pago'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}