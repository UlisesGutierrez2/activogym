import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Search, LogOut, MessageCircle, UserPlus, DollarSign, Settings, Wallet } from 'lucide-react'
import ModalNuevoSocio from './ModalNuevoSocio'
import ModalRegistrarPago from './ModalRegistrarPago'
import ModalTarifas from './ModalTarifas'
import ModalCaja from './ModalCaja'

const SEMAFORO_CONFIG = {
  AL_DIA: { label: 'Al día', style: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  POR_VENCER: { label: 'Por vencer', style: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  VENCIDO: { label: 'Vencido', style: 'bg-red-500/20 text-red-400 border-red-500/30' },
  ADEUDADO: { label: 'Adeudado', style: 'bg-rose-500/20 text-rose-400 border-rose-500/30' },
  SIN_PAGOS: { label: 'Sin pagos', style: 'bg-slate-500/20 text-slate-400 border-slate-500/30' },
}

export default function Dashboard() {
  const [socios, setSocios] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('TODOS')
  const [loading, setLoading] = useState(true)

  // Estados de los 3 modales
  const [mostrarNuevoSocio, setMostrarNuevoSocio] = useState(false)
  const [socioACobrar, setSocioACobrar] = useState(null)
  const [mostrarTarifas, setMostrarTarifas] = useState(false)
  const [mostrarCaja, setMostrarCaja] = useState(false)

  const cargarSocios = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('vista_estado_socios')
      .select('*')
      .order('nombre_completo', { ascending: true })

    if (!error && data) setSocios(data)
    setLoading(false)
  }

  useEffect(() => {
    cargarSocios()
  }, [])

  const sociosFiltrados = socios.filter((s) => {
    const coincideTexto =
      s.nombre_completo.toLowerCase().includes(busqueda.toLowerCase()) ||
      s.dni.includes(busqueda)
    const coincideEstado = filtroEstado === 'TODOS' || s.semaforo === filtroEstado
    return coincideTexto && coincideEstado
  })

  const generarLinkWhatsApp = (socio) => {
    if (!socio.telefono) return null
    const tel = socio.telefono.replace(/\D/g, '')
    const mensaje =
      socio.semaforo === 'VENCIDO'
        ? `Hola ${socio.nombre_completo}! Te escribimos del gimnasio para avisarte que tu cuota venció el ${socio.fecha_vencimiento}. ¡Te esperamos!`
        : `Hola ${socio.nombre_completo}! Te recordamos que tu cuota del gimnasio vence el ${socio.fecha_vencimiento}.`
    return `https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`
  }

  const contadores = {
    AL_DIA: socios.filter((s) => s.semaforo === 'AL_DIA').length,
    POR_VENCER: socios.filter((s) => s.semaforo === 'POR_VENCER').length,
    VENCIDO: socios.filter((s) => s.semaforo === 'VENCIDO' || s.semaforo === 'ADEUDADO').length,
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-bold">Panel de Socios</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMostrarNuevoSocio(true)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              <UserPlus size={18} /> Nuevo Socio
            </button>
            <button
              onClick={() => setMostrarTarifas(true)}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-sm"
            >
              <Settings size={18} /> Tarifas
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg text-sm"
            >
              <LogOut size={18} />
            </button>
            <button
              onClick={() => setMostrarCaja(true)}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-sm"
            >
              <Wallet size={18} /> Caja
            </button>
          </div>
        </header>

        {/* Tarjetas Semáforo */}
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => setFiltroEstado(filtroEstado === 'AL_DIA' ? 'TODOS' : 'AL_DIA')}
            className={`p-4 rounded-xl border text-left transition ${filtroEstado === 'AL_DIA' ? 'border-emerald-400 bg-emerald-950/40' : 'border-slate-800 bg-slate-900'}`}
          >
            <p className="text-xs text-slate-400">Al día</p>
            <p className="text-2xl font-bold text-emerald-400">{contadores.AL_DIA}</p>
          </button>
          <button
            onClick={() => setFiltroEstado(filtroEstado === 'POR_VENCER' ? 'TODOS' : 'POR_VENCER')}
            className={`p-4 rounded-xl border text-left transition ${filtroEstado === 'POR_VENCER' ? 'border-amber-400 bg-amber-950/40' : 'border-slate-800 bg-slate-900'}`}
          >
            <p className="text-xs text-slate-400">Por vencer (5 días)</p>
            <p className="text-2xl font-bold text-amber-400">{contadores.POR_VENCER}</p>
          </button>
          <button
            onClick={() => setFiltroEstado(filtroEstado === 'VENCIDO' ? 'TODOS' : 'VENCIDO')}
            className={`p-4 rounded-xl border text-left transition ${filtroEstado === 'VENCIDO' ? 'border-red-400 bg-red-950/40' : 'border-slate-800 bg-slate-900'}`}
          >
            <p className="text-xs text-slate-400">Vencidos / Deuda</p>
            <p className="text-2xl font-bold text-red-400">{contadores.VENCIDO}</p>
          </button>
        </div>

        {/* Buscador */}
        <div className="relative">
          <Search className="absolute left-3 top-3 text-slate-500" size={18} />
          <input
            type="text"
            placeholder="Buscar por nombre o DNI..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Listado */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          {loading ? (
            <p className="p-6 text-center text-slate-400">Cargando socios...</p>
          ) : sociosFiltrados.length === 0 ? (
            <p className="p-6 text-center text-slate-400">No hay socios para mostrar.</p>
          ) : (
            <div className="divide-y divide-slate-800">
              {sociosFiltrados.map((socio) => {
                const badge = SEMAFORO_CONFIG[socio.semaforo] || SEMAFORO_CONFIG.SIN_PAGOS
                const waLink = generarLinkWhatsApp(socio)

                return (
                  <div key={socio.id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-800/40">
                    <div>
                      <p className="font-semibold text-white">{socio.nombre_completo}</p>
                      <p className="text-xs text-slate-400">
                        DNI: {socio.dni} • Vence: {socio.fecha_vencimiento || 'Sin pagos'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${badge.style}`}>
                        {badge.label}
                      </span>

                      <button
                        onClick={() => setSocioACobrar(socio)}
                        className="p-2 bg-slate-800 hover:bg-emerald-600 text-slate-200 rounded-lg transition"
                        title="Registrar pago"
                      >
                        <DollarSign size={16} />
                      </button>

                      {waLink && (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 bg-slate-800 hover:bg-green-600 text-slate-200 rounded-lg transition"
                          title="Enviar recordatorio por WhatsApp"
                        >
                          <MessageCircle size={16} />
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modales */}
      {mostrarNuevoSocio && (
        <ModalNuevoSocio
          onClose={() => setMostrarNuevoSocio(false)}
          onGuardado={cargarSocios}
        />
      )}

      {socioACobrar && (
        <ModalRegistrarPago
          socio={socioACobrar}
          onClose={() => setSocioACobrar(null)}
          onGuardado={cargarSocios}
        />
      )}

      {mostrarTarifas && (
        <ModalTarifas onClose={() => setMostrarTarifas(false)} />
      )}

      {mostrarCaja && <ModalCaja onClose={() => setMostrarCaja(false)} />}
    </div>
  )
}