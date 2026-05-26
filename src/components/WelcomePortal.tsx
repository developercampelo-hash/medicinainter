import React, { useState, useRef, useEffect } from 'react';
import { UserSession } from '../types';
import { authAdapter } from '../lib/firebase';
import { 
  Heart, User, Key, Mail, Shield, CheckCircle, PenTool,
  Award, Sparkles, Building, ChevronRight, Activity, Smartphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WelcomePortalProps {
  onLoginSuccess: (session: UserSession) => void;
}

export default function WelcomePortal({ onLoginSuccess }: WelcomePortalProps) {
  const [activeMode, setActiveMode] = useState<'login' | 'register_doctor' | 'register_patient'>('login');
  
  // Generic states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [successText, setSuccessText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Doctor signup specific
  const [crm, setCrm] = useState('');
  const [doctorPhoto, setDoctorPhoto] = useState<string>('https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120');
  const [pronoun, setPronoun] = useState<'Doutor' | 'Doutora'>('Doutor');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  const handleDoctorPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDoctorPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Patient signup specific
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Masculino');
  const [phone, setPhone] = useState('');
  const [bloodType, setBloodType] = useState('A+');

  // Trigger Signature canvas contextual bindings
  useEffect(() => {
    if (activeMode === 'register_doctor' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#0f766e'; // teal 700
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
      }
    }
  }, [activeMode]);

  // Drawing pad handlers for signup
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

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setSuccessText(null);
    setLoading(true);

    try {
      if (activeMode === 'login') {
        const session = await authAdapter.login(email, password);
        onLoginSuccess(session);
      } else if (activeMode === 'register_doctor') {
        if (!hasDrawn || !canvasRef.current) {
          throw new Error('Por favor, assine digitalmente seu nome no painel inferior para prosseguir.');
        }
        const signatureBase64 = canvasRef.current.toDataURL();
        const session = await authAdapter.registerDoctor(name, email, crm, signatureBase64, pronoun, doctorPhoto);
        localStorage.setItem(`campelo_avatar_${email}`, doctorPhoto);
        localStorage.setItem(`campelo_pronoun_${email}`, pronoun);
        setSuccessText('Cadastro profissional realizado com sucesso no Firebase!');
        setTimeout(() => {
          onLoginSuccess(session);
        }, 1000);
      } else if (activeMode === 'register_patient') {
        if (!name || !email || !age || !phone) {
          throw new Error('Preencha os dados obrigatórios do cadastro de prontuário do paciente.');
        }
        const session = await authAdapter.registerPatient(name, email, Number(age), gender, phone, bloodType);
        setSuccessText('Cadastro e Prontuário do Paciente ativados com sucesso!');
        setTimeout(() => onLoginSuccess(session), 1000);
      }
    } catch (err: any) {
      setErrorText(err.message || 'Houve uma falha inesperada no processamento de credenciais.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="welcome_module_root" className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_left,#0d9488,transparent_25%)] opacity-30 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_bottom_right,#0284c7,transparent_25%)] opacity-20 pointer-events-none" />

      {/* Container holding Branding column + Portal form column */}
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden min-h-[620px] relative z-10">
        
        {/* LEFT COLUMN: Deep Teal Medical Aesthetic Branding (Spans 5 columns on desktop) */}
        <div className="md:col-span-5 bg-teal-950 p-8 text-white flex flex-col justify-between relative overflow-hidden border-r border-slate-800">
          
          {/* Ambient visual background glow details */}
          <div className="absolute top-[-30%] right-[-30%] w-72 h-72 bg-teal-500 rounded-full blur-3xl opacity-20 pointer-events-none" />
          <div className="absolute bottom-[-20%] left-[-20%] w-72 h-72 bg-teal-600 rounded-full blur-3xl opacity-15 pointer-events-none" />

          {/* Logo Heading */}
          <div className="relative z-10 flex items-center gap-2">
            <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10">
              <Heart className="w-5 h-5 text-teal-300 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight leading-none text-white">Campelo Saúde</h1>
              <span className="text-[10px] uppercase font-black tracking-widest text-[#0ea5e9]">Medicina Inteligente</span>
            </div>
          </div>

          {/* Slogan visual center text */}
          <div className="relative z-10 my-8 space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-[#0ea5e9] rounded-full animate-pulse" />
                <span className="text-[8.5px] font-black tracking-widest text-[#0ea5e9] uppercase">✦ SISTEMA INTEGRADO</span>
              </div>
              <h2 className="text-lg font-black text-white uppercase tracking-tight leading-tight">
                Prontuário Clínico & Inteligência
              </h2>
              <p className="text-[10.5px] text-teal-200/85 font-semibold tracking-wide leading-relaxed">
                Inovação digital projetada para a agilidade e bem-estar do paciente.
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-teal-900/30">
              <div className="flex items-start gap-2.5 p-2 bg-teal-900/10 hover:bg-teal-900/20 rounded-xl border border-teal-900/20 transition-all">
                <span className="text-[10px] mt-0.5 text-teal-400 select-none font-bold">✦</span>
                <div className="space-y-0.5">
                  <span className="text-[9.5px] font-black text-teal-200 uppercase tracking-wider block">Evoluções com IA</span>
                  <p className="text-[10px] text-teal-100/70 leading-relaxed font-medium">
                    Termos propedêuticos adequados e codificação automática CID-10 a partir de relatos verbais.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2 bg-teal-900/10 hover:bg-teal-900/20 rounded-xl border border-teal-900/20 transition-all">
                <span className="text-[10px] mt-0.5 text-sky-400 select-none font-bold">✦</span>
                <div className="space-y-0.5">
                  <span className="text-[9.5px] font-black text-sky-200 uppercase tracking-wider block">Dossiês & Assinatura Digital</span>
                  <p className="text-[10px] text-teal-100/70 leading-relaxed font-medium">
                    Emissão rápida de receitas, atestados e prontuários eletrônicos com assinatura virtual em PDF.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2 bg-teal-900/10 hover:bg-teal-900/20 rounded-xl border border-teal-900/20 transition-all">
                <span className="text-[10px] mt-0.5 text-teal-400 select-none font-bold">✦</span>
                <div className="space-y-0.5">
                  <span className="text-[9.5px] font-black text-teal-200 uppercase tracking-wider block">Telemetria Biométrica</span>
                  <p className="text-[10px] text-teal-100/70 leading-relaxed font-medium">
                    Monitoramento contínuo de curvas hemodinâmicas, saturação (O₂) e alarmes contra instabilidades.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer licensing credits */}
          <div className="relative z-10 text-[10px] text-teal-300/60 font-medium">
            &copy; 2026 Campelo Saúde Tecnologia Médica LTDA. Todos os direitos reservados.
          </div>
        </div>

        {/* RIGHT COLUMN: Authentication forms layout (Spans 7 columns on desktop) */}
        <div className="md:col-span-7 p-8 flex flex-col justify-center bg-slate-900/90 text-slate-100 relative">
          
          {/* Inner headers depending on view */}
          <div className="mb-6">
            <span className="text-[9.5px] font-black uppercase text-teal-400 bg-teal-950/50 border border-teal-900/40 px-2.5 py-1 rounded-md tracking-wider">
              {activeMode === 'login' && 'Autenticação de Acesso'}
              {activeMode === 'register_doctor' && 'Portaria Médica / Cadastro de Especialista'}
              {activeMode === 'register_patient' && 'Ficha de Saúde / Cadastro de Paciente'}
            </span>
            
            <h2 className="text-xl font-black text-white tracking-tight mt-3">
              {activeMode === 'login' && 'Bem-vindo ao Portal de Saúde'}
              {activeMode === 'register_doctor' && 'Criar Conta Médica'}
              {activeMode === 'register_patient' && 'Cadastrar Nova Ficha de Paciente'}
            </h2>
            <p className="text-xs text-slate-400 mt-1 font-semibold">
              {activeMode === 'login' && 'Conecte-se com sua senha do conselho médico ou acesso de paciente.'}
              {activeMode === 'register_doctor' && 'Forneça seu CRM médico e assine digitalmente para emitir laudos válidos.'}
              {activeMode === 'register_patient' && 'Os dados informados serão guardados na base de dados para o consultor.'}
            </p>
          </div>

          {errorText && (
            <div className="bg-rose-950/40 border border-rose-900/50 text-rose-300 font-bold rounded-2xl p-3.5 text-xs flex items-center gap-2 mb-4">
              <span>⚠ Error: {errorText}</span>
            </div>
          )}

          {successText && (
            <div className="bg-emerald-950/40 border border-emerald-900/50 text-emerald-300 font-bold rounded-2xl p-3.5 text-xs flex items-center gap-2 mb-4">
              <span>✔ Sucesso: {successText}</span>
            </div>
          )}

          <form onSubmit={handleActionSubmit} className="space-y-4">
            
            {/* NAME INPUT ON SIGNUP */}
            {activeMode !== 'login' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Nome Completo *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      id="portal_signup_name"
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Ex: Roberto Campelo"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-9 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-teal-500 font-medium"
                    />
                  </div>
                </div>

                {activeMode === 'register_doctor' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Como gostaria de ser tratado? *</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPronoun('Doutor')}
                        className={`py-2 px-3 text-xs font-bold uppercase rounded-xl border transition-all cursor-pointer ${
                          pronoun === 'Doutor'
                            ? 'bg-teal-50 text-teal-800 border-teal-300 shadow-sm'
                            : 'bg-slate-50 text-slate-605 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Doutor (Dr.)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPronoun('Doutora')}
                        className={`py-2 px-3 text-xs font-bold uppercase rounded-xl border transition-all cursor-pointer ${
                          pronoun === 'Doutora'
                            ? 'bg-teal-50 text-teal-800 border-teal-300 shadow-sm'
                            : 'bg-slate-50 text-slate-605 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Doutora (Dra.)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* EMAIL AND PASSWORD INPUT */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">E-mail de Acesso *</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    id="portal_email"
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="nome@campelo.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-9 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-teal-500 font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Senha de Segurança</label>
                <div className="relative">
                  <Key className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    id="portal_password"
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-9 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-teal-500 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* CLINICAN CRM SECTOR */}
            {activeMode === 'register_doctor' && (
              <div className="space-y-3 p-4 bg-teal-50/30 rounded-2xl border border-teal-100">
                {/* Profile Photo Upload Field */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-700 uppercase tracking-wide block">Foto / Retrato Profissional do Médico</label>
                  <div className="flex items-center gap-3 bg-white p-2.5 border border-teal-150 rounded-xl">
                    <img 
                      src={doctorPhoto} 
                      alt="Portrait Preview" 
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="flex-1">
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleDoctorPhotoUpload}
                        className="hidden" 
                        id="doctor-photo-upload"
                      />
                      <label 
                        htmlFor="doctor-photo-upload" 
                        className="cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[9px] font-black uppercase tracking-wider py-1.5 px-3 rounded-md block text-center"
                      >
                        Selecionar Foto Local
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-700 uppercase tracking-wide">Número do CRM / Inscrição de Classe *</label>
                  <div className="relative">
                    <Award className="absolute left-3 top-2.5 w-4 h-4 text-teal-600" />
                    <input
                      id="portal_crm"
                      type="text"
                      required
                      value={crm}
                      onChange={e => setCrm(e.target.value)}
                      placeholder="Ex: CRM/SP 123456"
                      className="w-full bg-white border border-teal-150 rounded-xl py-2 px-9 text-xs text-slate-800 font-mono focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase text-teal-800">
                    <span>Cole sua Assinatura Médica (Desenhe abaixo) *</span>
                    <button type="button" onClick={clearCanvas} className="text-rose-600">Limpar</button>
                  </div>
                  <div className="bg-white border text-center border-slate-200 rounded-xl overflow-hidden shadow-inner">
                    <canvas
                      ref={canvasRef}
                      width={380}
                      height={90}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="w-full h-24 block bg-transparent cursor-crosshair touch-none"
                    />
                  </div>
                  <p className="text-[8.5px] text-slate-400 italic">Esta assinatura digital será impressa e embutida ao exportar seus laudos e anamneses na plataforma.</p>
                </div>
              </div>
            )}

            {/* PATIENT PROFILE INTAKE */}
            {activeMode === 'register_patient' && (
              <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <h4 className="text-[10px] font-bold uppercase text-slate-500">Dados do Prontuário Clínico</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-bold text-slate-600">Idade *</label>
                    <input 
                      id="portal_patient_age"
                      type="number" 
                      required 
                      value={age} 
                      onChange={e => setAge(e.target.value)} 
                      placeholder="35"
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-bold text-slate-600">Gênero</label>
                    <select 
                      value={gender} 
                      onChange={e => setGender(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                    >
                      <option value="Masculino">Masculino</option>
                      <option value="Feminino">Feminino</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-bold text-slate-600">Celular / Telefone *</label>
                    <input 
                      type="text" 
                      required 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)} 
                      placeholder="+55 (11) 9..." 
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-bold text-slate-600">Fator Sanguíneo</label>
                    <input 
                      type="text" 
                      value={bloodType} 
                      onChange={e => setBloodType(e.target.value)} 
                      placeholder="O+, A-, AB+..." 
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold" 
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              id="portal_primary_btn"
              type="submit"
              disabled={loading}
              className="w-full mt-3 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs uppercase tracking-wide transition-all shadow-md active:scale-[0.98] disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? 'Processando conexões...' : (
                activeMode === 'login' ? 'Conectar à Plataforma' : 'Finalizar Cadastro Firebase'
              )}
            </button>
          </form>

          {/* Toggle navigation links */}
          <div className="mt-6 border-t border-slate-100 pt-4 flex flex-col gap-2 items-center text-xs">
            {activeMode === 'login' ? (
              <>
                <button 
                  id="portal_goto_register_doctor"
                  onClick={() => setActiveMode('register_doctor')} 
                  className="text-teal-600 font-bold hover:underline"
                >
                  Doutor(a): Não tem conta? <span className="underline">Cadastre-se com CRM</span>
                </button>
                <button 
                  id="portal_goto_register_patient"
                  onClick={() => setActiveMode('register_patient')} 
                  className="text-slate-500 font-semibold hover:underline"
                >
                  Paciente: Registre sua Ficha Prontuário aqui &rarr;
                </button>
              </>
            ) : (
              <button 
                id="portal_goto_login"
                onClick={() => {
                  setActiveMode('login');
                  setErrorText(null);
                }} 
                className="text-teal-600 font-bold hover:underline"
              >
                Já tem cadastro? Acesse o portal clicando aqui
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
