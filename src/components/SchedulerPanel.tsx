import React, { useState } from 'react';
import { Patient, Appointment, Doctor } from '../types';
import { 
  Calendar as CalendarIcon, Clock, ChevronRight, Check, X,
  User, Plus, Heart, ShieldAlert, BadgeInfo, CheckCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SchedulerPanelProps {
  patients: Patient[];
  appointments: Appointment[];
  onBookAppointment: (app: Partial<Appointment>) => Promise<any>;
  onUpdateAppStatus: (appId: string, status: 'Scheduled' | 'Completed' | 'Cancelled' | 'Agendado' | 'Concluído' | 'Cancelado') => Promise<any>;
}

const AVAILABLE_DOCTORS: Doctor[] = [
  { id: 'doc-1', name: 'Dr. Julia Robert', specialty: 'Cardiologia Avançada', avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=120', availability: 'Ter-Qui, 09:00 - 16:00' },
  { id: 'doc-2', name: 'Dr. Marcus Alencar', specialty: 'Pneumologia & Alergias', avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120', availability: 'Seg-Qua, 10:00 - 15:00' },
  { id: 'doc-3', name: 'Dra. Sarah Campelo', specialty: 'Clínica Geral & Telemetria', avatar: 'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=120', availability: 'Seg-Sex, 08:30 - 12:00' }
];

export default function SchedulerPanel({
  patients,
  appointments,
  onBookAppointment,
  onUpdateAppStatus
}: SchedulerPanelProps) {
  const [showBookForm, setShowBookForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Agendado' | 'Concluído' | 'Cancelado'>('Todos');

  // Book Appointment State
  const [selectedPatId, setSelectedPatId] = useState('');
  const [appDate, setAppDate] = useState('2595-05-26'); // Dynamic evaluation
  const [appTime, setAppTime] = useState('14:00');
  const [appReason, setAppReason] = useState('');
  const [appType, setAppType] = useState<'Consulta' | 'Retorno' | 'Urgência'>('Consulta');

  // Load Date safely
  useState(() => {
    setAppDate(new Date().toISOString().split('T')[0]);
  });

  const mapStatusLabel = (status: string) => {
    switch (status) {
      case 'Scheduled': return 'Agendado';
      case 'Completed': return 'Concluído';
      case 'Cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const filteredAppointments = appointments.filter(app => {
    const normStat = mapStatusLabel(app.status);
    return statusFilter === 'Todos' || normStat === statusFilter;
  });

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatId || !appReason) return;

    const matchedPat = patients.find(p => p.id === selectedPatId);
    if (!matchedPat) return;

    await onBookAppointment({
      patientId: selectedPatId,
      patientName: matchedPat.name,
      date: appDate,
      time: appTime,
      reason: appReason,
      type: appType,
      status: 'Agendado'
    });

    // Reset Form
    setSelectedPatId('');
    setAppReason('');
    setShowBookForm(false);
  };

  const getStatusClasses = (status: string) => {
    const norm = mapStatusLabel(status);
    switch (norm) {
      case 'Concluído':
      case 'Completed':
        return 'bg-emerald-50 border-emerald-150 text-emerald-700';
      case 'Cancelado':
      case 'Cancelled':
        return 'bg-rose-50 border-rose-155 text-rose-700';
      default:
        return 'bg-teal-50 border-teal-150 text-teal-700';
    }
  };

  return (
    <div id="scheduler_panel_root" className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full p-1 text-xs">
      
      {/* Clinician Calendaring List (Left) */}
      <div className="lg:col-span-8 bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex flex-col h-[750px] overflow-hidden">
        <div className="flex justify-between items-center mb-5 flex-shrink-0">
          <div>
            <h2 id="scheduler_clinic_title" className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-teal-605" />
              Agenda Consolidada de Consultas
            </h2>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Configure datas, agende consultas e controle o fluxo de atendimento</span>
          </div>

          <button 
            id="scheduler_book_trigger"
            onClick={() => setShowBookForm(!showBookForm)}
            className="p-1.5 bg-teal-605 hover:bg-teal-700 text-white rounded-xl text-xs font-bold leading-none uppercase tracking-wide cursor-pointer flex items-center gap-1.5 transition-all shadow-xs shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nova Agenda
          </button>
        </div>

        {/* Filter slot status */}
        <div className="flex border-b border-slate-100 pb-3 mb-4 items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-1">
            {['Todos', 'Agendado', 'Concluído', 'Cancelado'].map((status) => (
              <button
                key={status}
                id={`scheduler_filter_${status.toLowerCase()}`}
                onClick={() => setStatusFilter(status as any)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                  statusFilter === status 
                    ? 'bg-teal-605 text-white shadow-xs' 
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase">{filteredAppointments.length} Registradas</span>
        </div>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3">
          <AnimatePresence mode="wait">
            {showBookForm ? (
              <motion.form 
                key="book-form"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                onSubmit={handleCreateAppointment}
                className="space-y-4 bg-slate-50 rounded-3xl p-5 border border-slate-200 text-xs"
              >
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest pb-1 border-b border-slate-200">
                  Agendar Novo Horário de Consulta
                </h3>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase">Escolha o Paciente Ativo</label>
                  <select 
                    id="book_patient_select"
                    required 
                    value={selectedPatId} 
                    onChange={e => setSelectedPatId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-705"
                  >
                    <option value="">-- Selecione a Ficha do Paciente --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.age} anos) [ID: {p.id.toUpperCase()}]</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Data</label>
                    <input type="date" required value={appDate} onChange={e => setAppDate(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Horário</label>
                    <input type="text" placeholder="14:00" required value={appTime} onChange={e => setAppTime(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Designação do Procedimento</label>
                    <select value={appType} onChange={e => setAppType(e.target.value as any)} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-teal-850">
                      <option value="Consulta">Consulta Clínica</option>
                      <option value="Retorno">Retorno de Diagnóstico</option>
                      <option value="Urgência">Acolhimento de Urgência</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase">Motivo Principal do Atendimento</label>
                  <input type="text" required value={appReason} onChange={e => setAppReason(e.target.value)} placeholder="Ex: Avaliação de exames laboratoriais, aferição complementar de PA..." className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800" />
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setShowBookForm(false)} className="w-1/2 py-2.5 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold uppercase transition-all">Cancelar</button>
                  <button type="submit" className="w-1/2 py-2.5 bg-teal-650 text-white hover:bg-teal-700 rounded-xl text-xs font-bold uppercase transition-all shadow-xs">Sincronizar no Calendário</button>
                </div>
              </motion.form>
            ) : (
              <motion.div key="schedules" className="space-y-2">
                {filteredAppointments.map((app) => {
                  const relativeColors = getStatusClasses(app.status);
                  return (
                    <div
                      key={app.id}
                      id={`scheduler_slot_${app.id}`}
                      className="bg-white border border-slate-150 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="bg-slate-100 text-slate-600 rounded-xl p-3 flex-shrink-0">
                          <User className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <h4 className="text-xs font-black text-slate-800">{app.patientName}</h4>
                            <span className="text-[9px] font-bold text-slate-400">Prontuário: {app.patientId.toUpperCase()}</span>
                          </div>
                          <p className="text-xs text-slate-500 font-semibold">{app.reason}</p>
                          <div className="flex gap-2 text-[10px] text-slate-500 mt-1 font-bold uppercase">
                            <span className="flex items-center gap-1 text-teal-600"><Clock className="w-3.5 h-3.5" /> {app.date} às {app.time}</span>
                            <span className="text-slate-300">•</span>
                            <span className="underline">{app.type === 'Consultation' ? 'Consulta' : (app.type === 'Follow-up' ? 'Retorno' : (app.type === 'Emergency' ? 'Urgência' : app.type))}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                        <span className={`px-2.5 py-1 text-[9px] font-bold rounded-lg border uppercase ${relativeColors}`}>
                          {mapStatusLabel(app.status)}
                        </span>

                        {(app.status === 'Scheduled' || app.status === 'Agendado') && (
                          <div className="flex items-center gap-1.5">
                            <button
                              id={`complete_slot_${app.id}`}
                              onClick={() => onUpdateAppStatus(app.id, 'Completed')}
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-600 hover:text-white rounded-full transition-all border border-emerald-100"
                              title="Finalizar consulta com carimbo"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              id={`cancel_slot_${app.id}`}
                              onClick={() => onUpdateAppStatus(app.id, 'Cancelled')}
                              className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-full transition-all border border-rose-100"
                              title="Cancelar consulta"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {filteredAppointments.length === 0 && (
                  <div className="text-center py-20 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    <BadgeInfo className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-bounce" />
                    <p className="text-xs text-slate-400 font-bold uppercase">Sem consultas cadastradas para este filtro.</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Available Doctor Staff cards (Right) */}
      <div className="lg:col-span-4 bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex flex-col h-[750px]">
        <h3 className="text-[10px] font-black text-slate-405 uppercase tracking-widest pb-3 border-b border-slate-100 mb-4 flex-shrink-0">
          Corpo Clínico Ativo
        </h3>

        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {AVAILABLE_DOCTORS.map((doc) => (
            <div key={doc.id} className="bg-slate-50 border border-slate-150 rounded-2xl p-4 flex items-center gap-3">
              <img 
                src={doc.avatar} 
                alt={doc.name} 
                className="w-11 h-11 rounded-full object-cover border border-slate-200"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0">
                <h4 className="text-xs font-black text-slate-800">{doc.name}</h4>
                <p className="text-[10.5px] text-teal-650 font-bold select-all">{doc.specialty}</p>
                <div className="flex items-center gap-1 text-[9px] text-slate-400 font-bold mt-1 uppercase">
                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                  {doc.availability}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
