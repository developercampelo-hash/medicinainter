import React, { useState, useEffect } from 'react';
import { Patient, TriageRecord } from '../types';
import { 
  Heart, Activity, AlertOctagon, Flame, ArrowRight, ShieldAlert, 
  HelpCircle, Clock, Check, FileText, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SymptomTriageProps {
  patients: Patient[];
  onTriageCheck: (symptomsText: string, patientId?: string, vitals?: any) => Promise<TriageRecord>;
  historicTriages: TriageRecord[];
  onFetchTriageHistory: () => void;
}

const PRESET_SYMPTOMS = [
  'Cefaleia / Dor de Cabeça', 'Febre Aguda', 'Tosse Seca', 'Aperto no Peito', 
  'Falta de Ar / Dispneia', 'Palpitações Cardíacas', 'Náuseas / Enjoos', 
  'Tontura / Vertigem', 'Fadiga Extrema', 'Cólica Abdominal'
];

// Helper to convert markdown formatted text to basic HTML safely
function renderSimpleMarkdown(markdown: string) {
  if (!markdown) return '';
  let html = markdown;
  
  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-xs font-black mt-4 mb-2 text-slate-800">$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-sm font-black mt-4 mb-2 text-slate-900 border-b border-slate-100 pb-1">$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-base font-black mt-5 mb-3 text-slate-900">$1</h1>');
  
  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-950">$1</strong>');
  
  // Lists
  html = html.replace(/^\s*\-\s*(.*$)/gim, '<li class="ml-4 list-disc text-slate-600 my-1 font-semibold">$1</li>');

  // Blockquotes
  html = html.replace(/^\>\s*(.*$)/gim, '<blockquote class="border-l-4 border-teal-500 bg-teal-50/50 p-2 my-2 text-slate-705 italic rounded-r-lg font-medium">$1</blockquote>');
  
  // Paragraphs
  html = html.replace(/\n\n/g, '<p class="mb-3 text-[11.5px] text-slate-600 leading-relaxed"></p>');
  
  return html;
}

export default function SymptomTriage({
  patients,
  onTriageCheck,
  historicTriages,
  onFetchTriageHistory
}: SymptomTriageProps) {
  const [selectedPatId, setSelectedPatId] = useState<string>('');
  const [typedSymptoms, setTypedSymptoms] = useState('');
  const [selectedPresets, setSelectedPresets] = useState<string[]>([]);
  
  // Vital Context
  const [vitalTemp, setVitalTemp] = useState('');
  const [vitalHR, setVitalHR] = useState('');
  const [vitalOxygen, setVitalOxygen] = useState('');

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'checker' | 'history'>('checker');
  const [currentResult, setCurrentResult] = useState<TriageRecord | null>(null);

  useEffect(() => {
    onFetchTriageHistory();
  }, []);

  const togglePreset = (preset: string) => {
    if (selectedPresets.includes(preset)) {
      setSelectedPresets(selectedPresets.filter(p => p !== preset));
    } else {
      setSelectedPresets([...selectedPresets, preset]);
    }
  };

  const selectedPatientData = patients.find(p => p.id === selectedPatId);

  // Set latest vitals when patient changes
  useEffect(() => {
    if (selectedPatientData && selectedPatientData.vitalsHistory?.length > 0) {
      const latest = selectedPatientData.vitalsHistory[selectedPatientData.vitalsHistory.length - 1];
      setVitalTemp(latest.temperature.toString());
      setVitalHR(latest.heartRate.toString());
      setVitalOxygen(latest.bloodOxygen.toString());
    } else {
      setVitalTemp('');
      setVitalHR('');
      setVitalOxygen('');
    }
  }, [selectedPatId]);

  const handleSubmitTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    const symptomsDescription = [
      ...selectedPresets,
      typedSymptoms
    ].filter(Boolean).join('. ');

    if (!symptomsDescription) return;

    setLoading(true);
    setCurrentResult(null);
    try {
      const result = await onTriageCheck(
        symptomsDescription,
        selectedPatId || undefined,
        {
          temp: vitalTemp ? parseFloat(vitalTemp) : undefined,
          hr: vitalHR ? parseInt(vitalHR) : undefined,
          o2: vitalOxygen ? parseInt(vitalOxygen) : undefined
        }
      );
      setCurrentResult(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const mapUrgencyLabel = (urgency: string) => {
    switch (urgency) {
      case 'Critical': return 'Crítico';
      case 'High': return 'Alto';
      case 'Medium': return 'Médio';
      case 'Low': return 'Baixo';
      default: return urgency;
    }
  };

  const getUrgencyClasses = (urgency: string) => {
    const norm = mapUrgencyLabel(urgency);
    switch (norm) {
      case 'Crítico':
      case 'Critical':
        return { bg: 'bg-rose-500/10 border-rose-200 text-rose-700', text: 'ATENDIMENTO EMERGENCIAL IMEDIATO', indicator: 'bg-rose-600' };
      case 'Alto':
      case 'High':
        return { bg: 'bg-orange-500/10 border-orange-200 text-orange-700', text: 'ATENDIMENTO PRIORITÁRIO', indicator: 'bg-orange-600' };
      case 'Médio':
      case 'Medium':
        return { bg: 'bg-amber-500/10 border-amber-200 text-amber-700', text: 'ATENDIMENTO PREFERENCIAL', indicator: 'bg-amber-600' };
      default:
        return { bg: 'bg-emerald-500/10 border-emerald-200 text-emerald-700', text: 'ATENDIMENTO NÃO URGENTE', indicator: 'bg-emerald-600' };
    }
  };

  return (
    <div id="triage_checker_root" className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full p-1 text-xs">
      
      {/* Configuration Column (Left) */}
      <div className="lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-5 flex flex-col h-[750px]">
        {/* Toggle between tool & history */}
        <div className="flex border-b border-slate-100 mb-5 pb-1">
          <button 
            id="triage_tab_checker"
            onClick={() => setActiveTab('checker')}
            className={`flex-1 py-1.5 text-xs font-bold transition-all relative ${activeTab === 'checker' ? 'text-teal-650' : 'text-slate-400'}`}
          >
            Análise Inteligente de Sintomas
            {activeTab === 'checker' && <span className="absolute bottom-[-5px] left-0 w-full h-[2.5px] bg-teal-605 rounded-full" />}
          </button>
          <button 
            id="triage_tab_history"
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-1.5 text-xs font-bold transition-all relative ${activeTab === 'history' ? 'text-teal-650' : 'text-slate-400'}`}
          >
            Prontuários de Triagem ({historicTriages.length})
            {activeTab === 'history' && <span className="absolute bottom-[-5px] left-0 w-full h-[2.5px] bg-teal-605 rounded-full" />}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'checker' ? (
            <motion.form 
              key="checker-form"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleSubmitTriage}
              className="flex-1 flex flex-col justify-between min-h-0 space-y-4"
            >
              <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                {/* Patient selection */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Selecionar Paciente (Opcional)</label>
                  <select 
                    id="triage_patient_select"
                    value={selectedPatId} 
                    onChange={e => setSelectedPatId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-hidden font-semibold text-slate-705"
                  >
                    <option value="">-- Triagem Geral de Admissão Avulsa --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.age} anos) - ID: {p.id.toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                {/* Preset Checklist tags */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Sintomas Comuns Indicados</label>
                  <div className="flex flex-wrap gap-1">
                    {PRESET_SYMPTOMS.map((preset) => {
                      const active = selectedPresets.includes(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          id={`preset_symptom_${preset.replace(/\s+/g, '_').toLowerCase()}`}
                          onClick={() => togglePreset(preset)}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all ${
                            active 
                              ? 'bg-teal-600 text-white shadow-xs text-neutral-50 shadow-teal-500/10' 
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-650 border border-slate-200'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Detailed comments */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Descreva Detalhadamente o Quadro Clínico</label>
                  <textarea 
                    id="triage_symptoms_description"
                    rows={4}
                    value={typedSymptoms}
                    onChange={e => setTypedSymptoms(e.target.value)}
                    placeholder="Ex: Fadiga constante associada a dores nas articulações, com duração há 5 dias. Febre aferida de 38.3°C há poucas horas..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden"
                  />
                </div>

                {/* Patient vitals mapping */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Sinais Vitais de Entrada (Opcional)</label>
                    {selectedPatientData && (
                      <span className="text-[9px] font-black text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-lg border border-teal-150 uppercase tracking-wide">Vinculado ao prontuário</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-50 border border-slate-150 rounded-2xl p-3">
                      <span className="text-[9px] font-bold text-slate-400 block mb-1 uppercase text-center font-bold">Temp corporal</span>
                      <input 
                        id="triage_vital_temp"
                        type="number" 
                        step="0.1"
                        placeholder="36.6" 
                        value={vitalTemp}
                        onChange={e => setVitalTemp(e.target.value)}
                        className="w-full bg-transparent border-b border-slate-200 focus:border-teal-500 py-0.5 text-xs text-slate-850 focus:outline-hidden font-mono text-center font-bold" 
                      />
                    </div>
                    <div className="bg-slate-50 border border-slate-150 rounded-2xl p-3">
                      <span className="text-[9px] font-bold text-slate-400 block mb-1 uppercase text-center font-bold">FC (bpm)</span>
                      <input 
                        id="triage_vital_hr"
                        type="number" 
                        placeholder="72" 
                        value={vitalHR}
                        onChange={e => setVitalHR(e.target.value)}
                        className="w-full bg-transparent border-b border-slate-200 focus:border-teal-500 py-0.5 text-xs text-slate-850 focus:outline-hidden font-mono text-center font-bold" 
                      />
                    </div>
                    <div className="bg-slate-50 border border-slate-150 rounded-2xl p-3">
                      <span className="text-[9px] font-bold text-slate-400 block mb-1 uppercase text-center font-bold font-mono">SpO2 (%)</span>
                      <input 
                        id="triage_vital_oxygen"
                        type="number" 
                        placeholder="98" 
                        value={vitalOxygen}
                        onChange={e => setVitalOxygen(e.target.value)}
                        className="w-full bg-transparent border-b border-slate-200 focus:border-teal-500 py-0.5 text-xs text-slate-850 focus:outline-hidden font-mono text-center font-bold" 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action */}
              <button
                id="run_triage_btn"
                type="submit"
                disabled={loading || (!typedSymptoms && selectedPresets.length === 0)}
                className={`w-full py-4 mt-2 rounded-2xl text-xs font-black uppercase tracking-wider leading-none text-white transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  loading || (!typedSymptoms && selectedPresets.length === 0)
                    ? 'bg-slate-300 cursor-not-allowed opacity-60'
                    : 'bg-teal-605 hover:bg-teal-700 shadow-md shadow-teal-500/10'
                }`}
              >
                {loading ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    Consultando Inteligência Médica...
                  </>
                ) : (
                  <>
                    <Activity className="w-4 h-4" />
                    Processar Triagem Clínica
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </motion.form>
          ) : (
            <motion.div 
              key="triage-history"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex-1 overflow-y-auto space-y-3 pr-1"
            >
              {historicTriages.map((record) => {
                const colors = getUrgencyClasses(record.urgency);
                return (
                  <button
                    key={record.id}
                    id={`triage_history_card_${record.id}`}
                    onClick={() => setCurrentResult(record)}
                    className="w-full text-left bg-white hover:bg-slate-50/80 border border-slate-150 rounded-2xl p-4 transition-all flex flex-col"
                  >
                    <div className="flex justify-between items-start gap-1.5 mb-2 w-full">
                      <div>
                        <h4 className="text-xs font-black text-slate-800">{record.patientName}</h4>
                        <span className="text-[10px] text-slate-400 font-bold">{record.timestamp}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase ${colors.indicator} text-white`}>
                        {mapUrgencyLabel(record.urgency)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 italic mb-1">
                      "{record.symptomsText}"
                    </p>
                    <div className="flex items-center gap-1 text-[10px] text-teal-600 font-bold pt-1 uppercase">
                      <FileText className="w-3.5 h-3.5" />
                      Visualizar Parecer Clínico Compilado
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}

              {historicTriages.length === 0 && (
                <div className="text-center py-20">
                  <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-400 font-bold uppercase">Sem registros de triagem anteriores.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Analysis Output Portal (Right, spans 7 columns) */}
      <div className="lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-[750px] overflow-hidden">
        <h2 id="triage_report_portal_title" className="text-sm font-black text-slate-405 uppercase tracking-widest flex items-center gap-2 pb-4 border-b border-slate-100 flex-shrink-0">
          <FileText className="w-4 h-4 text-slate-400" />
          Parecer Médico e Relatório de Triagem Inteligente
        </h2>

        {currentResult ? (
          <div className="flex-1 mt-5 overflow-y-auto pr-1 flex flex-col justify-between h-full min-h-0">
            <div className="space-y-5">
              {/* Urgency Ribbon Header */}
              {(() => {
                const col = getUrgencyClasses(currentResult.urgency);
                return (
                  <div className={`p-4 rounded-3xl border ${col.bg} flex items-center justify-between`}>
                    <div className="flex items-center gap-3">
                      <span className={`w-3 h-3 rounded-full ${col.indicator}`} />
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block">Classificação de Risco</span>
                        <h3 className="text-sm font-black text-slate-900">{col.text}</h3>
                      </div>
                    </div>
                    <AlertOctagon className={`w-8 h-8 opacity-25`} />
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Differential causes */}
                <div className="bg-slate-50 border border-slate-150 p-4 rounded-3xl">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">
                    Diagnósticos Diferenciais Prováveis
                  </h4>
                  <ul className="space-y-1.5 font-semibold text-slate-700">
                    {currentResult.possibleCauses.map((cause, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        {cause}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Recommendations */}
                <div className="bg-slate-50 border border-slate-150 p-4 rounded-3xl">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">
                    Condutas Iniciais de Suporte
                  </h4>
                  <ul className="space-y-1.5 text-slate-700 font-semibold">
                    {currentResult.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-xs">
                        <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Advice warning block */}
              <div className="bg-rose-50 border border-rose-150 rounded-3xl p-4 flex gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-650 flex-shrink-0 mt-0.5" />
                <div className="text-xs">
                  <h5 className="font-black text-rose-800 uppercase tracking-widest mb-1">Aviso Crítico de Segurança</h5>
                  <p className="text-rose-700 leading-relaxed font-bold">
                    {currentResult.adviceWarning}
                  </p>
                </div>
              </div>

              {/* Dynamic Styled medical guide */}
              <div className="border border-slate-150 rounded-3xl p-5 bg-slate-50/20">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-light-grey">
                  Guia Consolidado pelo Assistente IA
                </h4>
                <div 
                  className="markdown-body text-xs text-slate-700"
                  dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(currentResult.fullReportMarkdown) }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            {loading ? (
              <div className="space-y-3">
                <div className="inline-flex relative h-12 w-12 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-25" />
                  <Heart className="w-10 h-10 text-teal-600 relative" />
                </div>
                <h3 className="text-xs font-black uppercase text-slate-700 animate-pulse">Consultando Diagnóstico de Triagem...</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">Correlacionando os sintomas contra as medições e marcadores clínicos de Campelo Saúde para estruturar o parecer de encaminhamento clínico...</p>
              </div>
            ) : (
              <div className="space-y-2">
                <HelpCircle className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-xs font-black uppercase text-slate-400">Guia Clínico Pronto</h3>
                <p className="text-slate-450 max-w-sm text-xs mt-1 mx-auto font-medium">Preencha ou selecione as queixas de saúde nos campos do assistente à esquerda para gerar o parecer automatizado de acolhimento.</p>
              </div>
            )}
        </div>
      )}
      </div>
    </div>
  );
}
