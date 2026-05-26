import React, { useState, useRef, useEffect } from 'react';
import { UserSession } from '../types';
import { 
  User, Check, Trash2, ShieldCheck, PenTool, Award, Phone, MapPin, 
  FileText, Star, Briefcase, Camera
} from 'lucide-react';

interface ConfigurationPanelProps {
  activeUser: UserSession | null;
  onUpdateSession: (newSession: UserSession) => void;
}

const BRAZILIAN_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 
  'SP', 'SE', 'TO'
];

export default function ConfigurationPanel({ activeUser, onUpdateSession }: ConfigurationPanelProps) {
  const emailKey = activeUser?.email || 'default_user';

  // Load from localStorage or defaults
  const [profilePic, setProfilePic] = useState(() => {
    return localStorage.getItem(`campelo_avatar_${emailKey}`) || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120';
  });
  const [pronoun, setPronoun] = useState<'Doutor' | 'Doutora'>(() => {
    return (localStorage.getItem(`campelo_pronoun_${emailKey}`) as any) || activeUser?.pronoun || 'Doutor';
  });
  const [name, setName] = useState(() => {
    return localStorage.getItem(`campelo_name_${emailKey}`) || activeUser?.name || 'Dr(a). CAYOCAMPELOPHOTO';
  });
  const [crm, setCrm] = useState(() => {
    return localStorage.getItem(`campelo_crm_${emailKey}`) || activeUser?.crm || '123456';
  });
  const [uf, setUf] = useState(() => {
    return localStorage.getItem(`campelo_uf_${emailKey}`) || 'SP';
  });
  const [rqe, setRqe] = useState(() => {
    return localStorage.getItem(`campelo_rqe_${emailKey}`) || '5149545';
  });
  const [specialty, setSpecialty] = useState(() => {
    return localStorage.getItem(`campelo_specialty_${emailKey}`) || 'A definir';
  });
  const [phone, setPhone] = useState(() => {
    return localStorage.getItem(`campelo_phone_${emailKey}`) || '4165155';
  });
  const [address, setAddress] = useState(() => {
    return localStorage.getItem(`campelo_address_${emailKey}`) || '591';
  });

  const [signatureConfirmed, setSignatureConfirmed] = useState(false);
  const [currentSignature, setCurrentSignature] = useState<string | null>(() => {
    return localStorage.getItem(`campelo_signature_${emailKey}`) || activeUser?.signature || null;
  });

  // Canvas ref for drawing
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handlePortraitLocalUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePic(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Initialize canvas stroke styles
  useEffect(() => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#0284c7'; // Blue ink color matching signature
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, [currentSignature]);

  // Toast handler
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // DrawingPad Handlers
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
      setSignatureConfirmed(false);
    }
  };

  const handleConfirmSignature = () => {
    if (!canvasRef.current || !hasDrawn) {
      showToast('Desenhe sua assinatura digital no painel pontilhado primeiro.');
      return;
    }
    const signatureBase64 = canvasRef.current.toDataURL();
    setCurrentSignature(signatureBase64);
    setSignatureConfirmed(true);
    showToast('Assinatura Digital capturada com sucesso!');
  };

  const handleSaveCFM = (e: React.FormEvent) => {
    e.preventDefault();

    // Store in localStorage
    localStorage.setItem(`campelo_avatar_${emailKey}`, profilePic);
    localStorage.setItem(`campelo_pronoun_${emailKey}`, pronoun);
    localStorage.setItem(`campelo_name_${emailKey}`, name);
    localStorage.setItem(`campelo_crm_${emailKey}`, crm);
    localStorage.setItem(`campelo_uf_${emailKey}`, uf);
    localStorage.setItem(`campelo_rqe_${emailKey}`, rqe);
    localStorage.setItem(`campelo_specialty_${emailKey}`, specialty);
    localStorage.setItem(`campelo_phone_${emailKey}`, phone);
    localStorage.setItem(`campelo_address_${emailKey}`, address);
    if (currentSignature) {
      localStorage.setItem(`campelo_signature_${emailKey}`, currentSignature);
    }

    // Call upstream prop session callback
    const updatedSession: UserSession = {
      uid: activeUser?.uid || 'doctor-1',
      email: activeUser?.email || '',
      name: name,
      role: activeUser?.role || 'medico',
      crm: crm,
      signature: currentSignature || undefined,
      pronoun: pronoun,
      avatar: profilePic
    };

    onUpdateSession(updatedSession);
    showToast('Ajustes Profissionais sincronizados com a base de dados central!');
    window.dispatchEvent(new Event('storage')); // Trigger header refresh
  };

  const handleResetForm = () => {
    setPronoun(activeUser?.pronoun as any || 'Doutor');
    setName(activeUser?.name || 'Roberto Campelo');
    setCrm(activeUser?.crm || '123456');
    setUf('SP');
    setRqe('5149545');
    setSpecialty('A definir');
    setPhone('4165155');
    setAddress('591');
    setCurrentSignature(null);
    setHasDrawn(false);
    setSignatureConfirmed(false);
    clearCanvas();
    showToast('Restauração de valores padrão realizada!');
  };

  return (
    <div id="cfg_panel_module" className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden text-slate-800">
      
      {/* Dynamic Toast feedback */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white font-black uppercase text-[9.5px] px-6 py-3 rounded-2xl shadow-2xl z-50 flex items-center gap-2 tracking-wider">
          <ShieldCheck className="w-4 h-4 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Styled Top Header matching Screenshot 1 & 2 */}
      <div className="bg-[#12183c] px-6 py-4.5 flex justify-between items-center text-white border-b border-[#0e1330]">
        <div className="flex items-center gap-2">
          <Star className="w-4 w-4 text-amber-400 fill-amber-400 animate-pulse" />
          <h2 className="text-sm font-black uppercase tracking-wider">Ajustes Profissionais - Campelo Saúde</h2>
        </div>
        <span className="text-[11px] text-slate-400 font-bold tracking-widest leading-none">V.2.6</span>
      </div>

      <form onSubmit={handleSaveCFM} className="p-6 md:p-8 space-y-6">
        
        {/* ROW: PROFILE PICTURE URL (FOTO DE PERFIL) */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">Foto de Perfil (Retrato Médico)</label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
            <img 
              src={profilePic} 
              alt="Retrato" 
              className="w-14 h-14 rounded-xl border border-teal-600/30 object-cover shrink-0 mx-auto"
              onError={() => setProfilePic('https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120')}
            />
            <div className="flex-1 space-y-2">
              <div>
                <span className="text-[9px] text-slate-450 uppercase font-black block mb-1">Carregar Foto Local:</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handlePortraitLocalUpload}
                  className="hidden" 
                  id="portrait-file-upload"
                />
                <label 
                  htmlFor="portrait-file-upload" 
                  className="cursor-pointer bg-white hover:bg-slate-50 border border-slate-250 text-slate-700 text-[9.5px] font-black uppercase tracking-wider py-1.5 px-3 rounded-xl block text-center"
                >
                  Escolher Foto Profissional do Computador
                </label>
              </div>

              <div>
                <span className="text-[9px] text-slate-450 uppercase font-black block mb-1">Ou cole uma URL do seu Retrato:</span>
                <input 
                  type="url"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={profilePic}
                  onChange={e => setProfilePic(e.target.value)}
                  className="w-full bg-white border border-slate-250 rounded-xl p-2 px-3 text-xs focus:outline-hidden focus:border-teal-550 font-medium"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ROW: TRATAMENTO PROFISSIONAL (PRONOUN) */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">Tratamento Profissional (Pronome)</label>
          <div className="grid grid-cols-2 gap-3 pb-1">
            <button
              type="button"
              onClick={() => setPronoun('Doutor')}
              className={`py-2 px-3 text-xs font-bold uppercase rounded-xl border transition-all cursor-pointer text-center ${
                pronoun === 'Doutor'
                  ? 'bg-sky-50 text-sky-850 border-sky-300 shadow-sm'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Doutor (Dr.)
            </button>
            <button
              type="button"
              onClick={() => setPronoun('Doutora')}
              className={`py-2 px-3 text-xs font-bold uppercase rounded-xl border transition-all cursor-pointer text-center ${
                pronoun === 'Doutora'
                  ? 'bg-sky-50 text-sky-850 border-sky-300 shadow-sm'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Doutora (Dra.)
            </button>
          </div>
        </div>

        {/* ROW: NOME COMPLETO */}
        <div className="space-y-1">
          <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-slate-400" /> NOME COMPLETO
          </label>
          <input 
            type="text"
            required
            placeholder="Roberto Campelo"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-black uppercase tracking-wide focus:bg-white focus:outline-hidden transition-all"
          />
        </div>

        {/* COLS: CRM AND UF STATE CHOICE */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-8 space-y-1">
            <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">CRM / Registro Secundário</label>
            <input 
              type="text"
              required
              placeholder="123456"
              value={crm}
              onChange={e => setCrm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:bg-white focus:outline-hidden transition-all"
            />
          </div>

          <div className="sm:col-span-4 space-y-1">
            <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">UF</label>
            <select
              value={uf}
              onChange={e => setUf(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:bg-white focus:outline-hidden transition-all cursor-pointer"
            >
              {BRAZILIAN_STATES.map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ROW: RQE */}
        <div className="space-y-1">
          <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">RQE (Registro de Qualificação de Especialista)</label>
          <input 
            type="text"
            placeholder="5149545"
            value={rqe}
            onChange={e => setRqe(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold tracking-wider focus:bg-white focus:outline-hidden transition-all"
          />
        </div>

        {/* ROW: ESPECIALIDADE PRINCIPAL */}
        <div className="space-y-1">
          <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">ESPECIALIDADE PRINCIPAL</label>
          <input 
            type="text"
            placeholder="A definir"
            value={specialty}
            onChange={e => setSpecialty(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:bg-white focus:outline-hidden transition-all"
          />
        </div>

        {/* ROW: TELEFONE */}
        <div className="space-y-1">
          <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">TELEFONE</label>
          <input 
            type="text"
            placeholder="4165155"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:bg-white focus:outline-hidden transition-all"
          />
        </div>

        {/* ROW: ENDEREÇO */}
        <div className="space-y-1">
          <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider block">ENDEREÇO</label>
          <input 
            type="text"
            placeholder="591"
            value={address}
            onChange={e => setAddress(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:bg-white focus:outline-hidden transition-all"
          />
        </div>

        {/* PANEL: ASSINATURA DIGITAL (DASHED DRAWING PAD IN PORTUGUESE MATCHING IMAGES) */}
        <div className="border border-slate-150 rounded-2xl p-5 bg-slate-50/50 space-y-3.5 relative">
          <div className="flex justify-between items-center text-[10px] font-black uppercase text-[#12183c] tracking-wider">
            <span className="flex items-center gap-1.5">
              <PenTool className="w-4 h-4 text-sky-600" /> Assinatura Digital
            </span>
            <button 
              type="button" 
              onClick={clearCanvas} 
              className="text-rose-500 hover:text-rose-600 font-extrabold text-[9.5px] uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Limpar
            </button>
          </div>

          <p className="text-[9px] text-slate-400 font-bold leading-normal uppercase">
            Desenhe sua assinatura profissional com o dedo ou mouse no quadrante abaixo para carimbar as receitas e anamneses eletrônicas.
          </p>

          <div className="bg-white border-2 border-dashed border-slate-250 rounded-2xl overflow-hidden p-2 shadow-inner">
            <canvas
              ref={canvasRef}
              width={520}
              height={150}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="w-full h-32 block bg-transparent cursor-crosshair touch-none"
            />
          </div>

          <div className="flex justify-between items-center pt-1.5">
            <button
              type="button"
              onClick={handleConfirmSignature}
              className={`px-4.5 py-2 rounded-xl font-bold text-[10px] uppercase flex items-center gap-1.5 transition-all cursor-pointer ${
                signatureConfirmed || currentSignature
                  ? 'bg-sky-50 text-sky-700 border border-sky-200/50'
                  : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
              }`}
            >
              <Check className="w-3.5 h-3.5 text-sky-600" />
              {signatureConfirmed ? 'Assinatura Confirmada' : 'Confirmar Assinatura Digital'}
            </button>
            <span className="text-[8.5px] text-slate-400 font-mono">Resolução Nativa Ativa</span>
          </div>
        </div>

        {/* BOTTOM OPTION CONTROLS MATCHING SCREENSHOT */}
        <div className="flex gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={handleResetForm}
            className="flex-1 py-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-extrabold uppercase text-[10px] tracking-wider rounded-xl transition-all cursor-pointer text-center"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 py-3 bg-[#0284c7] hover:bg-[#0369a1] text-white font-extrabold uppercase text-[10px] tracking-wider rounded-xl transition-all cursor-pointer text-center"
          >
            Atualizar CFM
          </button>
        </div>

      </form>
    </div>
  );
}
