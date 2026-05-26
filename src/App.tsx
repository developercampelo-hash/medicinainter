import React, { useState, useEffect } from 'react';
import { Patient, Appointment, ScribeSession, TriageRecord, VitalRecord, UserSession } from './types';
import PatientsPanel from './components/PatientsPanel';
import SymptomTriage from './components/SymptomTriage';
import HealthDashboard from './components/HealthDashboard';
import MedicalScribe from './components/MedicalScribe';
import SchedulerPanel from './components/SchedulerPanel';
import AnamnesePanel from './components/AnamnesePanel';
import WelcomePortal from './components/WelcomePortal';
import ConfigurationPanel from './components/ConfigurationPanel';
import { authAdapter } from './lib/firebase';
import { 
  Heart, User, Activity, Clock, FileText, Calendar, 
  Settings, AlertCircle, Plus, Sparkles, Check, LogOut,
  Award, ShieldCheck, Clipboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type TabType = 'patients' | 'anamneses' | 'triage' | 'telemetry' | 'scribe' | 'scheduler' | 'config';

export default function App() {
  const [activeUser, setActiveUser] = useState<UserSession | null>(null);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [historicScribes, setHistoricScribes] = useState<ScribeSession[]>([]);
  const [historicTriages, setHistoricTriages] = useState<TriageRecord[]>([]);

  const [activeTab, setActiveTab] = useState<TabType>('patients');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [globalLoading, setGlobalLoading] = useState(true);

  // Check for existing active session on boot
  useEffect(() => {
    const session = authAdapter.getCurrentUser();
    if (session) {
      setActiveUser(session);
    }
    setGlobalLoading(false);
  }, []);

  // Fetch contextual clinical records once logged in
  const fetchAllData = async () => {
    if (!activeUser) return;
    try {
      setGlobalLoading(true);
      setErrorNotice(null);
      const [resPatients, resApps, resScribes, resTriages] = await Promise.all([
        fetch('/api/patients'),
        fetch('/api/appointments'),
        fetch('/api/reports/scribe'),
        fetch('/api/reports/triage')
      ]);

      if (!resPatients.ok || !resApps.ok) {
        throw new Error("Não foi possível carregar os registros da base de dados.");
      }

      const rawPatients: Patient[] = await resPatients.json();
      const rawApps: Appointment[] = await resApps.json();
      const rawScribes: ScribeSession[] = await resScribes.json();
      const rawTriages: TriageRecord[] = await resTriages.json();

      setPatients(rawPatients);
      setAppointments(rawApps);
      setHistoricScribes(rawScribes);
      setHistoricTriages(rawTriages);

      // Default selected patient logic
      if (rawPatients.length > 0) {
        if (activeUser.role === 'paciente') {
          // If logged user is a patient, automatically lock selection to their folder
          const linkedId = activeUser.patientIdLinked || '';
          const found = rawPatients.find(p => p.id === linkedId || p.email.toLowerCase() === activeUser.email.toLowerCase());
          if (found) {
            setSelectedPatientId(found.id);
          } else {
            setSelectedPatientId(rawPatients[0].id);
          }
        } else {
          if (!selectedPatientId) {
            setSelectedPatientId(rawPatients[0].id);
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorNotice(err.message || "Falha na comunicação com o banco de dados.");
    } finally {
      setGlobalLoading(false);
    }
  };

  useEffect(() => {
    if (activeUser) {
      fetchAllData();
      if (activeUser.role === 'paciente') {
        setActiveTab('telemetry');
      } else {
        setActiveTab('patients');
      }
    }
  }, [activeUser]);

  const handleLoginSuccess = (session: UserSession) => {
    setActiveUser(session);
  };

  const handleLogout = () => {
    authAdapter.logout();
    setActiveUser(null);
    setPatients([]);
    setAppointments([]);
    setSelectedPatientId('');
  };

  const handleSelectPatientId = (patId: string) => {
    setSelectedPatientId(patId);
  };

  const handleSelectPatientObj = (patient: Patient) => {
    setSelectedPatientId(patient.id);
  };

  // Patients - Add Patient
  const handleAddPatient = async (patientData: Partial<Patient>) => {
    try {
      setErrorNotice(null);
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patientData)
      });
      if (!res.ok) throw new Error("Não foi possível salvar os dados do paciente.");
      const newPat = await res.json();
      
      setPatients(prev => [...prev, newPat]);
      setSelectedPatientId(newPat.id);
      return newPat;
    } catch (err: any) {
      setErrorNotice(err.message);
      throw err;
    }
  };

  // Patients - Log Vitals
  const handleLogVitals = async (patientId: string, vitalRecord: Partial<VitalRecord>) => {
    try {
      setErrorNotice(null);
      const res = await fetch(`/api/patients/${patientId}/vitals`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vitalRecord)
      });
      if (!res.ok) throw new Error("Erro de processamento dosp sinais vitais.");
      const updatedPatient = await res.json();

      setPatients(prev => prev.map(p => p.id === patientId ? updatedPatient : p));
      return updatedPatient;
    } catch (err: any) {
      setErrorNotice(err.message);
      throw err;
    }
  };

  // Scheduler - Book Appointment
  const handleBookAppointment = async (appData: Partial<Appointment>) => {
    try {
      setErrorNotice(null);
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appData)
      });
      if (!res.ok) throw new Error("Erro no agendamento da consulta.");
      const newApp = await res.json();

      setAppointments(prev => [...prev, newApp]);
      return newApp;
    } catch (err: any) {
      setErrorNotice(err.message);
      throw err;
    }
  };

  // Scheduler - Modify Status
  const handleUpdateAppStatus = async (appId: string, status: any) => {
    try {
      setErrorNotice(null);
      const res = await fetch(`/api/appointments/${appId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error("Não foi possível atualizar o status.");
      const updatedApp = await res.json();

      setAppointments(prev => prev.map(a => a.id === appId ? updatedApp : a));
      return updatedApp;
    } catch (err: any) {
      setErrorNotice(err.message);
      throw err;
    }
  };

  // Scribe - Generate SOAP Card
  const handleGenerateSoap = async (text: string, patientId?: string, patientName?: string) => {
    try {
      setErrorNotice(null);
      const res = await fetch('/api/scribe/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, patientId, patientName })
      });
      if (!res.ok) throw new Error("Falha no Scribe Inteligente.");
      const soapAnalysis = await res.json();
      
      const resScribes = await fetch('/api/reports/scribe');
      const latestScribes = await resScribes.json();
      setHistoricScribes(latestScribes);

      return soapAnalysis;
    } catch (err: any) {
      setErrorNotice(err.message);
      throw err;
    }
  };

  // Triage - Perform Symptom Check
  const handleTriageCheck = async (symptomsText: string, patientId?: string, vitals?: any) => {
    try {
      setErrorNotice(null);
      const res = await fetch('/api/triage/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptomsText,
          patientId,
          patientName: patients.find(p => p.id === patientId)?.name,
          temp: vitals?.temp,
          hr: vitals?.hr,
          o2: vitals?.o2
        })
      });
      if (!res.ok) throw new Error("Erro no processamento da triagem secundária.");
      const triageReport = await res.json();

      const [resTriages, resPatients] = await Promise.all([
        fetch('/api/reports/triage'),
        fetch('/api/patients')
      ]);
      setHistoricTriages(await resTriages.json());
      setPatients(await resPatients.json());

      return triageReport;
    } catch (err: any) {
      setErrorNotice(err.message);
      throw err;
    }
  };

  const selectedPatient = patients.find(p => p.id === selectedPatientId) || patients[0];

  // Render Login Portal if not logged in
  if (!activeUser) {
    return (
      <WelcomePortal onLoginSuccess={handleLoginSuccess} />
    );
  }

  // Load doctor custom configurations from localStorage
  const activeAvatar = localStorage.getItem(`campelo_avatar_${activeUser.email}`) || activeUser.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120';
  const activeHeaderIcon = localStorage.getItem('campelo_header_icon') || 'heart';

  const renderHeaderIcon = () => {
    switch (activeHeaderIcon) {
      case 'activity':
        return <Activity className="w-5 h-5 text-white animate-pulse" />;
      case 'settings':
        return <Settings className="w-5 h-5 text-white animate-spin" style={{ animationDuration: '6s' }} />;
      case 'shield':
        return <ShieldCheck className="w-5 h-5 text-white" />;
      default:
        return <Heart className="w-5 h-5 text-white animate-pulse" />;
    }
  };

  const activeSpecialty = localStorage.getItem(`campelo_specialty_${activeUser.email}`) || 'A definir';
  const activeName = localStorage.getItem(`campelo_name_${activeUser.email}`) || activeUser.name;
  const activePronoun = localStorage.getItem(`campelo_pronoun_${activeUser.email}`) || activeUser.pronoun || 'Doutor';

  const formattedDoctorName = (() => {
    const cleanName = activeName.trim();
    if (/^(dr\.|dra\.)/i.test(cleanName)) {
      return cleanName;
    }
    const prefix = activePronoun === 'Doutora' ? 'Dra.' : 'Dr.';
    return `${prefix} ${cleanName}`;
  })();

  const getInitials = (nStr: string) => {
    if (!nStr) return 'DC';
    const clean = nStr.replace(/Dr\(a\)\.?|Dr\.?|Dra\.?/gi, '').trim();
    if (!clean) return 'DC';
    const split = clean.split(' ');
    if (split.length === 1) return split[0].substring(0, 2).toUpperCase();
    return (split[0][0] + split[split.length - 1][0]).toUpperCase();
  };

  return (
    <div id="app_root" className="min-h-screen bg-slate-50 flex flex-col antialiased text-slate-805 font-sans text-xs">
      
      {/* GLOBAL TOP MEDICAL HEADER BAR (MATCHING SCREENSHOT 3) */}
      <header className="bg-teal-950 border-b border-teal-900/40 px-5 py-3 flex justify-between items-center text-white shrink-0 shadow-md relative z-40 select-none">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-600 rounded-xl text-white flex items-center justify-center animate-pulse">
              {renderHeaderIcon()}
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-black tracking-tight text-white uppercase">Campelo Saúde</span>
                <span className="w-1.5 h-1.5 bg-[#0ea5e9] rounded-full animate-ping" />
              </div>
              <span className="text-[8.5px] font-black uppercase tracking-widest text-[#0ea5e9] block">MEDICINA INTELIGENTE</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1 px-3 py-1 bg-emerald-950/40 border border-emerald-600/40 text-emerald-400 rounded-full text-[9px] font-black uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>⚡ Modo Local/Offline</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <span className="text-[10.5px] font-black text-white uppercase block leading-tight tracking-wide">{formattedDoctorName}</span>
            <span className="text-[9.5px] text-slate-400 font-bold block uppercase tracking-wider">{activeSpecialty}</span>
          </div>

          <div className="w-9 h-9 rounded-full bg-teal-600 border border-teal-400/40 flex items-center justify-center text-[10px] font-black text-white shrink-0 uppercase overflow-hidden">
            {activeAvatar ? (
              <img src={activeAvatar} alt={formattedDoctorName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              getInitials(activeName)
            )}
          </div>

          <button 
            id="header_quick_config"
            onClick={() => setActiveTab('config')}
            title="Ajustes Profissionais"
            className={`p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer ${activeTab === 'config' ? 'bg-white/10 text-white' : ''}`}
          >
            <Settings className="w-4 h-4" />
          </button>

          <button 
            id="header_disconnect_btn"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/20 hover:bg-rose-900/30 border border-rose-900/30 text-rose-450 hover:text-rose-300 rounded-xl font-black text-[9px] uppercase tracking-wider transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Desconectar</span>
          </button>
        </div>
      </header>

      {/* DASHBOARD GRID CONTENT */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">

        {/* LEFT SIDEBAR: Sleek, slightly darker on the left side (Deep Slate) */}
        <aside className="w-full md:w-64 lg:w-72 bg-slate-950 text-slate-200 border-r border-slate-900 shrink-0 flex flex-col justify-between md:sticky md:top-0 md:h-full z-30">
        
        {/* Top: Branding & Professional Profile */}
        <div>
          {/* Modular Title */}
          <div className="p-4 border-b border-slate-900 bg-slate-950/40">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">MENU INTEGRADO</span>
            </div>
            <p className="text-[9px] text-slate-505 mt-1 uppercase font-bold tracking-wider leading-none">Console Clínico Campelo.i</p>
          </div>

          {/* ACTIVE DOSSIÊ SELECTION WIDGET (Everything organized - switch folders instantly) */}
          {activeUser.role === 'medico' && patients.length > 0 && (
            <div className="mx-3.5 mb-4 p-3.5 bg-teal-955/40 border border-teal-900/40 rounded-2xl space-y-2">
              <div className="flex justify-between items-center text-[8.5px] font-black text-teal-400 uppercase tracking-widest">
                <span>Dossiê da Consulta Ativa</span>
                <span className="text-[8px] text-slate-500">Prontuário Ativo</span>
              </div>

              {/* Patient switch option */}
              <select
                value={selectedPatientId}
                onChange={e => handleSelectPatientId(e.target.value)}
                className="w-full bg-slate-900 text-slate-100 border border-slate-800 rounded-xl px-2.5 py-2 text-[10px] font-black focus:outline-hidden cursor-pointer"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id} className="bg-slate-950 text-slate-100">
                    {p.name.toUpperCase()} ({p.age} anos)
                  </option>
                ))}
              </select>

              {/* Inline short biometric vitals preview */}
              {selectedPatient && (
                <div className="grid grid-cols-2 gap-1.5 text-[9px] pt-1">
                  <div className="bg-slate-900/70 p-1 rounded-sm text-center">
                    <span className="text-slate-500 block uppercase font-extrabold">Temp</span>
                    <span className="text-teal-300 font-bold">{selectedPatient.vitalsHistory?.[0]?.temp ? `${selectedPatient.vitalsHistory[0].temp}°C` : 'N/A'}</span>
                  </div>
                  <div className="bg-slate-900/70 p-1 rounded-sm text-center">
                    <span className="text-slate-500 block uppercase font-extrabold">O₂ Basal</span>
                    <span className="text-emerald-400 font-bold">{selectedPatient.vitalsHistory?.[0]?.o2 ? `${selectedPatient.vitalsHistory[0].o2}%` : 'N/A'}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Clinical Navigation Tabs list */}
          <nav className="px-2.5 space-y-1">
            {activeUser.role === 'medico' ? (
              <>
                {[
                  { id: 'patients', label: 'Cadastro & Prontuários', icon: User },
                  { id: 'anamneses', label: 'Evolução e Anamnese', icon: Clipboard, badge: 'Assinar/PDF' },
                  { id: 'triage', label: 'Triagem Diagnóstica', icon: Activity },
                  { id: 'telemetry', label: 'Monitor biométrico', icon: Heart },
                  { id: 'scribe', label: 'Transcrição e SOAP', icon: FileText },
                  { id: 'scheduler', label: 'Agenda de Consultas', icon: Calendar },
                  { id: 'config', label: 'Configurações de Perfil', icon: Settings }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      id={`nav_tab_${tab.id}`}
                      onClick={() => {
                        setActiveTab(tab.id as TabType);
                        setErrorNotice(null);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-black text-[10.5px] uppercase tracking-wider transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-teal-600 text-white shadow-lg shadow-teal-500/10' 
                          : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                      {tab.badge && (
                        <span className="ml-auto px-1.5 py-0.5 bg-teal-900 text-teal-300 text-[8px] font-black rounded-sm border border-teal-800">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </>
            ) : (
              <>
                {[
                  { id: 'telemetry', label: 'Monitoramento & Sinais', icon: Heart },
                  { id: 'anamneses', label: 'Meus Laudos e Diagnósticos', icon: Clipboard }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      id={`nav_tab_${tab.id}`}
                      onClick={() => {
                        setActiveTab(tab.id as TabType);
                        setErrorNotice(null);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-black text-[10.5px] uppercase tracking-wider transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-teal-605 text-white shadow-lg' 
                          : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </>
            )}
          </nav>
        </div>

        {/* Bottom Actions: Log errors & Logout buttons */}
        <div className="p-4 border-t border-slate-900 space-y-3 bg-slate-950">
          {errorNotice && (
            <div className="bg-rose-950/40 border border-rose-900/30 text-rose-300 font-bold rounded-xl p-2.5 text-[9.5px]">
              <span className="line-clamp-2">{errorNotice}</span>
            </div>
          )}

          <button 
            id="global_logout_btn"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-3 bg-rose-950/20 hover:bg-rose-900/30 text-rose-450 hover:text-rose-300 rounded-xl font-black uppercase text-[10px] tracking-wider transition-all cursor-pointer border border-rose-900/20"
          >
            <LogOut className="w-4 h-4" />
            Sair do Sistema
          </button>
        </div>
      </aside>

      {/* RIGHT WORKSPACE: Premium light canvas area */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50 relative">
        
        {/* Mobile top-bar layout */}
        <header className="md:hidden bg-white border-b border-slate-200 px-5 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-605 rounded-xl text-white">
              {renderHeaderIcon()}
            </div>
            <div>
              <span className="text-[8px] font-black text-teal-800 block uppercase leading-none">CAMPELO SAÚDE</span>
              <h1 className="text-xs font-black text-slate-950 leading-tight">MEDTECH AI</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={activeTab}
              onChange={e => setActiveTab(e.target.value as TabType)}
              className="bg-slate-100 border border-slate-200 rounded-xl px-2 py-1.5 text-[10px] font-bold focus:outline-hidden"
            >
              <option value="patients">Pacientes</option>
              <option value="anamneses">Anamnese</option>
              <option value="triage">Triagem</option>
              <option value="telemetry">Monitoração</option>
              <option value="scribe">SOAP / Scribe</option>
              <option value="scheduler">Consultas</option>
              <option value="config">Configurações</option>
            </select>
            <button 
              onClick={handleLogout}
              className="p-1.5 text-rose-600 bg-rose-50 rounded-lg hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Global Floating Error display for layout symmetry */}
        {errorNotice && (
          <div className="bg-rose-50 border border-rose-100 text-rose-700 font-bold px-6 py-2 md:fixed md:top-4 md:right-4 rounded-xl text-xs flex items-center gap-2 z-50 shadow-md">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}

        {/* Centered Main Workspace view with fluid widths */}
        <main className="flex-grow p-5 md:p-8 max-w-7xl w-full mx-auto overflow-y-auto">
          {globalLoading ? (
            <div className="h-[400px] flex flex-col items-center justify-center text-center">
              <Activity className="w-12 h-12 text-teal-605 animate-spin mb-3" />
              <h3 className="text-xs font-black uppercase text-slate-700">Acessando base de dados de Campelo Saúde</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs font-semibold">Sincronizando prontuários médicos integrados com o Firebase...</p>
            </div>
          ) : (
            <div className="h-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  {activeTab === 'patients' && activeUser.role === 'medico' && (
                    <PatientsPanel 
                      patients={patients}
                      selectedPatient={selectedPatient}
                      onSelectPatient={handleSelectPatientObj}
                      onAddPatient={handleAddPatient}
                      onLogVitals={handleLogVitals}
                    />
                  )}

                  {activeTab === 'anamneses' && (
                    <AnamnesePanel 
                      patients={patients}
                      activeUser={activeUser}
                      onSelectTab={(tabId) => setActiveTab(tabId as TabType)}
                      onSetSelectedPatientId={handleSelectPatientId}
                    />
                  )}

                  {activeTab === 'triage' && activeUser.role === 'medico' && (
                    <SymptomTriage 
                      patients={patients}
                      onTriageCheck={handleTriageCheck}
                      historicTriages={historicTriages}
                      onFetchTriageHistory={fetchAllData}
                    />
                  )}

                  {activeTab === 'telemetry' && (
                    <HealthDashboard 
                      patients={patients}
                      selectedPatientId={selectedPatientId}
                      onSelectPatient={handleSelectPatientId}
                    />
                  )}

                  {activeTab === 'scribe' && activeUser.role === 'medico' && (
                    <MedicalScribe 
                      patients={patients}
                      onGenerateSoap={handleGenerateSoap}
                      historicScribes={historicScribes}
                      onFetchScribeHistory={fetchAllData}
                    />
                  )}

                  {activeTab === 'scheduler' && activeUser.role === 'medico' && (
                    <SchedulerPanel 
                      patients={patients}
                      appointments={appointments}
                      onBookAppointment={handleBookAppointment}
                      onUpdateAppStatus={handleUpdateAppStatus}
                    />
                  )}

                  {activeTab === 'config' && activeUser.role === 'medico' && (
                    <ConfigurationPanel 
                      activeUser={activeUser}
                      onUpdateSession={(updatedSession) => setActiveUser(updatedSession)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </main>
      </div>

    </div>
  </div>
  );
}
