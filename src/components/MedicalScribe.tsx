import React, { useState, useEffect } from 'react';
import { Patient, ScribeSession } from '../types';
import { 
  Mic, MicOff, FileText, Sparkles, Send, CheckCircle2, History,
  FilePlus, Bookmark, Copy, ChevronRight, HelpCircle, AudioLines
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MedicalScribeProps {
  patients: Patient[];
  onGenerateSoap: (text: string, patientId?: string, patientName?: string) => Promise<any>;
  historicScribes: ScribeSession[];
  onFetchScribeHistory: () => void;
}

const PRESET_DICTATIONS = [
  {
    title: 'Caso Clínico: Revisão Cardiológica',
    text: 'Paciente Arthur. Pressão arterial aferida em 148 por 95 mmHg. Relata episódios esporádicos de dispneia de esforço leve ao subir escadas. Frequência cardíaca em 88 bpm. Bulhas rítmicas normofonéticas S1 e S2, sem sopros agudos detectados. Risco cardiovascular mantido moderado devido a diagnóstico prévio de Diabetes Tipo 2. Conduta: prescrever Atorvastatina 10mg via oral à noite com retorno em 15 dias para novos exames.'
  },
  {
    title: 'Caso Clínico: Triagem Febre Pediátrica',
    text: 'Admissão do menor Liam, 2 anos. Mãe relata letargia, irritabilidade e pele quente desde ontem à noite. Temperatura aferida atual de 38.5°C via retal. Estado de hidratação preservado, aceitando líquidos. Laringe sem placas purulentas, ausculta pulmonar limpa sem ruídos adventícios. Plano: Paracetamol gotas sob demanda para febre/dor, orientações de hidratação oral intensa.'
  },
  {
    title: 'Caso Clínico: Artralgia e Reumatologia',
    text: 'Dona Eleanor se queixa de dor persistente em joelho esquerdo de início insidioso há 3 semanas. Sem episódios de trauma mecânico recente. Piora da rigidez matinal que melhora progressivamente com caminhada curta. Sem sinais de edema visível, rubor ou calor local. Conduta: recomendar uso de compressas frias locais após atividades físicas e Ibuprofeno 450mg para controle de crises álgicas.'
  }
];

export default function MedicalScribe({
  patients,
  onGenerateSoap,
  historicScribes,
  onFetchScribeHistory
}: MedicalScribeProps) {
  const [selectedPatId, setSelectedPatId] = useState('');
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentSoap, setCurrentSoap] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'scribe' | 'archives'>('scribe');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  useEffect(() => {
    onFetchScribeHistory();
  }, []);

  const handleApplyPreset = (text: string) => {
    setInputText(text);
  };

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 1500);
  };

  const handleSubmitScribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText) return;

    setLoading(true);
    setCurrentSoap(null);
    const relatedPat = patients.find(p => p.id === selectedPatId);

    try {
      const soap = await onGenerateSoap(
        inputText,
        selectedPatId || undefined,
        relatedPat?.name || undefined
      );
      setCurrentSoap(soap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="scribe_root" className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full p-1 text-xs">
      
      {/* Input Scribe Controls Column (Left) */}
      <div className="lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-5 flex flex-col h-[750px]">
        
        {/* Scribe tab panels toggle */}
        <div className="flex border-b border-slate-100 mb-5 pb-1">
          <button 
            id="scribe_tab_core"
            onClick={() => setActiveTab('scribe')}
            className={`flex-1 py-1.5 text-xs font-bold transition-all relative ${activeTab === 'scribe' ? 'text-teal-650' : 'text-slate-400'}`}
          >
            Transcritor de Consulta Direta
            {activeTab === 'scribe' && <span className="absolute bottom-[-5px] left-0 w-full h-[2.5px] bg-teal-605 rounded-full" />}
          </button>
          <button 
            id="scribe_tab_history"
            onClick={() => setActiveTab('archives')}
            className={`flex-1 py-1.5 text-xs font-bold transition-all relative ${activeTab === 'archives' ? 'text-teal-655' : 'text-slate-400'}`}
          >
            Prontuários SOAP Arquivados ({historicScribes.length})
            {activeTab === 'archives' && <span className="absolute bottom-[-5px] left-0 w-full h-[2.5px] bg-teal-605 rounded-full" />}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'scribe' ? (
            <motion.form 
              key="scribe-creator"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onSubmit={handleSubmitScribe}
              className="flex-1 flex flex-col justify-between min-h-0 space-y-4"
            >
              <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                {/* Linked Patient Selection */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Vincular a Ficha do Paciente</label>
                  <select 
                    id="scribe_patient_select"
                    value={selectedPatId}
                    onChange={e => setSelectedPatId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-hidden font-semibold text-slate-705"
                  >
                    <option value="">-- Vincular Ficha de Admissão --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name} - ID: {p.id.toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                {/* Preset Scenarios Buttons */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Modelos de Ditado Clínico (Simulador)</label>
                  <div className="flex flex-col gap-1">
                    {PRESET_DICTATIONS.map((preset, index) => (
                      <button
                        key={index}
                        type="button"
                        id={`scribe_preset_btn_${index}`}
                        onClick={() => handleApplyPreset(preset.text)}
                        className="text-left px-3 py-2 border border-slate-150 hover:border-teal-205 hover:bg-teal-50/30 bg-slate-50 rounded-xl text-[10.5px] font-semibold text-slate-650 flex items-center justify-between group transition-all"
                      >
                        <span className="truncate">{preset.title}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Microphone / Waveform mimic */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Relato Clínico Gravado pelo Médico</label>
                  
                  <div className="border border-slate-150 rounded-3xl p-4 bg-slate-50/50">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                      <div className="flex items-center gap-2">
                        {isRecording ? (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                            <span className="text-[10px] font-bold text-rose-600 uppercase">Microfone Ativo ...</span>
                          </>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Ditado manual ou captura de áudio</span>
                        )}
                      </div>

                      <button
                        type="button"
                        id="scribe_mic_trigger"
                        onClick={() => setIsRecording(!isRecording)}
                        className={`p-2 rounded-full transition-all cursor-pointer ${
                          isRecording 
                            ? 'bg-rose-100 text-rose-600 hover:bg-rose-200' 
                            : 'bg-teal-50 text-teal-600 hover:bg-teal-100'
                        }`}
                      >
                        {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                    </div>

                    {isRecording && (
                      <div className="flex items-center justify-center gap-1.5 h-8 py-2 mb-2">
                        {[1, 2, 3, 2, 1, 3, 4, 2, 1, 3, 2, 4, 1, 2, 3].map((val, idx) => (
                          <motion.span 
                            key={idx}
                            animate={{ height: [4, val * 8, 4] }}
                            transition={{ duration: 0.8 / val, repeat: Infinity, ease: 'easeInOut' }}
                            className="bg-teal-600 w-1 rounded-full h-2" 
                          />
                        ))}
                      </div>
                    )}

                    <textarea
                      id="scribe_consultation_text"
                      rows={6}
                      required
                      value={inputText}
                      onChange={e => setInputText(e.target.value)}
                      placeholder="Comece a ditar a avaliação da consulta ou cole as anotações informais do atendimento aqui. Nosso assistente organizará em formato estruturado SOAP..."
                      className="w-full bg-transparent resize-none border-0 focus:ring-0 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                id="generate_soap_btn"
                type="submit"
                disabled={loading || !inputText}
                className={`w-full py-4 rounded-2xl text-xs font-black uppercase tracking-wider leading-none text-white transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  loading || !inputText
                    ? 'bg-slate-300 cursor-not-allowed opacity-60'
                    : 'bg-teal-605 hover:bg-teal-700 shadow-md shadow-teal-500/10'
                }`}
              >
                {loading ? (
                  <>
                    <AudioLines className="w-4 h-4 animate-spin" />
                    Gerando Prontuário Clínico SOAP...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-teal-100" />
                    Compilar Registro Clínico SOAP
                  </>
                )}
              </button>
            </motion.form>
          ) : (
            <motion.div 
              key="archives-panel"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex-1 overflow-y-auto space-y-3 pr-1"
            >
              {historicScribes.map((session) => (
                <button
                  key={session.id}
                  id={`scribe_history_card_${session.id}`}
                  onClick={() => {
                    setCurrentSoap(session.soapAnalysis);
                    setActiveTab('scribe');
                  }}
                  className="w-full text-left bg-white hover:bg-slate-50 border border-slate-150 rounded-2xl p-4 transition-all flex flex-col"
                >
                  <div className="flex justify-between items-start mb-2 w-full">
                    <div>
                      <h4 className="text-xs font-black text-slate-800">{session.patientName}</h4>
                      <span className="text-[10px] text-slate-400 font-bold">{session.timestamp}</span>
                    </div>
                    <span className="px-2 py-0.5 bg-teal-50 text-teal-700 rounded-md text-[9px] font-bold">SOAP</span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 italic mb-1">
                    "{session.transcript}"
                  </p>
                  <div className="flex items-center gap-1 text-[10px] text-teal-600 font-bold pt-1 uppercase">
                    <FileText className="w-3.5 h-3.5" />
                    Carregar Registro Progressivo SOAP
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}

              {historicScribes.length === 0 && (
                <div className="text-center py-20 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <History className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-pulse" />
                  <p className="text-xs text-slate-400 font-bold uppercase">Sem registros SOAP catalogados.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Structured Output Column (Right, spans 7 columns) */}
      <div className="lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-[750px] overflow-hidden">
        <h2 id="scribe_soap_output_title" className="text-sm font-black text-slate-405 uppercase tracking-widest flex items-center gap-2 pb-4 border-b border-slate-100 flex-shrink-0">
          <Bookmark className="w-4 h-4 text-slate-400" />
          Quadro de Evolução Clínica Estruturado (SOAP)
        </h2>

        {currentSoap ? (
          <div className="flex-1 mt-5 overflow-y-auto pr-1 flex flex-col justify-between h-full min-h-0 space-y-4">
            <div className="space-y-4">
              {/* S - Subjetivo */}
              <div className="bg-slate-50/55 border border-slate-150 rounded-2xl p-4 relative group">
                <div className="flex justify-between items-center mb-1.5 font-bold uppercase">
                  <span className="text-[9px] font-black text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-150 uppercase tracking-wide">Subjetivo (S) - Queixa e Histórico</span>
                  <button onClick={() => handleCopy(currentSoap.subjective, 'S')} className="text-slate-400 hover:text-teal-600 p-1 rounded-sm cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">{currentSoap.subjective}</p>
              </div>

              {/* O - Objetivo */}
              <div className="bg-slate-50/55 border border-slate-150 rounded-2xl p-4 relative group">
                <div className="flex justify-between items-center mb-1.5 font-bold uppercase">
                  <span className="text-[9px] font-black text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-150 uppercase tracking-wide">Objetivo (O) - Exame Físico e Dados</span>
                  <button onClick={() => handleCopy(currentSoap.objective, 'O')} className="text-slate-400 hover:text-teal-600 p-1 rounded-sm cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">{currentSoap.objective}</p>
              </div>

              {/* A - Avaliação */}
              <div className="bg-slate-50/55 border border-slate-150 rounded-2xl p-4 relative group">
                <div className="flex justify-between items-center mb-1.5 font-bold uppercase">
                  <span className="text-[9px] font-black text-rose-800 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-150 uppercase tracking-wide">Avaliação (A) - Impressão Diagnóstica</span>
                  <button onClick={() => handleCopy(currentSoap.assessment, 'A')} className="text-slate-400 hover:text-teal-600 p-1 rounded-sm cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                </div>
                <p className="text-xs text-slate-705 leading-relaxed font-semibold">{currentSoap.assessment}</p>
              </div>

              {/* P - Plano */}
              <div className="bg-slate-50/55 border border-slate-150 rounded-2xl p-4 relative group">
                <div className="flex justify-between items-center mb-1.5 font-bold uppercase">
                  <span className="text-[9px] font-black text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-150 uppercase tracking-wide">Plano (P) - Conduta e Terapêutica</span>
                  <button onClick={() => handleCopy(currentSoap.plan, 'P')} className="text-slate-400 hover:text-teal-600 p-1 rounded-sm cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-semibold">{currentSoap.plan}</p>
              </div>
            </div>

            {/* Float notification alerts */}
            <AnimatePresence>
              {copiedSection && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-slate-905 text-white text-[10.5px] font-bold py-2 px-4 rounded-xl shadow-lg text-center font-mono uppercase tracking-wide"
                >
                  Seção "{copiedSection}" copiada para a área de transferência!
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            {loading ? (
              <div className="space-y-4">
                <div className="inline-flex relative h-12 w-12 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-25" />
                  <FileText className="w-10 h-10 text-teal-600 relative" />
                </div>
                <h3 className="text-xs font-black uppercase text-slate-705 animate-pulse">Running Clinical Medical Scribing Model...</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">This Gemini-powered agent transcribes consultation outlines, structures diagnostic indicators, and formats professional SOAP progress notes automatically...</p>
              </div>
            ) : (
              <div className="space-y-2">
                <HelpCircle className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-xs font-black uppercase text-slate-450 tracking-wider">Metodologia Prontuário SOAP</h3>
                <p className="text-slate-400 max-w-sm text-xs mt-1 mx-auto font-medium">Submeta o ditado do exame clínico do médico ou anotações rápidas para obter uma evolução cronológica profissional organizada instantaneamente.</p>
              </div>
            )}
        </div>
      )}
      </div>
    </div>
  );
}
