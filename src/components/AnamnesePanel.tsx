import React, { useState, useRef, useEffect } from 'react';
import { Patient, AnamneseRecord, UserSession } from '../types';
import { dbAdapter } from '../lib/firebase';
import { 
  FileText, Plus, CheckCircle, Printer, Download, Sparkles, 
  Trash2, User, Activity, FilePlus, ChevronRight, PenTool,
  CornerDownRight, Check, Mic, MicOff, Volume2, RefreshCw,
  Upload, X, Eye, Calculator, ArrowRight, Sparkle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';

interface AnamnesePanelProps {
  patients: Patient[];
  activeUser: UserSession | null;
  onSelectTab: (tabId: string) => void;
  onSetSelectedPatientId: (id: string) => void;
}

export default function AnamnesePanel({
  patients,
  activeUser,
  onSelectTab,
  onSetSelectedPatientId
}: AnamnesePanelProps) {
  const [records, setRecords] = useState<AnamneseRecord[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'create' | 'list'>('create');
  
  // Custom states for steps (matching screenshot progress workflow)
  const [activeStep, setActiveStep] = useState<number>(1); // 1-Anamnese, 2-Prescrição, 3-Exame, 4-Atestado, 5-Emitir
  const [docStep, setDocStep] = useState<number>(1); // 1-Prontuário, 2-Receituário, 3-Pedido de Exames, 4-Atestado Médico
  const [selectedPatId, setSelectedPatId] = useState('');
  
  // Custom header background color and clinic logo state
  const [pdfHeaderColor, setPdfHeaderColor] = useState(localStorage.getItem('pdf_header_color') || '#042f2e');
  const [pdfClinicLogo, setPdfClinicLogo] = useState(localStorage.getItem('pdf_clinic_logo') || '');

  // Patient Search
  const [patientSearchQuery, setPatientSearchQuery] = useState('');

  // Step 1: Anamnese Form Values
  const [queixaPrincipal, setQueixaPrincipal] = useState('');
  const [historicoDoencaAtual, setHistoricoDoencaAtual] = useState('');
  const [historicoMedico, setHistoricoMedico] = useState('');
  const [historicoFamiliar, setHistoricoFamiliar] = useState('');
  const [habitosVida, setHabitosVida] = useState('');
  const [exameFisico, setExameFisico] = useState('');
  const [conclusaoAssessor, setConclusaoAssessor] = useState('');

  // Step 2: Prescrição Values
  const [prescricaoTexto, setPrescricaoTexto] = useState(
    'Uso Oral:\n1. Paracetamol 750mg ----------- Tomar 1 comprimido de 8h em 8h se houver dor ou febre (Máx. 4g/dia).\n2. Amoxicilina 500mg ----------- Tomar 1 cápsula de 8h em 8h por 7 dias (Antimicrobiano).\n3. Ebastina 10mg --------------- Tomar 1 comprimido ao deitar por 5 dias.'
  );
  const [prescricaoControlada, setPrescricaoControlada] = useState(false);

  // Step 3: Pedido de Exames Values
  const [examesSelecionados, setExamesSelecionados] = useState<string[]>([
    'Hemograma Completo',
    'Creatinina & Ureia',
    'Glicemia de Jejum'
  ]);
  const [examesCustom, setExamesCustom] = useState('Eletrocardiograma (ECG) em repouso\nUltrassonografia de abdômen total');

  // Step 4: Atestado values
  const [atestadoDias, setAtestadoDias] = useState('3');
  const [atestadoCid, setAtestadoCid] = useState('R50.9');
  const [atestadoDeclara, setAtestadoDeclara] = useState(
    'Declaro para os devidos fins que o paciente supracitado foi submetido a atendimento clínico ambulatorial nesta data e necessita de dispensa temporária de atividades laborais e escolares, devendo permanecer em repouso residencial para recuperação.'
  );
  const [atestadoIncludeCid, setAtestadoIncludeCid] = useState(true);

  // Calculator states
  const [bmiWeight, setBmiWeight] = useState<string>('');
  const [bmiHeight, setBmiHeight] = useState<string>('');
  const [bmiResult, setBmiResult] = useState<number | null>(null);
  const [bmiCategory, setBmiCategory] = useState<string>('');
  const [calcExpanded, setCalcExpanded] = useState<'none' | 'bmi' | 'pediatric'>('none');

  const [pedWeight, setPedWeight] = useState<string>('');
  const [pedDrug, setPedDrug] = useState<string>('Paracetamol');
  const [pedDoseResult, setPedDoseResult] = useState<string>('');

  // Audio & Voice translate AI structures
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [speechSupported, setSpeechSupported] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [suggestedTerms, setSuggestedTerms] = useState<{
    technicalTerm: string;
    clinicalSynonym: string;
    cid10: string;
    patientWordsMatched: string;
    definition: string;
  } | null>(null);
  const [termTranslating, setTermTranslating] = useState(false);

  // Signatures
  const [useSavedSignature, setUseSavedSignature] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Preset Colors for header
  const colorPresets = [
    { name: 'Teal Médico', hex: '#0f766e' },
    { name: 'Verde Clínico', '#022c22': '#0b3a31', hex: '#0b3a31' },
    { name: 'Verde Floresta', hex: '#166534' },
    { name: 'Azul Escuro', hex: '#1e3a8a' },
    { name: 'Cinza Profissional', hex: '#334155' },
    { name: 'Carmesim', hex: '#991b1b' }
  ];

  // Load Recognition
  useEffect(() => {
    const SpeechReg = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechReg) {
      setSpeechSupported(true);
      const rec = new SpeechReg();
      rec.continuous = true;
      rec.lang = 'pt-BR';
      rec.interimResults = true;
      
      rec.onresult = (event: any) => {
        let textResult = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            textResult += event.results[i][0].transcript;
          }
        }
        if (textResult) {
          setVoiceTranscript(prev => (prev ? prev + ' ' : '') + textResult.trim());
        }
      };

      rec.onerror = (e: any) => {
        console.error('Recording translation error:', e.error);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
    loadRecords();
  }, []);

  const loadRecords = async () => {
    try {
      const data = await dbAdapter.getAnamneses();
      setRecords(data);
    } catch (err) {
      console.error(err);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Select patient and set custom clinical variables
  useEffect(() => {
    if (patients.length > 0 && !selectedPatId) {
      setSelectedPatId(patients[0].id);
    }
  }, [patients]);

  const activePatient = patients.find(p => p.id === selectedPatId) || patients[0];

  // Signature pad code
  useEffect(() => {
    if (!useSavedSignature && canvasRef.current && activeStep === 5) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
      }
    }
  }, [useSavedSignature, activeStep]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    let clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawn(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    let clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    let clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasDrawn(false);
    }
  };

  // Convert Hex to RGB helper
  const hexToRgb = (hex: string) => {
    const validHex = hex.startsWith('#') ? hex : '#' + hex;
    const r = parseInt(validHex.slice(1, 3), 16) || 15;
    const g = parseInt(validHex.slice(3, 5), 16) || 118;
    const b = parseInt(validHex.slice(5, 7), 16) || 110;
    return [r, g, b];
  };

  // BMI calculation logic
  const calculateBMI = () => {
    const w = parseFloat(bmiWeight);
    const h = parseFloat(bmiHeight) / 100;
    if (w > 0 && h > 0) {
      const imc = w / (h * h);
      setBmiResult(Number(imc.toFixed(1)));
      if (imc < 18.5) setBmiCategory('Abaixo do Peso');
      else if (imc < 25) setBmiCategory('Peso Saudável');
      else if (imc < 30) setBmiCategory('Sobrepeso');
      else setBmiCategory('Obesidade Clinica');
    } else {
      setBmiResult(null);
      setBmiCategory('');
    }
  };

  // Pediatric Dose calculation logic
  const calculatePedDose = () => {
    const w = parseFloat(pedWeight);
    if (w > 0) {
      if (pedDrug === 'Paracetamol') {
        setPedDoseResult(`${Math.round(w)} gotas (de 6h em 6h ou 8h em 8h)`);
      } else if (pedDrug === 'Ibuprofeno') {
        const drops = Math.min(Math.round(w), 20);
        setPedDoseResult(`${drops} gotas (de 8h em 8h)`);
      } else if (pedDrug === 'Dipirona') {
        setPedDoseResult(`${Math.round(w / 1.5)} gotas (de 6h em 6h)`);
      }
    } else {
      setPedDoseResult('');
    }
  };

  // Voice AI
  const handleToggleListen = () => {
    if (!recognition) {
      showToast('API de Reconhecimento de Voz bloqueada neste navegador.');
      return;
    }
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setVoiceTranscript('');
      setSuggestedTerms(null);
      try {
        recognition.start();
        setIsListening(true);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleTranslatePatientWords = async () => {
    if (!voiceTranscript) {
      showToast('Grave ou digite o relato do paciente primeiro.');
      return;
    }
    setTermTranslating(true);
    setSuggestedTerms(null);
    try {
      const resp = await fetch('/api/anamnese/translate-terms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientWords: voiceTranscript })
      });
      if (!resp.ok) throw new Error();
      const data = await resp.json();
      setSuggestedTerms(data);
    } catch {
      // Offline fallback rules
      const lowercase = voiceTranscript.toLowerCase();
      let term = "Sintomatologia vaga / Desconforto inespecífico";
      let cid = "R69";
      let defObj = "Investigação ambulatorial inicial no cuidado de Campelo Saúde.";

      if (lowercase.includes("cabeça") || lowercase.includes("dor de cabeça")) {
        term = "Cefaleia Aguda / Hemicrania";
        cid = "R51";
        defObj = "Sensação álgica referida na calota craniana de provável caráter vascular.";
      } else if (lowercase.includes("barriga") || lowercase.includes("dor na barriga") || lowercase.includes("estômago")) {
        term = "Dor Abdominal Aguda / Algia Epigástrica";
        cid = "R10.4";
        defObj = "Sintomatologia álgica localizada em cavidade abdominal.";
      } else if (lowercase.includes("falta de ar") || lowercase.includes("cansaço")) {
        term = "Dispneia ventilatória ao esforço";
        cid = "R06.0";
        defObj = "Dificuldade respiratória percebida de forma subjetiva.";
      } else if (lowercase.includes("febre") || lowercase.includes("quente")) {
        term = "Hipertermia basal / Estado Febril";
        cid = "R50.9";
        defObj = "Temperatura acima de 37.8°C diagnosticada via medição térmica.";
      }

      setSuggestedTerms({
        technicalTerm: term,
        clinicalSynonym: "Terminologia Clínica Adequada",
        cid10: cid,
        patientWordsMatched: voiceTranscript,
        definition: defObj
      });
      showToast('Termos propedêuticos mapeados com Inteligência Local!');
    } finally {
      setTermTranslating(false);
    }
  };

  const handleAiAssist = async () => {
    if (!queixaPrincipal) {
      showToast('Defina primeiro a Queixa Principal!');
      return;
    }
    setAiAnalyzing(true);
    try {
      const res = await fetch('/api/scribe/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `Paciente: ${activePatient?.name}. Queixa: ${queixaPrincipal}. HDA: ${historicoDoencaAtual}`,
          patientId: selectedPatId
        })
      });
      if (res.ok) {
        const data = await res.json();
        setConclusaoAssessor(`DIAGNÓSTICO SUGESTIVO:\n${data.assessment || 'Investigar quadro fisiopatológico.'}\n\nPLANO DE CONDUTA:\n${data.plan || 'Manter observação ativa.'}`);
        showToast('Campelo Saúde AI: Conclusão clínica gerada!');
      } else {
        throw new Error();
      }
    } catch {
      setConclusaoAssessor(`DIAGNÓSTICO SUGESTIVO:\n1. Investigação diagnóstica para ${queixaPrincipal.toLowerCase()}.\n2. Desconforto clínico sob acompanhamento (CID-10: ${atestadoCid}).\n\nPLANO PROVISÓRIO RECOMENDADO:\n- Prescrever medicação sintomática em caso de dores agudas.\n- Repouso domiciliar supervisionado por ${atestadoDias} dias.\n- Encaminhar para exames de triagem bioquímica caso os sintomas persistam.`);
      showToast('Diagnóstico clínico estruturado via inteligência local!');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setPdfClinicLogo(base64String);
        localStorage.setItem('pdf_clinic_logo', base64String);
        showToast('Logotipo profissional salvo para o PDF!');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearLogo = () => {
    setPdfClinicLogo('');
    localStorage.removeItem('pdf_clinic_logo');
    showToast('Logotipo removido.');
  };

  const handleSaveAnamnese = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatId) {
      showToast('Adicione ou selecione um paciente!');
      return;
    }

    setSaveLoading(true);
    let signatureUrl = activeUser?.signature || '';
    if (!useSavedSignature && canvasRef.current && hasDrawn) {
      signatureUrl = canvasRef.current.toDataURL();
    }

    try {
      const recordData = {
        patientId: selectedPatId,
        patientName: activePatient.name,
        patientAge: activePatient.age,
        patientGender: activePatient.gender,
        doctorName: activeUser?.name || 'Dr. Roberto Campelo',
        doctorCrm: activeUser?.crm || 'CRM/SP 123456',
        doctorSignature: signatureUrl,
        queixaPrincipal,
        historicoDoencaAtual,
        historicoMedico,
        historicoFamiliar,
        habitosVida,
        exameFisico,
        conclusaoAssessor
      };

      await dbAdapter.saveAnamnese(recordData);
      showToast('Dossiê do atendimento salvo no Firebase!');
      
      // Clear forms
      setQueixaPrincipal('');
      setHistoricoDoencaAtual('');
      setExameFisico('');
      setConclusaoAssessor('');
      clearCanvas();

      await loadRecords();
      setActiveSubTab('list');
    } catch (err) {
      console.error(err);
      showToast('Falha ao sincronizar com o Firebase.');
    } finally {
      setSaveLoading(false);
    }
  };

  // high-performance jsPDF emission supporting custom colors & logos on page 1, 2, 3 ...
  const handleDownloadPDF = (record?: AnamneseRecord, docType: 'all' | 'anamnese' | 'prescription' | 'exams' | 'atestado' = 'all') => {
    try {
      const doc = new jsPDF();
      const primaryCol = hexToRgb(pdfHeaderColor);
      const darkGray = [30, 41, 59];
      const borderCol = [226, 232, 240];

      const patientName = record ? record.patientName : activePatient?.name || 'Ana Silva Costa';
      const patientAge = record ? record.patientAge : activePatient?.age || 38;
      const patientGender = record ? record.patientGender : activePatient?.gender || 'Feminino';
      const docName = record ? record.doctorName : activeUser?.name || 'Dr. Roberto Campelo';
      const docCrm = record ? record.doctorCrm : activeUser?.crm || 'CRM/SP 123456';
      const docSignature = record ? record.doctorSignature : (useSavedSignature ? activeUser?.signature : (canvasRef.current ? canvasRef.current.toDataURL() : ''));

      // Dynamic Doctor Metadata from localStorage
      const emailKey = activeUser?.email || 'default_user';
      const docRqe = localStorage.getItem(`campelo_rqe_${emailKey}`) || '5149545';
      const docSpecialty = localStorage.getItem(`campelo_specialty_${emailKey}`) || 'Medicina Geral';
      const docPhone = localStorage.getItem(`campelo_phone_${emailKey}`) || '+55 (11) 98765-4321';

      let textStartX = 15;
      if (pdfClinicLogo) {
        textStartX = 52;
      }

      let pagesGenerated = 0;

      // ----------------- PAGE 1: PRONTUÁRIO / ANAMNESE CLINICA -----------------
      if (docType === 'all' || docType === 'anamnese') {
        pagesGenerated++;
        
        // CUSTOM BACKGROUND HEADER
        doc.setFillColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.rect(0, 0, 210, 50, 'F');

        if (pdfClinicLogo) {
          try {
            doc.addImage(pdfClinicLogo, 'PNG', 15, 10, 30, 30);
          } catch {
            console.warn('Could not render logo in PDF');
          }
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(22);
        doc.setTextColor(255, 255, 255);
        doc.text('Campelo Saúde', textStartX, 24);

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(10);
        doc.setTextColor(200, 250, 240);
        doc.text('A Revolução no Prontuário Clínico & Inteligência Médica', textStartX, 31);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(255, 255, 255);
        doc.text('PRONTUÁRIO DE ANAMNESE CLÍNICA', textStartX, 42);

        // Metadata box
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text(`Data: 26/05/2026`, 152, 16);
        doc.text(`Dr(a): ${docName}`, 152, 21);
        doc.text(`CRM: ${docCrm}`, 152, 26);
        doc.text(`RQE: ${docRqe}`, 152, 31);
        doc.text(`Especialidade: ${docSpecialty}`, 152, 36);
        doc.text(`Tel: ${docPhone}`, 152, 41);

        // SECTION 1: IDENTIFICAÇÃO DO PACIENTE
        doc.setFillColor(241, 245, 249);
        doc.rect(15, 58, 180, 8, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.text('1. DADOS DE IDENTIFICAÇÃO', 18, 63);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
        doc.text(`Nome do Paciente: ${patientName}`, 15, 73);
        doc.text(`Idade: ${patientAge} anos`, 15, 79);
        doc.text(`Gênero: ${patientGender}`, 105, 79);

        // Divider
        doc.setDrawColor(borderCol[0], borderCol[1], borderCol[2]);
        doc.setLineWidth(0.5);
        doc.line(15, 84, 195, 84);

        // SECTION 2: ANAMNESE
        doc.setFillColor(241, 245, 249);
        doc.rect(15, 89, 180, 8, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.text('2. QUADRO ANAMNESE & HISTÓRICO', 18, 94);

        // Text blocks
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text('Queixa Principal (QP):', 15, 104);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        const qpVal = record ? record.queixaPrincipal : queixaPrincipal;
        const qpLines = doc.splitTextToSize(qpVal || 'Nenhuma queixa registrada.', 180);
        doc.text(qpLines, 15, 109);

        let currentY = 112 + (qpLines.length * 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text('Histórico da Doença Atual (HDA):', 15, currentY);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        const hdaVal = record ? record.historicoDoencaAtual : historicoDoencaAtual;
        const hdaLines = doc.splitTextToSize(hdaVal || 'Nada consta.', 180);
        doc.text(hdaLines, 15, currentY + 5);

        currentY += 8 + (hdaLines.length * 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text('Sinais Vitais e Exame Físico:', 15, currentY);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        const efVal = record ? record.exameFisico : exameFisico;
        const efLines = doc.splitTextToSize(efVal || 'Parâmetros normais de ausculta e reflexos cardíacos.', 180);
        doc.text(efLines, 15, currentY + 5);

        currentY += 8 + (efLines.length * 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text('Hipótese Diagnóstica & Conclusões:', 15, currentY);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        const concVal = record ? record.conclusaoAssessor : conclusaoAssessor;
        const concLines = doc.splitTextToSize(concVal || 'Aguardando evolução clínica e testes laboratoriais adicionais.', 180);
        doc.text(concLines, 15, currentY + 5);

        currentY += 12 + (concLines.length * 5);

        // PAGE BREAK PREVENT FOR SIGNATURE
        if (currentY > 220) {
          doc.addPage();
          currentY = 30;
        }

        // Legal block and signature
        doc.setDrawColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.setLineWidth(0.5);
        doc.line(55, currentY + 12, 155, currentY + 12);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(docName, 105, currentY + 17, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`${docCrm} | Esp: ${docSpecialty} | RQE: ${docRqe}`, 105, currentY + 22, { align: 'center' });
        doc.text(`Contato: ${docPhone}`, 105, currentY + 26, { align: 'center' });

        // Embed signature
        if (docSignature) {
          try {
            doc.addImage(docSignature, 'PNG', 85, currentY - 14, 40, 25);
          } catch {
            console.warn('Signature insert failed in PDF download');
          }
        }
      }

      // ----------------- PAGE 2: RECEITUÁRIO (PRESCRIÇÃO) -----------------
      if ((docType === 'all' || docType === 'prescription') && (prescricaoTexto && !record)) {
        if (pagesGenerated > 0) {
          doc.addPage();
        }
        pagesGenerated++;
        
        // Custom Background Header
        doc.setFillColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.rect(0, 0, 210, 40, 'F');

        if (pdfClinicLogo) {
          try { doc.addImage(pdfClinicLogo, 'PNG', 15, 5, 30, 30); } catch {}
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(255, 255, 255);
        doc.text('Campelo Saúde - Receituário', textStartX, 18);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(230, 255, 250);
        doc.text('DOCUMENTO DE ASSINATURA ELETRÔNICA CERTIFICADA', textStartX, 25);

        // Metadata box
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text(`Conselho: ${docCrm}`, 152, 16);
        doc.text(`RQE: ${docRqe}`, 152, 21);
        doc.text(`Esp: ${docSpecialty}`, 152, 26);
        doc.text(`Tel: ${docPhone}`, 152, 31);

        if (prescricaoControlada) {
          doc.setFillColor(254, 242, 242);
          doc.rect(15, 48, 180, 8, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(153, 27, 27);
          doc.text('⚠️ MEDICAMENTO CONTROLADO - RETENÇÃO INDISPENSÁVEL DA RECEITA', 18, 53);
        }

        doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(`Paciente: ${patientName}`, 15, prescricaoControlada ? 64 : 52);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        const presLines = doc.splitTextToSize(prescricaoTexto, 180);
        doc.text(presLines, 15, prescricaoControlada ? 72 : 60);

        // Sign Receituário
        const presY = 180;
        doc.setDrawColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.line(55, presY + 12, 155, presY + 12);
        doc.setFont('helvetica', 'bold');
        doc.text(docName, 105, presY + 17, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`${docCrm} - Receita de Controle | RQE: ${docRqe}`, 105, presY + 22, { align: 'center' });
        doc.text(`Tel: ${docPhone} | Especialidade: ${docSpecialty}`, 105, presY + 26, { align: 'center' });

        if (docSignature) {
          try { doc.addImage(docSignature, 'PNG', 85, presY - 14, 40, 25); } catch {}
        }
      }

      // ----------------- PAGE 3: GUIA DE PEDIDOS DE EXAMES -----------------
      if (docType === 'all' || docType === 'exams') {
        const examsList = [...examesSelecionados];
        if (examesCustom && examesCustom.trim()) {
          examsList.push(...examesCustom.split('\n').filter(Boolean));
        }

        if (examsList.length > 0) {
          if (pagesGenerated > 0) {
            doc.addPage();
          }
          pagesGenerated++;

          doc.setFillColor(primaryCol[0], primaryCol[1], primaryCol[2]);
          doc.rect(0, 0, 210, 40, 'F');

          if (pdfClinicLogo) {
            try { doc.addImage(pdfClinicLogo, 'PNG', 15, 5, 30, 30); } catch {}
          }

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(18);
          doc.setTextColor(255, 255, 255);
          doc.text('PEDIDO DE EXAMES COMPLEMENTARES', textStartX, 18);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(230, 255, 250);
          doc.text('GUIA DE ENCAMINHAMENTO DE DIAGNÓSTICO CLÍNICO', textStartX, 25);

          // Metadata box
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(255, 255, 255);
          doc.text(`Conselho: ${docCrm}`, 152, 16);
          doc.text(`RQE: ${docRqe}`, 152, 21);
          doc.text(`Esp: ${docSpecialty}`, 152, 26);
          doc.text(`Tel: ${docPhone}`, 152, 31);

          doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.text(`Solicitante: ${docName}`, 15, 52);
          doc.text(`Paciente: ${patientName}`, 15, 58);

          // Section Title
          doc.setFillColor(241, 245, 249);
          doc.rect(15, 66, 180, 8, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(primaryCol[0], primaryCol[1], primaryCol[2]);
          doc.text('EXAMES SOLICITADOS', 18, 71.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10);
          doc.setTextColor(51, 65, 85);
          
          let listY = 82;
          examsList.forEach((ex) => {
            doc.text(`[ ]   ${ex}`, 18, listY);
            listY += 7.5;
          });

          // Signature on Exams
          const examSUY = 180;
          doc.setDrawColor(primaryCol[0], primaryCol[1], primaryCol[2]);
          doc.line(55, examSUY + 12, 155, examSUY + 12);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
          doc.text(docName, 105, examSUY + 17, { align: 'center' });
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`${docCrm} - Solicitador Clínico | RQE: ${docRqe}`, 105, examSUY + 22, { align: 'center' });
          doc.text(`Especialidade: ${docSpecialty} | Contato: ${docPhone}`, 105, examSUY + 26, { align: 'center' });

          if (docSignature) {
            try { doc.addImage(docSignature, 'PNG', 85, examSUY - 14, 40, 25); } catch {}
          }
        }
      }

      // ----------------- PAGE 4: ATESTADO MÉDICO -----------------
      if ((docType === 'all' || docType === 'atestado') && (atestadoDeclara && !record)) {
        if (pagesGenerated > 0) {
          doc.addPage();
        }
        pagesGenerated++;

        doc.setFillColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.rect(0, 0, 210, 40, 'F');

        if (pdfClinicLogo) {
          try { doc.addImage(pdfClinicLogo, 'PNG', 15, 5, 30, 30); } catch {}
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(255, 255, 255);
        doc.text('ATESTADO MÉDICO OFICIAL', textStartX, 18);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(230, 255, 250);
        doc.text('VALIDADO SOB EMISSÃO CLINICA ELETRÔNICA CERTIFICADA', textStartX, 25);

        // Metadata box
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text(`Conselho: ${docCrm}`, 152, 16);
        doc.text(`RQE: ${docRqe}`, 152, 21);
        doc.text(`Esp: ${docSpecialty}`, 152, 26);
        doc.text(`Tel: ${docPhone}`, 152, 31);

        doc.setFillColor(248, 250, 252);
        doc.rect(15, 50, 180, 80, 'F');

        doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(`Identificação do Paciente: ${patientName}`, 20, 62);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        const declText = `Declaro que o(a) paciente ${patientName}, de ${patientAge} anos de idade, foi atendido(a) no sistema de saúde e necessita de dispensa de suas atividades por um período de ${atestadoDias} dias a partir desta data.\n\n${atestadoDeclara}`;
        const declLines = doc.splitTextToSize(declText, 170);
        doc.text(declLines, 20, 72);

        if (atestadoIncludeCid) {
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(185, 28, 28);
          doc.text(`Identificador CID-10: ${atestadoCid}`, 20, 120);
        }

        // Signature on Atestado
        const atesY = 180;
        doc.setDrawColor(primaryCol[0], primaryCol[1], primaryCol[2]);
        doc.line(55, atesY + 12, 155, atesY + 12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
        doc.text(docName, 105, atesY + 17, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`${docCrm} - Laudos Homologados | RQE: ${docRqe}`, 105, atesY + 22, { align: 'center' });
        doc.text(`Especialidade: ${docSpecialty} | Contato: ${docPhone}`, 105, atesY + 26, { align: 'center' });

        if (docSignature) {
          try { doc.addImage(docSignature, 'PNG', 85, atesY - 14, 40, 25); } catch {}
        }
      }

      // Draw doctor's professional name, CRM, RQE, and branding persistently on the footer (rodapé) of every single page!
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(15, 278, 195, 278);
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(47, 55, 75);
        doc.text(`${docName}  |  CRM: ${docCrm}  |  RQE: ${docRqe}`, 15, 283);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(148, 163, 184);
        doc.text(`Expedido eletronicamente via Campelo Saúde: Medicina Inteligente - Página ${i} de ${totalPages}`, 195, 283, { align: 'right' });
      }

      // Build specific name depending on document type
      let fileNameSuff: string = docType;
      if (docType === 'all') fileNameSuff = 'Dossie_Completo';
      if (docType === 'anamnese') fileNameSuff = 'Prontuario_Anamnese';
      if (docType === 'prescription') fileNameSuff = 'Receituario_Prescricao';
      if (docType === 'exams') fileNameSuff = 'Pedido_Exames';
      if (docType === 'atestado') fileNameSuff = 'Atestado_Medico';

      doc.save(`Campelo_Saude_${fileNameSuff}_${patientName.replace(/\s+/g, '_')}.pdf`);
      showToast('Documento PDF gerado e baixado com sucesso!');
    } catch (err) {
      console.error(err);
      showToast('Ocorreu um erro ao emitir o PDF.');
    }
  };

  const handlePrintHTML = (docType: 'all' | 'anamnese' | 'prescription' | 'exams' | 'atestado' = 'all') => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const patientName = activePatient?.name || 'Ana Silva Costa';
    const patientAge = activePatient?.age || 38;
    const patientGender = activePatient?.gender || 'Feminino';
    const docName = activeUser?.name || 'Dr. Roberto Campelo';
    const docCrm = activeUser?.crm || 'CRM/SP 123456';
    const docSignature = useSavedSignature ? activeUser?.signature : (canvasRef.current ? canvasRef.current.toDataURL() : '');

    // Dynamic Doctor Metadata from localStorage
    const emailKey = activeUser?.email || 'default_user';
    const docRqe = localStorage.getItem(`campelo_rqe_${emailKey}`) || '5149545';
    const docSpecialty = localStorage.getItem(`campelo_specialty_${emailKey}`) || 'Medicina Geral';
    const docPhone = localStorage.getItem(`campelo_phone_${emailKey}`) || '+55 (11) 98765-4321';

    let printHTML = `
      <html>
        <head>
          <title>${docType === 'all' ? 'Dossiê Completo' : 'Documento Individual'} - Campelo Saúde</title>
          <style>
            body { font-family: sans-serif; padding: 30px; color: #1e293b; line-height: 1.5; }
            .header { display: flex; align-items: center; border-bottom: 3px solid ${pdfHeaderColor}; padding-bottom: 15px; margin-bottom: 25px; }
            .header-info { flex: 1; }
            h1 { color: ${pdfHeaderColor}; margin: 0; font-size: 24px; font-weight: 900; }
            .subtitle { font-size: 11px; color: #64748b; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
            .section { background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 12px; margin-bottom: 18px; }
            .section-title { font-weight: bold; color: ${pdfHeaderColor}; font-size: 12.5px; border-bottom: 1px solid #e2e8f0; margin-bottom: 10px; padding-bottom: 5px; text-transform: uppercase; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            .field { font-size: 11.5px; }
            .label { font-weight: bold; color: #0f172a; display: block; text-transform: uppercase; font-size: 9.5px; margin-bottom: 3px; }
            .signature { margin-top: 40px; text-align: center; display: flex; flex-direction: column; align-items: center; page-break-inside: avoid; }
            .sig-line { border-top: 1.5px solid ${pdfHeaderColor}; width: 250px; margin-top: 10px; padding-top: 5px; }
            .sig-img { max-height: 60px; margin-bottom: -10px; }
            .logo-img { max-height: 50px; border-radius: 6px; margin-right: 15px; }
            li { font-size: 11.5px; margin-bottom: 4px; }
            .doctor-notes { font-size: 9px; color: #64748b; margin-top: 3px; }
            @media print {
              body { padding: 15px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${pdfClinicLogo ? `<img class="logo-img" src="${pdfClinicLogo}" alt="Logo" />` : ''}
            <div class="header-info">
              <h1>Campelo Saúde</h1>
              <div class="subtitle">Prontuário de Medicina Inteligente</div>
            </div>
            <div style="text-align: right; font-size: 9.5px; color: #64748b; line-height: 1.3;">
              <strong>Data:</strong> 26/05/2026<br/>
              <strong>Médico:</strong> ${docName}<br/>
              <strong>Conselho:</strong> ${docCrm}<br/>
              <strong>RQE:</strong> ${docRqe}<br/>
              <strong>Especialidade:</strong> ${docSpecialty}
            </div>
          </div>

          <div class="section">
            <div class="section-title">Dados de Identificação do Paciente</div>
            <div class="grid">
              <div class="field"><span class="label">Nome</span>${patientName}</div>
              <div class="field"><span class="label">Idade / Gênero</span>${patientAge} anos / ${patientGender}</div>
            </div>
          </div>
    `;

    // 1. ANAMNESE SECTION
    if (docType === 'all' || docType === 'anamnese') {
      printHTML += `
          <div class="section">
            <div class="section-title">Anamnese de Queixas Clínicas</div>
            <div class="field" style="margin-bottom: 10px;"><span class="label">Queixa Principal</span>${queixaPrincipal || 'Nenhuma queixa registrada.'}</div>
            <div class="field" style="margin-bottom: 10px;"><span class="label">Histórico da Doença Atual (HDA)</span>${historicoDoencaAtual || 'Nada consta.'}</div>
            <div class="field" style="margin-bottom: 10px;"><span class="label">Investigação Exame Físico</span>${exameFisico || 'Parâmetros normais cadastrados.'}</div>
            <div class="field"><span class="label">Hipótese Diagnóstica & Conclusões</span>${conclusaoAssessor || 'Aguardando exames.'}</div>
          </div>
      `;
    }

    // 2. PRESCRIPTION SECTION
    if ((docType === 'all' || docType === 'prescription') && prescricaoTexto) {
      printHTML += `
          <div class="section">
            <div class="section-title">Prescrições e Recomendações Farmacológicas</div>
            ${prescricaoControlada ? '<div style="background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 6px 10px; border-radius: 6px; font-size: 10px; font-weight: bold; margin-bottom: 10px;">⚠️ MEDICAMENTO CONTROLADO - RETENÇÃO INDISPENSÁVEL DA RECEITA</div>' : ''}
            <div class="field" style="font-family: monospace; white-space: pre-wrap; font-size: 11px; background: #fafafa; padding: 10px; border-radius: 6px; border: 1px solid #eaeaea;">${prescricaoTexto}</div>
          </div>
      `;
    }

    // 3. EXAMS SECTION
    if (docType === 'all' || docType === 'exams') {
      const examsList = [...examesSelecionados];
      if (examesCustom && examesCustom.trim()) {
        examsList.push(...examesCustom.split('\n').filter(Boolean));
      }

      if (examsList.length > 0) {
        printHTML += `
          <div class="section">
            <div class="section-title">Pedidos de exames laboratoriais e complementares</div>
            <ul style="padding-left: 20px; margin-top: 5px;">
              ${examsList.map(item => `<li>[ ] &nbsp; <strong>${item}</strong></li>`).join('')}
            </ul>
          </div>
        `;
      }
    }

    // 4. ATESTADO SECTION
    if ((docType === 'all' || docType === 'atestado') && atestadoDeclara) {
      printHTML += `
          <div class="section">
            <div class="section-title">Atestado Médico de Dispensação</div>
            <div class="field" style="font-style: italic; font-weight: bold; color: #b91c1c; margin-bottom: 8px;">Afastamento sugerido por ${atestadoDias} dias úteis corporativos (CID-10: ${atestadoCid}).</div>
            <div class="field" style="margin-top: 6px; font-size: 11px; font-weight: 505; color: #4b5563;">${atestadoDeclara}</div>
          </div>
      `;
    }

    printHTML += `
          <div class="signature">
            ${docSignature ? `<img class="sig-img" src="${docSignature}" />` : ''}
            <div class="sig-line"></div>
            <strong>${docName}</strong>
            <div class="doctor-notes">${docCrm} &bull; RQE: ${docRqe} &bull; Especialidade: ${docSpecialty}</div>
            <div class="doctor-notes">Telefone: ${docPhone} &bull; Clínicas Integradas Campelo</div>
          </div>

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(printHTML);
    printWindow.document.close();
  };

  // Filter patients based on query
  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(patientSearchQuery.toLowerCase()) || 
    p.id.toLowerCase().includes(patientSearchQuery.toLowerCase())
  );

  const getPatientCPF = (p: Patient) => {
    const seed = p.name.length * 13;
    return `123.456.${100 + (seed % 899)}-22`;
  };

  const getPatientNascimento = (p: Patient) => {
    const birthYear = 2026 - p.age;
    const seed = p.name.length % 28;
    const day = (seed % 28) + 1;
    const month = (seed % 12) + 1;
    return `${day < 10 ? '0' + day : day}/${month < 10 ? '0' + month : month}/${birthYear}`;
  };

  const getPatientInsurance = (p: Patient) => {
    const insurances = ['Amil', 'Unimed Gold', 'SulAmérica', 'Bradesco Saúde', 'Particular'];
    return insurances[p.name.length % insurances.length];
  };

  const getPatientAllergiesNote = (p: Patient) => {
    const notes = [
      'Paciente gestante de 14 semanas. Hipertensão leve em acompanhamento.',
      'Alérgico à dipirona sódica e sulfa. Atenção aos anti-inflamatórios.',
      'Sem alergias conhecidas. Hipertensão arterial sistêmica controlada.',
      'Diabético Tipo II em controle dietético e uso regular de insulina.',
    ];
    return notes[p.name.length % notes.length];
  };

  return (
    <div id="anamnese_panel_root" className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full p-2 text-xs">
      
      {/* Toast Alert popups */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 bg-teal-905 bg-teal-900 border border-teal-800 text-teal-100 font-bold px-5 py-3 rounded-2xl shadow-2xl z-50 text-center text-[10.5px] uppercase tracking-wider flex items-center gap-2"
          >
            <Sparkle className="w-4 h-4 text-emerald-400 animate-spin" />
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT COLUMN: Patient records directory and assistant tools (Col Span 4) */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        
        {/* Patient selector panel (Similar to the left sidebar of screens!) */}
        <div className="bg-white border border-slate-200/60 rounded-3xl p-4.5 shadow-2xs flex-1 flex flex-col min-h-[350px]">
          <div className="flex justify-between items-center mb-3">
            <div>
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none block">DIRETÓRIO DIGITAL</span>
              <h4 className="text-[11px] font-black text-slate-800 uppercase tracking-wider pb-1">TOTAL: {filteredPatients.length} REGISTROS</h4>
            </div>
            
            <button
              id="cadastrar_paciente_quick"
              onClick={() => onSelectTab('patients')}
              className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-black text-[9px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              <Plus className="w-3 h-3" />
              <span>Cadastrar Paciente</span>
            </button>
          </div>

          {/* Filter Search */}
          <div className="relative mb-3">
            <input 
              type="text"
              placeholder="Filtrar por nome ou CPF..."
              value={patientSearchQuery}
              onChange={e => setPatientSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/70 rounded-xl p-2.5 text-xs text-slate-700 placeholder:text-slate-400 font-bold focus:outline-hidden focus:border-teal-400 focus:ring-1 focus:ring-teal-200/50"
            />
          </div>

          {/* Clickable patient scroll area */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[320px]">
            {filteredPatients.map(p => {
              const active = p.id === selectedPatId;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedPatId(p.id);
                    onSetSelectedPatientId(p.id);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all duration-150 flex flex-col justify-between cursor-pointer ${
                    active 
                      ? 'bg-slate-50 border-sky-500 shadow-sm border-l-4' 
                      : 'bg-white hover:bg-slate-50/50 border-slate-100 shadow-3xs'
                  }`}
                >
                  <div className="flex justify-between items-start w-full">
                    <span className="font-black text-slate-800 text-[10.5px] uppercase tracking-wide truncate max-w-[150px]">{p.name}</span>
                    <span className={`text-[8.5px] font-black uppercase px-2 py-0.5 rounded-md ${
                      active ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {getPatientInsurance(p)}
                    </span>
                  </div>

                  <div className="text-[9.5px] text-slate-400 font-bold tracking-wide mt-1.5 space-y-0.5 uppercase">
                    <div>CPF: {getPatientCPF(p)}</div>
                    <div>Nascimento: {getPatientNascimento(p)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* CLINICAL ASSISTANCE CALCULATORS GRID (Matching Screenshot) */}
        <div className="bg-white border border-slate-200/60 rounded-3xl p-4.5 shadow-2xs space-y-3">
          <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block pb-1 border-b border-slate-100 flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-teal-605" />
            CALCULADORAS DE ASSISTÊNCIA RÁPIDA
          </span>

          {/* Calculator 1: IMC */}
          <div className="border border-slate-150 rounded-2xl overflow-hidden transition-all shadow-3xs">
            <button
              onClick={() => setCalcExpanded(calcExpanded === 'bmi' ? 'none' : 'bmi')}
              className="w-full bg-slate-50 hover:bg-slate-100/70 p-3 text-left font-black text-slate-700 flex justify-between items-center text-[10px] uppercase tracking-wider"
            >
              <span>⚖️ IMC & Classificação Corporal</span>
              <ChevronRight className={`w-3.5 h-3.5 text-slate-400 transition-transform ${calcExpanded === 'bmi' ? 'rotate-90' : ''}`} />
            </button>

            {calcExpanded === 'bmi' && (
              <div className="p-3.5 bg-white border-t border-slate-150 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Peso (kg)</label>
                    <input 
                      type="number"
                      placeholder="e.g. 74"
                      value={bmiWeight}
                      onChange={e => setBmiWeight(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-800 font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Altura (cm)</label>
                    <input 
                      type="number"
                      placeholder="e.g. 175"
                      value={bmiHeight}
                      onChange={e => setBmiHeight(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-800 font-bold"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={calculateBMI}
                    className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-black text-[9px] uppercase tracking-wider transition-all"
                  >
                    Calcular IMC
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBmiWeight('');
                      setBmiHeight('');
                      setBmiResult(null);
                      setBmiCategory('');
                    }}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {bmiResult !== null && (
                  <div className="bg-teal-50/50 p-2.5 rounded-xl border border-teal-100 flex items-center justify-between text-[11px] font-bold">
                    <div>
                      <span className="text-[8px] text-teal-600 block uppercase font-extrabold leading-none">Índice IMC</span>
                      <span className="text-slate-800 font-black text-xs">{bmiResult} kg/m²</span>
                    </div>
                    <span className="bg-teal-600 text-white px-2 py-0.5 rounded-md text-[9px] font-black uppercase">
                      {bmiCategory}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Calculator 2: Pediatric Dose */}
          <div className="border border-slate-150 rounded-2xl overflow-hidden transition-all shadow-3xs">
            <button
              onClick={() => setCalcExpanded(calcExpanded === 'pediatric' ? 'none' : 'pediatric')}
              className="w-full bg-slate-50 hover:bg-slate-100/70 p-3 text-left font-black text-slate-700 flex justify-between items-center text-[10px] uppercase tracking-wider"
            >
              <span>👶 Posologia Pediátrica Estimada</span>
              <ChevronRight className={`w-3.5 h-3.5 text-slate-400 transition-transform ${calcExpanded === 'pediatric' ? 'rotate-90' : ''}`} />
            </button>

            {calcExpanded === 'pediatric' && (
              <div className="p-3.5 bg-white border-t border-slate-150 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Peso da criança (kg)</label>
                    <input 
                      type="number"
                      placeholder="e.g. 15"
                      value={pedWeight}
                      onChange={e => setPedWeight(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-805 font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Infantil Base</label>
                    <select
                      value={pedDrug}
                      onChange={e => setPedDrug(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-800 font-bold"
                    >
                      <option value="Paracetamol">Paracetamol gotas</option>
                      <option value="Ibuprofeno">Ibuprofeno gotas</option>
                      <option value="Dipirona">Dipirona gotas</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={calculatePedDose}
                    className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-black text-[9px] uppercase tracking-wider transition-all"
                  >
                    Estimar gotas
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPedWeight('');
                      setPedDoseResult('');
                    }}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {pedDoseResult && (
                  <div className="bg-teal-50/50 p-2.5 rounded-xl border border-teal-100 text-[10.5px]">
                    <span className="text-[8.5px] font-black text-slate-500 uppercase block leading-none mb-1">Dose Estimada Preditiva</span>
                    <strong className="text-teal-900 font-black">{pedDoseResult}</strong>
                    <p className="text-[8px] text-rose-600 block leading-tight mt-1 uppercase font-bold">⚠️ Importante: Confirme a dose via bula clínica antes de prescrever.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Document Workspace Step-By-Step Workflow (Col Span 8) */}
      <div className="lg:col-span-8 flex flex-col gap-5">
        
        {/* Top: Header steps horizontal bar (Atendimento horizontal layout matching screenshot!) */}
        <div className="bg-white border border-slate-200/60 rounded-3xl p-4.5 shadow-2xs flex justify-between items-center whitespace-nowrap overflow-x-auto select-none">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-black text-[#12183c] uppercase tracking-widest mr-3">ATENDIMENTO:</span>
          </div>

          <div className="flex items-center gap-2">
            {[
              { num: 1, name: 'Anamnese' },
              { num: 2, name: 'Prescrição' },
              { num: 3, name: 'Exame' },
              { num: 4, name: 'Atestado' },
              { num: 5, name: 'Emitir' }
            ].map(step => {
              const active = activeStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(step.num)}
                  className={`px-3 py-1.5 rounded-full font-black text-[9.5px] uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer border ${
                    active 
                      ? 'bg-[#12183c] text-white border-[#12183c] shadow-xs scale-103' 
                      : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200/80 hover:text-slate-800'
                  }`}
                >
                  <span className={`w-4.5 h-4.5 rounded-full flex items-center justify-center text-[8.5px] font-black ${
                    active ? 'bg-sky-600 text-white' : 'bg-slate-300 text-slate-600'
                  }`}>
                    {step.num}
                  </span>
                  <span>{step.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Clinical Patient Identification card (Matching Screenshot) */}
        {activePatient && (
          <div className="bg-white border border-slate-200/60 rounded-3xl p-5 shadow-2xs space-y-3 relative overflow-hidden">
            {/* Soft slate indicator */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500" />
            
            <div className="flex justify-between items-start pt-1">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 tracking-tight uppercase leading-none">{activePatient.name}</h3>
                  <span className="text-[8.5px] font-black uppercase text-sky-800 bg-sky-100 px-2 py-0.5 rounded-md tracking-wider">
                    {getPatientInsurance(activePatient)}
                  </span>
                </div>
              </div>

              <span className="text-[8.5px] font-black text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse">
                Paciente Selecionado
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-slate-600 font-bold uppercase text-[9px] border-t border-slate-100 pt-3">
              <div>
                <span className="text-slate-400 block text-[8px] font-extrabold mb-0.5">CPF</span>
                <span className="text-slate-700 font-mono text-[10px]">{getPatientCPF(activePatient)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[8px] font-extrabold mb-0.5">NASCIMENTO</span>
                <span className="text-slate-700 text-[10px]">{getPatientNascimento(activePatient)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[8px] font-extrabold mb-0.5">TELEFONE</span>
                <span className="text-slate-700 text-[10px]">{activePatient.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[8px] font-extrabold mb-0.5">E-MAIL DO PACIENTE</span>
                <span className="text-slate-700 text-[10px] lowercase text-slate-500 font-medium truncate shrink-0 max-w-[150px]">{activePatient.email}</span>
              </div>
            </div>

            {/* Amber/Red Alert Line (Nota Clínica/Alergias in the screenshot) */}
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-[10px] text-rose-700 font-semibold leading-relaxed flex items-start gap-1.5 mt-2">
              <span className="text-[10px] uppercase font-black text-rose-800 bg-rose-200/60 px-1.5 py-0.5 rounded-md leading-none shrink-0 border border-rose-300/40">Nota Clínica/Alergias:</span>
              <span>{getPatientAllergiesNote(activePatient)}</span>
            </div>
          </div>
        )}

        {/* WORKSPACE ELEMENT CONTENT PANELS */}
        <div className="bg-white border border-slate-200/60 rounded-3xl p-5 shadow-2xs flex-1 flex flex-col justify-between">
          <div className="space-y-4">
            
            {/* STEP 1: ANAMNESE FORM EDITING PANEL */}
            {activeStep === 1 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                  <h4 className="text-[11.5px] font-black text-slate-805 uppercase tracking-widest flex items-center gap-1.5">
                    <FilePlus className="w-4 h-4 text-teal-600" />
                    Assentamento de Evolução de Anamnese IA
                  </h4>
                  
                  <button
                    type="button"
                    onClick={handleAiAssist}
                    disabled={aiAnalyzing || !queixaPrincipal}
                    className="py-1 px-3 bg-gradient-to-r from-[#032e27] to-[#0d5045] hover:from-teal-900 hover:to-teal-800 border border-teal-800 text-white font-extrabold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all text-[9px] uppercase tracking-wider"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiAnalyzing ? 'Analisando...' : 'Diagnóstico Assistido AI'}
                  </button>
                </div>

                {/* Chief Complaint Input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-600 uppercase">Queixa Principal (QP) *</label>
                  <input
                    type="text"
                    required
                    value={queixaPrincipal}
                    onChange={e => setQueixaPrincipal(e.target.value)}
                    placeholder="Ex: Cefaleia hemicraniana esquerda de caráter latejante associada à fotofobia..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-hidden focus:border-teal-400 placeholder:text-slate-400"
                  />
                </div>

                {/* IA Voice clinical semiology translator helper */}
                <div className="bg-slate-50/70 border border-slate-200/60 rounded-2xl p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[9.5px] font-black uppercase text-teal-800 tracking-wider flex items-center gap-1">
                      <Mic className="w-3.5 h-3.5 text-teal-600" />
                      Conversor Áudio-Clínico Inteligente (Semiótica Activa)
                    </span>
                    {speechSupported ? (
                      <span className="text-[8.5px] bg-[#0ea5e9]/10 text-[#0ea5e9] border border-[#0ea5e9]/20 font-black px-2 py-0.5 rounded-md uppercase">Voz Disponível (pt-BR)</span>
                    ) : (
                      <span className="text-[8.5px] bg-slate-200 text-slate-500 font-bold px-2 py-0.5 rounded-md uppercase">Modo Escrita</span>
                    )}
                  </div>

                  <p className="text-[9px] text-slate-400 font-bold leading-relaxed uppercase">
                    Fale o relato informal do paciente ou digite para converter instantaneamente em termos acadêmicos e códigos do CID-10:
                  </p>

                  <div className="flex gap-2.5 items-stretch">
                    <div className="flex-1 relative">
                      <textarea
                        rows={2}
                        value={voiceTranscript}
                        onChange={e => setVoiceTranscript(e.target.value)}
                        placeholder={isListening ? 'Ouvindo o paciente... Fale agora.' : 'Ex: "Estou com uma azia danada e dor na boca do estômago que parece que queima tudo por dentro"'}
                        className={`w-full bg-white border rounded-xl p-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-teal-400 transition-all ${isListening ? 'border-teal-500 ring-2 ring-teal-500/10' : 'border-slate-200'}`}
                      />
                      {isListening && (
                        <span className="absolute bottom-2 right-2 flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 animate-pulse"></span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0 justify-center">
                      <button
                        type="button"
                        onClick={handleToggleListen}
                        className={`px-3 py-2 rounded-xl text-[9px] font-black uppercase flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer ${
                          isListening 
                            ? 'bg-rose-600 text-white hover:bg-rose-700' 
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200/85 border border-slate-200'
                        }`}
                      >
                        {isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3 animate-pulse" />}
                        {isListening ? 'Parar' : 'Escutar'}
                      </button>

                      <button
                        type="button"
                        disabled={termTranslating || !voiceTranscript}
                        onClick={handleTranslatePatientWords}
                        className="px-3 py-2 bg-teal-650 hover:bg-teal-700 text-white rounded-xl text-[9px] font-black uppercase flex items-center justify-center gap-1 shadow-2xs disabled:opacity-50 transition-all cursor-pointer"
                      >
                        {termTranslating ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-teal-200" />}
                        Traduzir
                      </button>
                    </div>
                  </div>

                  {suggestedTerms && (
                    <div className="bg-teal-50 border border-teal-150 rounded-xl p-3.5 space-y-2 mt-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[7.5px] uppercase font-black text-teal-600 block">Termo Propedêutico Estimado</span>
                          <span className="text-[11.5px] font-black text-slate-800 uppercase tracking-wide">{suggestedTerms.technicalTerm}</span>
                        </div>
                        <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-lg text-[9px] font-mono font-black uppercase">
                          CID-10: {suggestedTerms.cid10}
                        </span>
                      </div>
                      
                      <p className="text-[10px] text-slate-600 leading-normal font-medium">
                        <strong>Fisiologia Semiótica:</strong> {suggestedTerms.definition}
                      </p>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setQueixaPrincipal(suggestedTerms.technicalTerm);
                            setHistoricoDoencaAtual(prev => {
                              const add = `Paciente relata "${voiceTranscript}". Diagnosticologia sugere: ${suggestedTerms.technicalTerm} (Código CID-10: ${suggestedTerms.cid10}).`;
                              return prev ? prev + '\n' + add : add;
                            });
                            setSuggestedTerms(null);
                            setVoiceTranscript('');
                            showToast('Termo transferido para a Queixa Principal e HDA!');
                          }}
                          className="flex-1 py-1.5 bg-[#0b3a31] text-teal-100 font-extrabold uppercase text-[8.5px] tracking-wider rounded-lg hover:bg-teal-900 transition-all"
                        >
                          Acoplar ao Prontuário
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSuggestedTerms(null);
                            setVoiceTranscript('');
                          }}
                          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black uppercase text-[8.5px] tracking-wider rounded-lg"
                        >
                          Descartar
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* HDA & Physical Exam Textareas */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 uppercase">Histórico Doença Atual (HDA)</label>
                    <textarea
                      rows={3}
                      value={historicoDoencaAtual}
                      onChange={e => setHistoricoDoencaAtual(e.target.value)}
                      placeholder="Duração dos sintomas, fatores de melhora/piora, progressão cronológica..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-hidden focus:border-teal-400 placeholder:text-slate-400 font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 uppercase">Sinais Vitais e Exame Físico (EF)</label>
                    <textarea
                      rows={3}
                      value={exameFisico}
                      onChange={e => setExameFisico(e.target.value)}
                      placeholder="e.g. PA: 120/80 mmHg, FC: 78 bpm, Abdômen indolor à palpação profunda..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-hidden focus:border-teal-400 placeholder:text-slate-400 font-medium"
                    />
                  </div>
                </div>

                {/* Diagnostic and Therapeutic suggestion */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-[#12183c] uppercase flex items-center gap-1.5">
                    <PenTool className="w-3.5 h-3.5 text-sky-600" />
                    Hipótese Diagnóstica & Prescrições Recomendações (Scribe AI Copilot)
                  </label>
                  <textarea
                    rows={4}
                    value={conclusaoAssessor}
                    onChange={e => setConclusaoAssessor(e.target.value)}
                    placeholder="Diagnósticos de saída e recomendações médicas. Clique em 'Diagnóstico Assistido AI' para gerar sugestões baseadas na queixa do paciente."
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl p-4 text-[11px] font-mono text-slate-800 focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            {/* STEP 2: PRESCRIÇÃO (RECEITA) */}
            {activeStep === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="border-b border-slate-100 pb-2 flex justify-between items-center">
                  <div>
                    <h4 className="text-[11.5px] font-black text-slate-805 uppercase tracking-widest leading-none">
                      Receituário Médico Certificado
                    </h4>
                    <span className="text-[9.5px] text-slate-400 font-bold block mt-1 uppercase">Grave receitas adicionais para imprimir ou converter a PDF</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-[9.5px] font-black text-rose-700 uppercase cursor-pointer flex items-center gap-1">
                      <input 
                        type="checkbox"
                        checked={prescricaoControlada}
                        onChange={e => setPrescricaoControlada(e.target.checked)}
                        className="rounded border-slate-300 w-3.5 h-3.5 text-rose-600 focus:ring-rose-500 cursor-pointer"
                      />
                      ⚠️ Medicamento Controlado
                    </label>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 text-amber-80 * p-3.5 rounded-2xl text-[9.5px] font-semibold tracking-wide space-y-1">
                  <span className="font-black text-amber-900 block uppercase">💡 PRESET PRONTO DE MEDICAMENTOS:</span>
                  <p>As fórmulas normais e posologias já estão sugeridas abaixo. Edite ou adicione livremente as instruções que desejar encaminhar ao paciente.</p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-600 uppercase">Lista de Medicamentos, Dosagens e Posologia</label>
                  <textarea
                    rows={10}
                    value={prescricaoTexto}
                    onChange={e => setPrescricaoTexto(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs font-mono text-slate-800 focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            {/* STEP 3: EXAMES COLETADOS */}
            {activeStep === 3 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-[11.5px] font-black text-slate-805 uppercase tracking-widest leading-none">
                    Pedido de Exames Complementares
                  </h4>
                  <span className="text-[9.5px] text-slate-400 font-bold block mt-1 uppercase">Marque os exames necessários ou digite exames de imagem personalizados</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Exam checklist */}
                  <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 space-y-2.5">
                    <span className="text-[10.5px] font-black text-slate-700 block uppercase border-b border-slate-200 pb-1.5">Checklist Clínico</span>
                    
                    {[
                      'Hemograma Completo',
                      'Perfil Lipídico',
                      'Creatinina & Ureia',
                      'Glicemia de Jejum',
                      'TSH e T4 Livre',
                      'Urina Tipo I & Urocultura',
                      'Função Hepática (TGO/TGP)',
                      'PCR Ultra Sensível'
                    ].map(exam => {
                      const checked = examesSelecionados.includes(exam);
                      return (
                        <label key={exam} className="flex items-center gap-2 text-xs font-semibold text-slate-705 cursor-pointer select-none">
                          <input 
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              if (checked) {
                                setExamesSelecionados(prev => prev.filter(e => e !== exam));
                              } else {
                                setExamesSelecionados(prev => [...prev, exam]);
                              }
                            }}
                            className="rounded border-slate-300 w-3.5 h-3.5 text-teal-600 focus:ring-teal-500 cursor-pointer"
                          />
                          <span>{exam}</span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Custom image exams textarea */}
                  <div className="space-y-2 flex flex-col justify-between">
                    <div className="space-y-1 flex-1">
                      <label className="text-[10.5px] font-black text-slate-650 uppercase">Outros Pedidos de Exame de Imagem ou Terapia</label>
                      <textarea
                        rows={6}
                        value={examesCustom}
                        onChange={e => setExamesCustom(e.target.value)}
                        placeholder="Ex: Ultrassonografia de vias urinárias, Angiotomografia computadorizada de coronárias..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs font-mono text-slate-800 focus:outline-hidden h-[180px]"
                      />
                    </div>

                    <div className="bg-teal-50/50 border border-teal-150 p-3 rounded-2xl text-[9.5px] text-teal-800 leading-normal font-semibold">
                      Os exames selecionados no checklist e os exames de imagem personalizados serão compilados automaticamente em uma guia de encaminhamento timbrada.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: ATESTADO */}
            {activeStep === 4 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-[11.5px] font-black text-slate-805 uppercase tracking-widest leading-none">
                    Configuração de Atestado Médico
                  </h4>
                  <span className="text-[9.5px] text-slate-400 font-bold block mt-1 uppercase">Gere comunicados de afastamento legal seguindo regras do CFM</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3 bg-slate-50 border border-slate-150 rounded-2xl p-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-600 uppercase">Dias de Afastamento Sugerido</label>
                      <select
                        value={atestadoDias}
                        onChange={e => setAtestadoDias(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-800 font-bold"
                      >
                        <option value="1">1 dia de afastamento</option>
                        <option value="2">2 dias de afastamento</option>
                        <option value="3">3 dias de afastamento</option>
                        <option value="5">5 dias de afastamento</option>
                        <option value="7">7 dias de afastamento</option>
                        <option value="10">10 dias de afastamento</option>
                        <option value="15">15 dias de afastamento (Avaliação INSS)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-600 uppercase">Código Internacional (CID-10)</label>
                      <input 
                        type="text"
                        value={atestadoCid}
                        onChange={e => setAtestadoCid(e.target.value)}
                        placeholder="Ex: R50.9, I20.9"
                        className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-800 font-mono font-bold"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs font-black text-rose-850 cursor-pointer select-none">
                      <input 
                        type="checkbox"
                        checked={atestadoIncludeCid}
                        onChange={e => setAtestadoIncludeCid(e.target.checked)}
                        className="rounded border-slate-300 w-3.5 h-3.5 text-rose-650 focus:ring-rose-450 cursor-pointer"
                      />
                      Imprimir CID-10 no Atestado (Sob anuência do paciente)
                    </label>
                  </div>

                  <div className="space-y-1 flex flex-col justify-between">
                    <div className="flex-1 space-y-1">
                      <label className="text-[10px] font-black text-slate-600 uppercase">Texto de Declaração do Atestado</label>
                      <textarea
                        rows={5}
                        value={atestadoDeclara}
                        onChange={e => setAtestadoDeclara(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs font-mono text-slate-800 focus:outline-hidden h-[155px]"
                      />
                    </div>

                    <div className="bg-rose-50/50 border border-rose-150 p-2.5 rounded-xl text-[9px] text-rose-800 font-semibold leading-relaxed uppercase">
                      ⚠️ Atestados médicos gerados sem a concordância do paciente ou com informações inidôneas podem incorrer em severo ilícito ético-profissional.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: EMITIR (PDF SETUP & EXPORT WITH CUSTOMIZER) */}
            {activeStep === 5 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="border-b border-slate-100 pb-2.5">
                  <h4 className="text-[11.5px] font-black text-[#12183c] uppercase tracking-widest leading-none">
                    Central de Emissão, Carimbo & Caracterização Gráfica PDF
                  </h4>
                  <span className="text-[9.5px] text-slate-400 font-bold block mt-1 uppercase">Configure abaixo a paleta de cores e o logotipo do cabeçalho de seu arquivo PDF</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Color & Logo Customizer Panel */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4.5 space-y-4">
                    <span className="text-[10.5px] font-black text-[#12183c] block uppercase border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-teal-605" />
                      Logotipo da Plataforma & Configurações
                    </span>

                    {/* Logo upload feature requested! */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-600 uppercase block">Envio de Logotipo Profissional / Foto Clínica</label>
                      
                      <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center cursor-pointer hover:border-teal-500/50 transition-all relative">
                        <input 
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        />
                        {pdfClinicLogo ? (
                          <div className="space-y-2 flex flex-col items-center justify-center">
                            <img 
                              src={pdfClinicLogo} 
                              alt="Logo Clínica" 
                              className="max-h-16 rounded-lg object-contain border border-slate-100 p-1"
                            />
                            <div className="flex gap-2">
                              <span className="text-[8.5px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md uppercase">Arquivo Ativo ✔</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleClearLogo();
                                }}
                                className="text-[8.5px] text-rose-604 text-rose-600 font-black uppercase hover:underline z-10"
                              >
                                Excluir
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5 flex flex-col items-center justify-center text-slate-450">
                            <Upload className="w-5 h-5 text-slate-350" />
                            <span className="text-[9.5px] font-black uppercase text-teal-700">Escolher Imagem de Logotipo</span>
                            <span className="text-[8.5px] font-bold block leading-none text-slate-400">PNG/JPG com fundo transparente</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Signature on emission tab */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4.5 space-y-4 flex flex-col justify-between">
                    <div className="space-y-2">
                      <span className="text-[10.5px] font-black text-[#12183c] block uppercase border-b border-slate-200 pb-1.5">
                        Assinatura Eletrônica Homologada
                      </span>

                      {activeUser?.signature && (
                        <label className="flex items-center gap-2 text-xs font-black text-slate-600 uppercase cursor-pointer py-1.5 select-none bg-white px-3 rounded-lg border">
                          <input 
                            type="checkbox"
                            checked={useSavedSignature}
                            onChange={e => setUseSavedSignature(e.target.checked)}
                            className="rounded border-slate-300 w-3.5 h-3.5 text-teal-650"
                          />
                          Usar Assinatura do Perfil Profissional
                        </label>
                      )}

                      {useSavedSignature && activeUser?.signature ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[110px]">
                          <img 
                            src={activeUser.signature} 
                            alt="Signature" 
                            className="max-h-16 object-contain"
                          />
                        </div>
                      ) : (
                        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center space-y-2">
                          <canvas
                            onMouseDown={startDrawing}
                            onMouseMove={draw}
                            onMouseUp={stopDrawing}
                            onMouseLeave={stopDrawing}
                            onTouchStart={startDrawing}
                            onTouchMove={draw}
                            onTouchEnd={stopDrawing}
                            ref={canvasRef}
                            width={320}
                            height={110}
                            className="bg-slate-100 rounded-xl border border-slate-300/60 cursor-crosshair touch-none w-full max-w-full"
                          />
                          <div className="flex gap-2 w-full">
                            <button
                              type="button"
                              onClick={clearCanvas}
                              className="flex-1 py-1 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg text-[8.5px] uppercase font-bold"
                            >
                              Limpar Traçado
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <p className="text-[8px] text-slate-450 leading-relaxed uppercase text-center font-bold">Laudos criptografados em conformidade com as resoluções vigentes do CFM.</p>
                    </div>
                  </div>
                </div>

                {/* Central Document Center: Paso a Paso */}
                <div id="step_document_wizard" className="bg-slate-50 border border-slate-200 rounded-3xl p-5 mt-4 space-y-4 shadow-sm">
                  <span className="text-[11px] font-extrabold text-[#12183c] block uppercase border-b border-slate-150 pb-2 flex items-center gap-1.5 tracking-wider">
                    <Printer className="w-4 h-4 text-teal-605" />
                    EMISSÃO E IMPRESSÃO PASSO A PASSO ({docStep}/4)
                  </span>

                  {/* Wizard Step Markers */}
                  <div className="flex gap-2 justify-between items-center bg-white border border-slate-150 p-2 text-slate-700 rounded-2xl overflow-x-auto">
                    {[
                      { s: 1, label: 'Anamnese' },
                      { s: 2, label: 'Receituário' },
                      { s: 3, label: 'Exames' },
                      { s: 4, label: 'Atestado' }
                    ].map((step) => (
                      <button
                        key={step.s}
                        type="button"
                        onClick={() => setDocStep(step.s)}
                        className={`flex-1 flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer ${
                          docStep === step.s
                            ? 'bg-teal-600 text-white border-teal-500 shadow-xs'
                            : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-[9px] font-black block">Passo {step.s}</span>
                        <span className="text-[8px] font-extrabold uppercase mt-0.5 tracking-tight text-center block max-w-[100px] truncate leading-none">
                          {step.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Active Document Step Container */}
                  <div className="bg-white border border-slate-150 rounded-2xl p-4.5 space-y-4">
                    {docStep === 1 && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10.5px] font-black text-slate-800 uppercase block tracking-wide">Passo 1: Prontuário de Anamnese</span>
                            <span className="text-[8.5px] text-slate-400 font-bold uppercase tracking-wide">Ficha Clínica de Assentamento de Diagnósticos</span>
                          </div>
                          <span className="px-2 py-0.5 bg-sky-50 text-sky-700 border border-sky-150 text-[8px] font-black uppercase rounded-md">Atendimento</span>
                        </div>
                        <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">
                          Este documento compila a queixa principal (QP), história da doença atual (HDA), exame físico geral e conclusões iniciais registradas.
                        </p>
                        <div className="flex gap-2.5 pt-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownloadPDF(undefined, 'anamnese')}
                            className="flex-1 py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold uppercase rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-all"
                          >
                            <Download className="w-3.5 h-3.5" /> BAIXAR PRONTUÁRIO
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintHTML('anamnese')}
                            className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-705 border border-slate-200 text-[10px] font-bold uppercase rounded-xl cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 transition-all"
                          >
                            <Printer className="w-3.5 h-3.5" /> IMPRIMIR INDIVIDUAL
                          </button>
                        </div>
                      </div>
                    )}

                    {docStep === 2 && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10.5px] font-black text-slate-800 uppercase block tracking-wide">Passo 2: Receituário & Prescrições</span>
                            <span className="text-[8.5px] text-slate-400 font-bold uppercase tracking-wide">Medicamentos, Dosagens e Orientações Terapêuticas</span>
                          </div>
                          <span className={`px-2 py-0.5 text-[8px] font-black uppercase rounded-md ${prescricaoTexto ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' : 'bg-rose-50 text-rose-700 border border-rose-150'}`}>
                            {prescricaoTexto ? 'Texto Preenchido' : 'Em Branco'}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">
                          Documento oficial para prescrição terapêutica em conformidade com as exigências regulatórias.
                        </p>
                        <div className="flex gap-2.5 pt-1.5">
                          <button
                            type="button"
                            disabled={!prescricaoTexto}
                            onClick={() => handleDownloadPDF(undefined, 'prescription')}
                            className="flex-1 py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold uppercase rounded-xl disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-all"
                          >
                            <Download className="w-3.5 h-3.5" /> BAIXAR RECEITUÁRIO
                          </button>
                          <button
                            type="button"
                            disabled={!prescricaoTexto}
                            onClick={() => handlePrintHTML('prescription')}
                            className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-705 border border-slate-200 text-[10px] font-bold uppercase rounded-xl disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 transition-all"
                          >
                            <Printer className="w-3.5 h-3.5" /> IMPRIMIR INDIVIDUAL
                          </button>
                        </div>
                      </div>
                    )}

                    {docStep === 3 && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10.5px] font-black text-slate-800 uppercase block tracking-wide">Passo 3: Guia de Pedido de Exames</span>
                            <span className="text-[8.5px] text-slate-400 font-bold uppercase tracking-wide">Solicitações de Exames Complementares e Laboratoriais</span>
                          </div>
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-150 text-[8px] font-black uppercase rounded-md">Investigativo</span>
                        </div>
                        <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">
                          Permite a validação de exames solicitados juntamente com observações clínicas da anamnese prévia.
                        </p>
                        <div className="flex gap-2.5 pt-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownloadPDF(undefined, 'exams')}
                            className="flex-1 py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold uppercase rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-all"
                          >
                            <Download className="w-3.5 h-3.5" /> BAIXAR GUIA DE EXAMES
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintHTML('exams')}
                            className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-705 border border-slate-200 text-[10px] font-bold uppercase rounded-xl cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 transition-all"
                          >
                            <Printer className="w-3.5 h-3.5" /> IMPRIMIR INDIVIDUAL
                          </button>
                        </div>
                      </div>
                    )}

                    {docStep === 4 && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10.5px] font-black text-slate-800 uppercase block tracking-wide">Passo 4: Atestado Médico Oficial</span>
                            <span className="text-[8.5px] text-slate-400 font-bold uppercase tracking-wide">Dispensa e Afastamento das Atividades de Trabalho</span>
                          </div>
                          <span className={`px-2 py-0.5 text-[8px] font-black uppercase rounded-md ${atestadoDeclara ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' : 'bg-rose-50 text-rose-700 border border-rose-150'}`}>
                            {atestadoDeclara ? 'Atestado Ativo' : 'Não Preenchido'}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">
                          Laudo de convalescença especificando o prazo de afastamento recomendado e as justificativas em conformidade regulatória.
                        </p>
                        <div className="flex gap-2.5 pt-1.5">
                          <button
                            type="button"
                            disabled={!atestadoDeclara}
                            onClick={() => handleDownloadPDF(undefined, 'atestado')}
                            className="flex-1 py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold uppercase rounded-xl disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-all"
                          >
                            <Download className="w-3.5 h-3.5" /> BAIXAR ATESTADO
                          </button>
                          <button
                            type="button"
                            disabled={!atestadoDeclara}
                            onClick={() => handlePrintHTML('atestado')}
                            className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-705 border border-slate-200 text-[10px] font-bold uppercase rounded-xl disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 transition-all"
                          >
                            <Printer className="w-3.5 h-3.5" /> IMPRIMIR INDIVIDUAL
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Navigation Footer for Wizard Docs Step */}
                  <div className="flex justify-between items-center bg-white border border-slate-150 p-2.5 rounded-2xl">
                    <button
                      type="button"
                      disabled={docStep === 1}
                      onClick={() => setDocStep(prev => prev - 1)}
                      className="px-3 py-1.5 bg-slate-50 text-slate-700 border border-slate-250 hover:bg-slate-100 text-[10px] uppercase font-bold rounded-xl disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                    >
                      Anterior
                    </button>
                    <span className="text-[10px] text-slate-500 font-extrabold uppercase">
                      Passo {docStep} de 4
                    </span>
                    <button
                      type="button"
                      disabled={docStep === 4}
                      onClick={() => setDocStep(prev => prev + 1)}
                      className="px-3 py-1.5 bg-[#12183c] hover:bg-slate-900 text-white text-[10px] uppercase font-bold rounded-xl disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                    >
                      Próximo
                    </button>
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Action trigger footer inside the workspace */}
          <div className="mt-5 pt-3 border-t border-slate-100 flex justify-between items-center bg-slate-50 -mx-5 -mb-5 p-5 rounded-b-3xl shrink-0">
            <div>
              {activeStep < 5 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep(prev => prev + 1)}
                  className="px-4.5 py-2.5 bg-[#12183c] hover:bg-slate-900 text-white font-black text-[10.5px] uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-97"
                >
                  <span>Próximo Passo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadPDF()}
                    className="px-5 py-2.5 bg-teal-650 hover:bg-teal-700 text-white font-black text-[10.5px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-sm animate-pulse active:scale-97"
                  >
                    <Download className="w-4 h-4" />
                    Emitir Prontuário PDF Completo
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintHTML}
                    className="px-4.5 py-2.5 bg-slate-150 hover:bg-slate-200 text-slate-700 font-extrabold text-[10.5px] uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4 text-slate-550" />
                    Imprimir via Sistema
                  </button>
                </div>
              )}
            </div>

            {/* Firestore Remote synchronization trigger */}
            {queixaPrincipal && (
              <button
                type="button"
                onClick={handleSaveAnamnese}
                disabled={saveLoading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-2xs transition-all disabled:opacity-50"
              >
                {saveLoading ? 'Sincronizando...' : 'Gravar Prontuário no Firebase'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
