import React, { useState, useEffect, useRef } from 'react';
import { Patient } from '../types';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area
} from 'recharts';
import { 
  Activity, Heart, Thermometer, Droplets, ShieldAlert, Zap, 
  TrendingUp, TrendingDown, RefreshCw
} from 'lucide-react';
import { motion } from 'motion/react';

interface HealthDashboardProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
}

export default function HealthDashboard({
  patients,
  selectedPatientId,
  onSelectPatient
}: HealthDashboardProps) {
  const [ecgSignal, setEcgSignal] = useState<number[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  const selectedPatient = patients.find(p => p.id === selectedPatientId) || patients[0];
  const history = selectedPatient?.vitalsHistory || [];

  // Simulate an ECG Heartbeat sweep loop
  useEffect(() => {
    let index = 0;
    const ecgBasePattern = [0, 0, 0.05, 0.1, 0, -0.05, -0.15, 1.2, -0.3, 0, 0.15, 0.25, 0.1, 0, 0, 0, 0, 0, 0, 0];
    const sequenceSize = ecgBasePattern.length;

    const interval = setInterval(() => {
      setEcgSignal(prev => {
        const nextVal = ecgBasePattern[index % sequenceSize] + (Math.random() - 0.5) * 0.04; // small noise
        index++;
        const updated = [...prev, nextVal];
        if (updated.length > 50) {
          updated.shift();
        }
        return updated;
      });
    }, 80);

    return () => clearInterval(interval);
  }, [selectedPatientId]);

  const currentVitals = history[history.length - 1];

  // Map values for Recharts
  const chartData = history.map(v => ({
    time: v.timestamp,
    'Freq. Cardíaca': v.heartRate,
    'Sistólica': v.bloodPressureSystolic,
    'Diastólica': v.bloodPressureDiastolic,
    'Oxigênio SpO2': v.bloodOxygen,
    'Glicose': v.bloodGlucose
  }));

  const ecgPathString = ecgSignal
    .map((val, idx) => {
      const x = (idx / 50) * 100; // percent width
      const y = 50 - val * 30; // centered heights
      return `${idx === 0 ? 'M' : 'L'} ${x}% ${y}`;
    })
    .join(' ');

  const getRiskGradientAndStatus = (risk: string) => {
    switch (risk) {
      case 'Critical':
      case 'Crítico':
        return { text: 'ATENÇÃO CRÍTICA NECESSÁRIA', color: 'text-rose-600', bg: 'bg-rose-50 border-rose-100' };
      case 'High':
      case 'Alto':
        return { text: 'SINALIZAÇÃO DE RISCO ALTO', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-100' };
      case 'Medium':
      case 'Médio':
        return { text: 'ESTADO DE PRECAUÇÃO ELEVADO', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-100' };
      default:
        return { text: 'CONVENÇÃO CLÍNICA ESTÁVEL', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-100' };
    }
  };

  const riskProfile = getRiskGradientAndStatus(selectedPatient?.riskLevel || 'Low');

  return (
    <div id="telemetry_dashboard_root" className="grid grid-cols-1 xl:grid-cols-12 gap-6 h-full p-1 text-xs">
      
      {/* Sidebar selection & Active Stats (xl:col-span-4) */}
      <div className="xl:col-span-4 flex flex-col gap-5 h-full">
        {/* Patient Selection Dropdown */}
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2.5">Monitoramento de Paciente Ativo</label>
          <select
            id="dashboard_patient_select"
            value={selectedPatientId}
            onChange={(e) => onSelectPatient(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-hidden font-semibold text-slate-705"
          >
            {patients.map(p => (
              <option key={p.id} value={p.id}>{p.name} (Prontuário: {p.id.toUpperCase()})</option>
            ))}
          </select>
        </div>

        {/* Live Cardiac Waveform Indicator (ECG Card) */}
        <div className="bg-slate-950 border border-slate-900 rounded-3xl p-5 shadow-lg flex flex-col justify-between flex-1 min-h-[160px]">
          <div className="flex justify-between items-center pb-2 border-b border-slate-900">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[9px] font-bold font-mono tracking-widest text-emerald-500 uppercase">Eletrocardiograma (ECG Vago)</span>
            </div>
            <div className="flex items-center gap-1 font-mono text-xs font-bold text-slate-400">
              <span className="text-emerald-500 font-black">{currentVitals?.heartRate || '75'}</span> bpm
            </div>
          </div>

          {/* ECG waveform render area */}
          <div className="h-20 my-4 relative overflow-hidden bg-slate-950 rounded-xl flex items-center">
            {/* Grid scan lines backgrounds */}
            <div className="absolute inset-0 grid grid-cols-10 grid-rows-4 opacity-[0.03] border border-slate-700 pointer-events-none">
              {Array.from({ length: 40 }).map((_, i) => (
                <div key={i} className="border border-slate-500" />
              ))}
            </div>

            <svg className="w-full h-full stroke-emerald-450 stroke-[2px] fill-none overflow-visible">
              <path d={ecgPathString} />
            </svg>

            {/* Sweep lasers */}
            <div className="absolute top-0 bottom-0 right-0 w-20 bg-gradient-to-l from-emerald-500/10 via-teal-500/5 to-transparent animate-pulse pointer-events-none" />
          </div>

          <div className="flex justify-between text-[8px] text-slate-500 font-mono font-bold uppercase">
            <span>RITMO: SINUSAL</span>
            <span>VELOCIDADE: 25mm/s</span>
            <span>ESTABILIDADE: 1.0mV</span>
          </div>
        </div>

        {/* Patient Urgency / Guard banner */}
        <div className={`p-5 rounded-3xl border border-dashed flex flex-col gap-2 ${riskProfile.bg}`}>
          <div className="flex items-center gap-2">
            <ShieldAlert className={`w-5 h-5 ${riskProfile.color}`} />
            <h4 className={`text-xs font-black uppercase tracking-wider ${riskProfile.color}`}>
              {riskProfile.text}
            </h4>
          </div>
          <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
            Ficha de prontuário reportando tipo sanguíneo <strong className="text-slate-900">{selectedPatient?.bloodType || 'Não informado'}</strong>. 
            Alergias conhecidas: <span className="underline font-bold text-slate-800">{selectedPatient?.allergies.join(', ') || 'Nenhuma alergia relatada'}</span>. 
            Sensores biométricos ativos e atualizados no banco de dados.
          </p>
        </div>
      </div>

      {/* Main Graph Bento Area (xl:col-span-8) */}
      <div className="xl:col-span-8 flex flex-col gap-5 h-full overflow-y-auto pr-1 pb-2">
        {/* Recharts Vital history graphs */}
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex-1 min-h-[300px] flex flex-col">
          <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-605" />
                Tendência Cardiorrespiratória (Sinais Vitais)
              </h3>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Histórico cronológico de exames vitais do paciente</span>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-teal-500" /> Pulso (bpm)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-cyan-500" /> Oxigênio (%)
              </span>
            </div>
          </div>

          {chartData.length > 0 ? (
            <div className="flex-1 w-full min-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <YAxis stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', background: '#1e293b', border: 'none', color: '#fff', fontSize: '10px', fontFamily: 'monospace' }} 
                  />
                  <Line type="monotone" dataKey="Freq. Cardíaca" stroke="#14b8a6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="Oxigênio SpO2" stroke="#06b6d4" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center py-20 text-slate-400 text-xs font-semibold">
              Sem dados históricos disponíveis. Registre sinais vitais na aba de Pacientes.
            </div>
          )}
        </div>

        {/* Secondary metric chart: BP & Glucose */}
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex-1 min-h-[300px] flex flex-col">
          <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-cyan-605" />
                Pressão Arterial e Glicemia Capilar
              </h3>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Carga de pico sistólico e diastólico correlacionados com Glicose</span>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500" /> Pressão mmHg
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Glicose mg/dL
              </span>
            </div>
          </div>

          {chartData.length > 0 ? (
            <div className="flex-1 w-full min-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <defs>
                    <linearGradient id="colorBP" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorGl" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <YAxis stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', background: '#1e293b', border: 'none', color: '#fff', fontSize: '10px', fontFamily: 'monospace' }} 
                  />
                  <Area type="monotone" dataKey="Sistólica" stroke="#6366f1" fillOpacity={1} fill="url(#colorBP)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="Glicose" stroke="#f43f5e" fillOpacity={1} fill="url(#colorGl)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center py-20 text-slate-400 text-xs font-semibold">
              Sem carregamento de gráficos. Registre Glicemia e Pressão Arterial.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
