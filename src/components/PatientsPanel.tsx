import React, { useState } from 'react';
import { Patient, VitalRecord } from '../types';
import { 
  User, Search, AlertOctagon, ShieldAlert, Plus, CheckCircle, 
  ChevronRight, Phone, Mail, Activity, Thermometer, Droplets
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PatientsPanelProps {
  patients: Patient[];
  selectedPatient: Patient | null;
  onSelectPatient: (patient: Patient) => void;
  onAddPatient: (patient: Partial<Patient>) => Promise<any>;
  onLogVitals: (patientId: string, vitals: Partial<VitalRecord>) => Promise<any>;
}

export default function PatientsPanel({
  patients,
  selectedPatient,
  onSelectPatient,
  onAddPatient,
  onLogVitals
}: PatientsPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('Todos');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showVitalModal, setShowVitalModal] = useState(false);

  // New Patient Form State - Localized
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('');
  const [newGender, setNewGender] = useState<'Masculino' | 'Feminino' | 'Outro'>('Masculino');
  const [newBloodType, setNewBloodType] = useState('O+');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newConditions, setNewConditions] = useState('');
  const [newAllergies, setNewAllergies] = useState('');

  // New Vital State
  const [vitalHeartRate, setVitalHeartRate] = useState('75');
  const [vitalBPMax, setVitalBPMax] = useState('120');
  const [vitalBPMin, setVitalBPMin] = useState('80');
  const [vitalOxygen, setVitalOxygen] = useState('98');
  const [vitalTemp, setVitalTemp] = useState('36.6');
  const [vitalGlucose, setVitalGlucose] = useState('90');

  const filteredPatients = patients.filter(patient => {
    const matchesSearch = patient.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          patient.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Support localized/mapping risk levels filter
    let mRisk = false;
    if (riskFilter === 'Todos') {
      mRisk = true;
    } else if (riskFilter === 'Baixo' && (patient.riskLevel === 'Low' || patient.riskLevel === 'Baixo')) {
      mRisk = true;
    } else if (riskFilter === 'Médio' && (patient.riskLevel === 'Medium' || patient.riskLevel === 'Médio')) {
      mRisk = true;
    } else if (riskFilter === 'Alto' && (patient.riskLevel === 'High' || patient.riskLevel === 'Alto')) {
      mRisk = true;
    } else if (riskFilter === 'Crítico' && (patient.riskLevel === 'Critical' || patient.riskLevel === 'Crítico')) {
      mRisk = true;
    }
    return matchesSearch && mRisk;
  });

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newAge) return;

    await onAddPatient({
      name: newName,
      age: parseInt(newAge),
      gender: newGender,
      bloodType: newBloodType,
      email: newEmail,
      phone: newPhone,
      conditions: newConditions.split(',').map(s => s.trim()).filter(Boolean),
      allergies: newAllergies.split(',').map(s => s.trim()).filter(Boolean),
      vitalsHistory: []
    });

    // Reset Form
    setNewName('');
    setNewAge('');
    setNewEmail('');
    setNewPhone('');
    setNewConditions('');
    setNewAllergies('');
    setShowAddForm(false);
  };

  const handleCreateVital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    await onLogVitals(selectedPatient.id, {
      heartRate: parseInt(vitalHeartRate),
      bloodPressureSystolic: parseInt(vitalBPMax),
      bloodPressureDiastolic: parseInt(vitalBPMin),
      bloodOxygen: parseInt(vitalOxygen),
      temperature: parseFloat(vitalTemp),
      bloodGlucose: parseInt(vitalGlucose)
    });

    setShowVitalModal(false);
  };

  const currentVitals = selectedPatient?.vitalsHistory?.[selectedPatient.vitalsHistory.length - 1];

  const mapRiskLabel = (risk: string) => {
    switch(risk) {
      case 'Critical': return 'Crítico';
      case 'High': return 'Alto';
      case 'Medium': return 'Médio';
      case 'Low': return 'Baixo';
      default: return risk;
    }
  };

  return (
    <div id="patients_panel_root" className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full p-1 text-xs">
      
      {/* Directory Menu (Left) */}
      <div className="lg:col-span-1 bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex flex-col h-[750px]">
        <div className="flex items-center justify-between mb-5">
          <h2 id="patients_directory_title" className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
            <User className="w-5 h-5 text-teal-605" />
            Agenda de Pacientes
          </h2>
          <button 
            id="register_patient_btn"
            onClick={() => setShowAddForm(!showAddForm)}
            className="p-1.5 bg-teal-50 text-teal-700 hover:bg-teal-605 hover:text-white rounded-xl transition-all flex items-center gap-1 font-bold font-mono tracking-wider px-3"
          >
            <Plus className="w-4 h-4" />
            Cadastrar
          </button>
        </div>

        {/* Localized Filters */}
        <div className="space-y-3 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input 
              id="patient_search_input"
              type="text"
              placeholder="Filtre por nome ou e-mail..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {['Todos', 'Baixo', 'Médio', 'Alto', 'Crítico'].map((level) => (
              <button
                key={level}
                id={`filter_risk_${level.toLowerCase()}`}
                onClick={() => setRiskFilter(level)}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                  riskFilter === level 
                    ? 'bg-teal-605 text-white shadow-xs' 
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Directory List of Patients */}
        <div className="flex-1 overflow-y-auto pr-1">
          <AnimatePresence mode="wait">
            {showAddForm ? (
              <motion.form 
                key="add-form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handleCreatePatient}
                className="space-y-3 bg-slate-50 rounded-2xl p-4 border border-slate-200"
              >
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest pb-1 border-b border-slate-200">Novo Paciente</h3>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase">Nome Completo *</label>
                  <input type="text" required value={newName} onChange={e => setNewName(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 focus:outline-hidden" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Idade *</label>
                    <input type="number" required value={newAge} onChange={e => setNewAge(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Gênero</label>
                    <select value={newGender} onChange={e => setNewGender(e.target.value as any)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden font-semibold">
                      <option value="Masculino">Masculino</option>
                      <option value="Feminino">Feminino</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Grupo Sanguíneo</label>
                    <input type="text" value={newBloodType} onChange={e => setNewBloodType(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden font-mono font-bold text-teal-800" placeholder="O+" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Telefone/Celular</label>
                    <input type="text" value={newPhone} onChange={e => setNewPhone(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden" placeholder="+55 (11)..." />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase">E-mail de Contato</label>
                  <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden text-slate-705" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase">Comorbidades (separadas por vírgula)</label>
                  <input type="text" value={newConditions} onChange={e => setNewConditions(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden" placeholder="Hipertensão, Diabetes, etc." />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase">Alergias graves (separadas por vírgula)</label>
                  <input type="text" value={newAllergies} onChange={e => setNewAllergies(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden" placeholder="Penicilina, Aspirina, Dipirona" />
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setShowAddForm(false)} className="w-1/2 py-2 border border-slate-200 text-slate-500 rounded-xl text-[11px] font-bold hover:bg-slate-100 transition-all">Cancelar</button>
                  <button type="submit" className="w-1/2 py-2 bg-teal-605 text-white hover:bg-teal-700 rounded-xl text-[11px] font-bold shadow-xs transition-all">Registrar Ficha</button>
                </div>
              </motion.form>
            ) : (
              <motion.div key="list" className="space-y-2">
                {filteredPatients.map((patient) => {
                  const isCurSelected = selectedPatient?.id === patient.id;
                  const curRisk = mapRiskLabel(patient.riskLevel);
                  const riskColor = 
                    curRisk === 'Crítico' || curRisk === 'Critical' ? 'bg-rose-500' :
                    curRisk === 'Alto' || curRisk === 'High' ? 'bg-orange-500' :
                    curRisk === 'Médio' || curRisk === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500';

                  return (
                    <button
                      key={patient.id}
                      id={`patient_card_${patient.id}`}
                      onClick={() => onSelectPatient(patient)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                        isCurSelected 
                          ? 'bg-teal-50/50 border-teal-200 shadow-xs' 
                          : 'bg-white hover:bg-slate-50/80 border-slate-100'
                      }`}
                    >
                      <img 
                        src={patient.avatar} 
                        alt={patient.name} 
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 flex-shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <h4 className="text-xs font-black text-slate-800 truncate">{patient.name}</h4>
                          <span className="text-[9px] font-bold text-slate-400">ID: {patient.id.toUpperCase()}</span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-[10px] text-slate-500 truncate font-semibold">{patient.age} anos • {patient.gender === 'Female' ? 'Feminino' : (patient.gender === 'Male' ? 'Masculino' : patient.gender)} • {patient.bloodType}</p>
                          <span className={`px-2 py-0.5 rounded-lg text-[8.5px] font-bold text-white uppercase flex items-center gap-0.5 ${riskColor}`}>
                            {mapRiskLabel(patient.riskLevel)}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-slate-300 flex-shrink-0 transition-transform ${isCurSelected ? 'translate-x-0.5 text-teal-600' : ''}`} />
                    </button>
                  );
                })}

                {filteredPatients.length === 0 && (
                  <div className="text-center py-10">
                    <p className="text-xs text-slate-400 font-semibold">Nenhum paciente localizado.</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Detail Column (Spans 2 columns on desktop) */}
      <div className="lg:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-[750px]">
        {selectedPatient ? (
          <div className="flex flex-col h-full">
            {/* Patient Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <img 
                  src={selectedPatient.avatar} 
                  alt={selectedPatient.name} 
                  className="w-14 h-14 rounded-full object-cover border-2 border-teal-500/20"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-sm font-black text-slate-800 uppercase">{selectedPatient.name}</h2>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg text-[9px] font-bold">Ficha Ativa</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> {selectedPatient.phone}</span>
                    <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {selectedPatient.email}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  id="log_vitals_btn"
                  onClick={() => setShowVitalModal(true)}
                  className="px-3 py-1.5 bg-teal-605 hover:bg-teal-700 text-white rounded-lg text-[10.5px] font-bold flex items-center gap-1.5 transition-all shadow-xs uppercase font-mono tracking-wider cursor-pointer animate-pulse"
                >
                  <Activity className="w-4 h-4 animate-bounce" />
                  Registrar Sinais Vitais
                </button>
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-5">
              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-150/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Freq. Cardíaca</span>
                <div className="flex items-baseline gap-1.5 mt-1.5">
                  <span className="text-lg font-black text-slate-850 font-mono">{currentVitals?.heartRate || '75'}</span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase font-mono">bpm</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9.5px]">
                  <Activity className="w-3 h-3 text-rose-500" />
                  <span className="text-slate-550 font-semibold">Ausculta de pulso</span>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-150/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pressão Arterial</span>
                <div className="flex items-baseline gap-1.5 mt-1.5">
                  <span className="text-lg font-black text-slate-850 font-mono">
                    {currentVitals ? `${currentVitals.bloodPressureSystolic}/${currentVitals.bloodPressureDiastolic}` : '120/80'}
                  </span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase font-mono">mmHg</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9.5px]">
                  <Droplets className="w-3 h-3 text-cyan-500" />
                  <span className="text-slate-555 font-semibold">Esfigmomanometria</span>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-150/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saturação SpO2</span>
                <div className="flex items-baseline gap-1.5 mt-1.5">
                  <span className="text-lg font-black text-slate-850 font-mono">{currentVitals?.bloodOxygen || '98'}</span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase font-mono">%</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9.5px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-slate-555 font-semibold">Oxímetro de pulso</span>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-150/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Temperatura</span>
                <div className="flex items-baseline gap-1.5 mt-1.5">
                  <span className="text-lg font-black text-slate-850 font-mono">{currentVitals?.temperature || '36.5'}</span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase font-mono">°C</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9.5px]">
                  <Thermometer className="w-3 h-3 text-amber-500" />
                  <span className="text-slate-555 font-semibold">Térmica corporal</span>
                </div>
              </div>
            </div>

            {/* Core Health Information Split */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-5 min-h-0 overflow-y-auto pr-1 pb-2">
              {/* Sidebar Info Section */}
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4">
                  <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2.5">Perfil de Admissão</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Status Clínico</span>
                      <span className="font-extrabold text-teal-800">Acompanhamento Ambulatorial</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Admitido em</span>
                      <span className="font-medium text-slate-800">{selectedPatient.entryDate}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100 pb-0">
                      <span className="text-slate-500">Sintoma Recente</span>
                      <span className="font-bold text-teal-700 max-w-[150px] text-right truncate">
                        {selectedPatient.recentSymptom || 'Ausente / Assintomático'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pre-existing Diagnoses */}
                <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4">
                  <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2.5">Histórico Clínico Pregresso</h3>
                  <div className="flex flex-wrap gap-1">
                    {selectedPatient.conditions.map((cond, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-teal-50 text-teal-700 border border-teal-150 rounded-lg text-[10px] font-semibold">
                        {cond}
                      </span>
                    ))}
                    {selectedPatient.conditions.length === 0 && (
                      <span className="text-slate-400 font-semibold italic">Nada consta.</span>
                    )}
                  </div>
                </div>

                {/* Severe Allergies banner */}
                <div className="bg-rose-50 border border-rose-150 rounded-2xl p-4">
                  <h3 className="text-[10px] font-black text-rose-800 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-650" />
                    Alergias Contraindicadas
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {selectedPatient.allergies.map((allergy, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-white text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold">
                        {allergy}
                      </span>
                    ))}
                    {selectedPatient.allergies.length === 0 && (
                      <span className="text-rose-650 font-bold italic">Sem alergias reportadas.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Historical Log Column */}
              <div className="border border-slate-150 bg-slate-50/20 rounded-2xl p-4 flex flex-col h-full overflow-hidden">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3.5 flex-shrink-0">
                  Histórico de Registros Vitais
                </h3>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {selectedPatient.vitalsHistory?.slice().reverse().map((vital, idx) => (
                    <div key={idx} className="bg-white border border-slate-150 p-2.5 rounded-xl flex justify-between items-center text-xs">
                      <div>
                        <div className="font-black text-slate-800 border-b border-slate-50 pb-0.5">{vital.timestamp}</div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] text-slate-500 mt-1">
                          <div>PA: <strong className="text-slate-700">{vital.bloodPressureSystolic}/{vital.bloodPressureDiastolic}</strong></div>
                          <div>SpO2: <strong className="text-slate-700">{vital.bloodOxygen}%</strong></div>
                          <div>Temp: <strong className="text-slate-700">{vital.temperature}°C</strong></div>
                          <div>Glic: <strong className="text-slate-700">{vital.bloodGlucose} mg/dL</strong></div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 text-[8.5px] block font-bold uppercase">Pulso</span>
                        <span className="text-xs font-black text-teal-600 font-mono">{vital.heartRate} bpm</span>
                      </div>
                    </div>
                  ))}

                  {(!selectedPatient.vitalsHistory || selectedPatient.vitalsHistory.length === 0) && (
                    <div className="text-center py-10">
                      <p className="text-slate-400 font-semibold italic">Sem registros anteriores.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <User className="w-12 h-12 text-slate-300 mb-3 animate-pulse" />
            <h3 className="text-xs font-black uppercase text-slate-400">Nenhum Paciente Selecionado</h3>
            <p className="text-slate-400 max-w-xs text-xs mt-1">Selecione um paciente na lista de prontuários à esquerda para ver o perfil completo e histórico.</p>
          </div>
        )}
      </div>

      {/* Vital Log Modal */}
      {showVitalModal && selectedPatient && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-slate-100 p-6 max-w-md w-full shadow-2xl"
          >
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-teal-605" />
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-800">Registrar Sinais Vitais - {selectedPatient.name}</h3>
            </div>

            <form onSubmit={handleCreateVital} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Frequência Cardíaca (bpm)</label>
                  <input type="number" value={vitalHeartRate} onChange={e => setVitalHeartRate(e.target.value)} required className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Saturação O2 SpO2 (%)</label>
                  <input type="number" value={vitalOxygen} onChange={e => setVitalOxygen(e.target.value)} required min="0" max="100" className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">PA Sistólica (Max mmHg)</label>
                  <input type="number" value={vitalBPMax} onChange={e => setVitalBPMax(e.target.value)} required className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">PA Diastólica (Min mmHg)</label>
                  <input type="number" value={vitalBPMin} onChange={e => setVitalBPMin(e.target.value)} required className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Temperatura Corporal (°C)</label>
                  <input type="number" step="0.1" value={vitalTemp} onChange={e => setVitalTemp(e.target.value)} required className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Glicemia Capilar (mg/dL)</label>
                  <input type="number" value={vitalGlucose} onChange={e => setVitalGlucose(e.target.value)} required className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono" />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowVitalModal(false)} className="w-1/2 py-2.5 border border-slate-200 text-slate-500 rounded-lg font-bold uppercase transition-all">Cancelar</button>
                <button type="submit" className="w-1/2 py-2.5 bg-teal-605 text-white hover:bg-teal-700 rounded-lg font-bold uppercase shadow-xs transition-all">Salvar Medição</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
