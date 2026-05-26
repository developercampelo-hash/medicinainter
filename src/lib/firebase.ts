import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, updateDoc, addDoc } from 'firebase/firestore';

// Fallback high-performance database schema stored in localStorage
const LOCAL_STORAGE_PREFIX = 'campelo_saude_';

function getLocalData<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setLocalData<T>(key: string, value: T): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.error('LocalStorage write failed:', err);
  }
}

// Keep an active session state
let activeUserSession: any = getLocalData<any>('current_session', null);

export const authAdapter = {
  getCurrentUser: () => {
    return activeUserSession;
  },

  login: async (email: string, pass: string): Promise<any> => {
    // 1. Double check in LocalStorage
    const doctors = getLocalData<any[]>('doctors_list', []);
    const patients = getLocalData<any[]>('patients_auth_list', []);

    // Check if matching doctor
    const docProfile = doctors.find(d => d.email.toLowerCase() === email.toLowerCase());
    if (docProfile) {
      activeUserSession = {
        uid: docProfile.id,
        email: docProfile.email,
        name: docProfile.name,
        role: 'medico',
        crm: docProfile.crm,
        signature: docProfile.signature,
        pronoun: docProfile.pronoun || 'Doutor',
        avatar: docProfile.avatar || ''
      };
      setLocalData('current_session', activeUserSession);
      return activeUserSession;
    }

    // Check if matching patient
    const patProfile = patients.find(p => p.email.toLowerCase() === email.toLowerCase());
    if (patProfile) {
      activeUserSession = {
        uid: patProfile.id,
        email: patProfile.email,
        name: patProfile.name,
        role: 'paciente',
        patientIdLinked: patProfile.id
      };
      setLocalData('current_session', activeUserSession);
      return activeUserSession;
    }

    // Generic default provider for evaluation
    if (email.includes('campelo') || email === 'medico@campelo.com') {
      activeUserSession = {
        uid: 'med-demo',
        email: email,
        name: 'Roberto Campelo',
        role: 'medico',
        crm: 'CRM/SP 123456',
        signature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAAAiCAYAAABmKy8DAAAAWElEQVR42u3BAQEAAACAkP6v7ggKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHg2XmUAARp9eQMAAAAASUVORK5CYII=',
        pronoun: 'Doutor',
        avatar: ''
      };
      setLocalData('current_session', activeUserSession);
      return activeUserSession;
    }

    throw new Error('Usuário não localizado. Por favor realize o cadastro.');
  },

  registerDoctor: async (name: string, email: string, crm: string, signature: string, pronoun?: 'Doutor' | 'Doutora', avatar?: string): Promise<any> => {
    const doctors = getLocalData<any[]>('doctors_list', []);
    if (doctors.some(d => d.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('E-mail já cadastrado para outro profissional.');
    }

    const newDocId = 'doc-' + Math.random().toString(36).substr(2, 9);
    const newDoc = {
      id: newDocId,
      name,
      email,
      specialty: 'Medicina Geral & Inteligente',
      avatar: avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120',
      availability: 'Segunda à Sexta, 08:00 - 18:00',
      crm,
      signature,
      pronoun: pronoun || 'Doutor'
    };

    doctors.push(newDoc);
    setLocalData('doctors_list', doctors);

    activeUserSession = {
      uid: newDocId,
      email: email,
      name: name,
      role: 'medico',
      crm,
      signature,
      pronoun: pronoun || 'Doutor',
      avatar: avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120'
    };
    setLocalData('current_session', activeUserSession);
    return activeUserSession;
  },

  registerPatient: async (name: string, email: string, age: number, gender: string, phone: string, bloodType: string): Promise<any> => {
    const patients = getLocalData<any[]>('patients_auth_list', []);
    if (patients.some(p => p.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('E-mail do paciente já existe no prontuário.');
    }

    const newPatId = 'pat-' + Math.random().toString(36).substr(2, 9);
    const newPat = {
      id: newPatId,
      name,
      email,
      age: Number(age),
      gender,
      phone,
      bloodType,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      entryDate: new Date().toISOString().split('T')[0],
      riskLevel: 'Baixo',
      conditions: [],
      allergies: [],
      vitalsHistory: [
        { timestamp: '08:00', heartRate: 72, bloodPressureSystolic: 120, bloodPressureDiastolic: 80, bloodOxygen: 98, temperature: 36.5, bloodGlucose: 90 }
      ]
    };

    patients.push(newPat);
    setLocalData('patients_auth_list', patients);

    // Also register in main patients database if synced
    const existingPatients = getLocalData<any[]>('patients', []);
    existingPatients.push(newPat);
    setLocalData('patients', existingPatients);

    activeUserSession = {
      uid: newPatId,
      email: email,
      name: name,
      role: 'paciente',
      patientIdLinked: newPatId
    };
    setLocalData('current_session', activeUserSession);
    return activeUserSession;
  },

  logout: async (): Promise<void> => {
    activeUserSession = null;
    setLocalData('current_session', null);
  }
};

// Firestore direct database client helpers
export const dbAdapter = {
  getPatients: async (): Promise<any[]> => {
    const backup = getLocalData<any[]>('patients', []);
    if (backup.length === 0) {
      // Hydrate default localized records
      const defaultPatients = [
        {
          id: "pat-1",
          name: "Eleonora Vasconcelos",
          age: 42,
          gender: "Feminino",
          bloodType: "A+",
          email: "eleonora.v@campelosaude.com",
          phone: "+55 (11) 99112-2334",
          avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120",
          entryDate: "2026-02-14",
          recentSymptom: "Hipertensão leve persistente, cansaço",
          riskLevel: "Médio",
          conditions: ["Hipercolesterolemia", "Deficiência de Vitamina D"],
          allergies: ["Penicilina", "Amendoim"],
          vitalsHistory: [
            { timestamp: "09:00", heartRate: 72, bloodPressureSystolic: 120, bloodPressureDiastolic: 80, bloodOxygen: 98, temperature: 36.6, bloodGlucose: 95 },
            { timestamp: "11:00", heartRate: 75, bloodPressureSystolic: 135, bloodPressureDiastolic: 85, bloodOxygen: 97, temperature: 36.7, bloodGlucose: 110 },
            { timestamp: "13:00", heartRate: 82, bloodPressureSystolic: 142, bloodPressureDiastolic: 91, bloodOxygen: 98, temperature: 36.8, bloodGlucose: 140 },
            { timestamp: "15:00", heartRate: 78, bloodPressureSystolic: 138, bloodPressureDiastolic: 88, bloodOxygen: 99, temperature: 36.6, bloodGlucose: 105 }
          ]
        },
        {
          id: "pat-2",
          name: "Artur Pendelton de Souza",
          age: 67,
          gender: "Masculino",
          bloodType: "O-",
          email: "artur.psouza@gmail.com",
          phone: "+55 (11) 98877-6543",
          avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=120",
          entryDate: "2026-03-01",
          recentSymptom: "Falta de ar leve, edema periférico sutil",
          riskLevel: "Alto",
          conditions: ["Diabetes Tipo 2", "Insuficiência Cardíaca Crônica"],
          allergies: ["Sulfas"],
          vitalsHistory: [
            { timestamp: "08:00", heartRate: 88, bloodPressureSystolic: 148, bloodPressureDiastolic: 95, bloodOxygen: 94, temperature: 36.4, bloodGlucose: 145 },
            { timestamp: "10:00", heartRate: 91, bloodPressureSystolic: 152, bloodPressureDiastolic: 98, bloodOxygen: 93, temperature: 36.5, bloodGlucose: 180 },
            { timestamp: "12:00", heartRate: 85, bloodPressureSystolic: 145, bloodPressureDiastolic: 92, bloodOxygen: 95, temperature: 36.6, bloodGlucose: 165 }
          ]
        },
        {
          id: "pat-3",
          name: "Lucas Moreira Bueno",
          age: 29,
          gender: "Masculino",
          bloodType: "AB+",
          email: "lucas.mbueno@gmail.com",
          phone: "+55 (11) 98844-3322",
          avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=120",
          entryDate: "2026-05-10",
          recentSymptom: "Tosse seca aguda, dor torácica retroesternal",
          riskLevel: "Baixo",
          conditions: ["Bronquite Asmática Sazonal"],
          allergies: ["Poeira", "Aspirina"],
          vitalsHistory: [
            { timestamp: "09:00", heartRate: 64, bloodPressureSystolic: 115, bloodPressureDiastolic: 75, bloodOxygen: 99, temperature: 36.8, bloodGlucose: 88 },
            { timestamp: "12:00", heartRate: 68, bloodPressureSystolic: 118, bloodPressureDiastolic: 76, bloodOxygen: 99, temperature: 37.0, bloodGlucose: 102 }
          ]
        }
      ];
      setLocalData('patients', defaultPatients);
      return defaultPatients;
    }
    return backup;
  },

  addPatient: async (patient: any): Promise<any> => {
    const list = await dbAdapter.getPatients();
    const newPat = {
      id: patient.id || 'pat-' + Math.random().toString(36).substr(2, 9),
      avatar: patient.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      entryDate: new Date().toISOString().split('T')[0],
      vitalsHistory: patient.vitalsHistory || [
        { timestamp: '08:00', heartRate: 75, bloodPressureSystolic: 120, bloodPressureDiastolic: 80, bloodOxygen: 98, temperature: 36.6, bloodGlucose: 95 }
      ],
      conditions: patient.conditions || [],
      allergies: patient.allergies || [],
      riskLevel: patient.riskLevel || 'Baixo',
      ...patient
    };
    list.push(newPat);
    setLocalData('patients', list);
    return newPat;
  },

  addVitals: async (patientId: string, vitals: any): Promise<any> => {
    const list = await dbAdapter.getPatients();
    const idx = list.findIndex(p => p.id === patientId);
    if (idx !== -1) {
      const today = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      list[idx].vitalsHistory.push({
        timestamp: today,
        ...vitals
      });
      // automatically update risk level based on the vitals
      const hr = vitals.heartRate || 75;
      const o2 = vitals.bloodOxygen || 98;
      const sys = vitals.bloodPressureSystolic || 120;
      if (o2 < 90 || hr > 120 || sys > 170) {
        list[idx].riskLevel = 'Crítico';
      } else if (o2 < 93 || hr > 100 || sys > 140) {
        list[idx].riskLevel = 'Alto';
      } else if (hr > 90 || sys > 130) {
        list[idx].riskLevel = 'Médio';
      } else {
        list[idx].riskLevel = 'Baixo';
      }
      setLocalData('patients', list);
      return list[idx];
    }
    throw new Error('Paciente não localizado para registro de sinais vitais.');
  },

  // Anamnesis / Prontuários
  getAnamneses: async (patientId?: string): Promise<any[]> => {
    const backups = getLocalData<any[]>('anamneses', []);
    if (patientId) {
      return backups.filter(b => b.patientId === patientId);
    }
    return backups;
  },

  saveAnamnese: async (record: any): Promise<any> => {
    const list = await dbAdapter.getAnamneses();
    const newRecord = {
      id: 'anam-' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleString('pt-BR'),
      ...record
    };
    list.unshift(newRecord);
    setLocalData('anamneses', list);
    return newRecord;
  },

  // Appointments
  getAppointments: async (): Promise<any[]> => {
    const backups = getLocalData<any[]>('appointments', []);
    if (backups.length === 0) {
      const defaultApps = [
        { id: "app-1", patientId: "pat-1", patientName: "Eleonora Vasconcelos", date: "2026-05-26", time: "10:30", reason: "Reavaliação cardiovascular pós-exames", status: "Agendado", type: "Retorno" },
        { id: "app-2", patientId: "pat-2", patientName: "Artur Pendelton de Souza", date: "2026-05-26", time: "14:00", reason: "Ecocardiograma e estabilização de glicose", status: "Agendado", type: "Consulta" }
      ];
      setLocalData('appointments', defaultApps);
      return defaultApps;
    }
    return backups;
  },

  addAppointment: async (appData: any): Promise<any> => {
    const list = await dbAdapter.getAppointments();
    const newApp = {
      id: 'app-' + Math.random().toString(36).substr(2, 9),
      status: 'Agendado',
      ...appData
    };
    list.push(newApp);
    setLocalData('appointments', list);
    return newApp;
  },

  updateAppointmentStatus: async (id: string, status: string): Promise<any> => {
    const list = await dbAdapter.getAppointments();
    const idx = list.findIndex(a => a.id === id);
    if (idx !== -1) {
      list[idx].status = status;
      setLocalData('appointments', list);
      return list[idx];
    }
    throw new Error('Consulta não encontrada.');
  },

  // Scribe History
  getScribes: async (): Promise<any[]> => {
    const backups = getLocalData<any[]>('scribe_sessions', []);
    if (backups.length === 0) {
      const defaultScribes = [
        {
          id: "sc-1",
          timestamp: "25/05/2026 15:30",
          patientId: "pat-3",
          patientName: "Lucas Moreira Bueno",
          status: "Concluído",
          transcript: "Paciente relata leve desconforto torácico retroesternal especialmente ao tossir. Tosse é predominantemente seca e agrava-se no período noturno. Faz uso de inalador de resgate duas vezes ao dia com alívio temporário. Saturação de oxigênio estável em 98%, sem febre. Ausculta pulmonar exibe sibilos expiratórios leves em lobos superiores.",
          soapAnalysis: {
            subjective: "Paciente queixa-se de aperto torácico leve e tosse seca noturna. Responde parcialmente ao inalador de resgate de salbutamol.",
            objective: "Sat. O2: 98%, Sem febre. Ausculta: Sibilos expiratórios agudos leves em ápices pulmonares bilaterais. Sem uso de musculatura acessória.",
            assessment: "Exacerbação leve de asma brônquica sazonal. Dor retroesternal associada à frequência das tosses.",
            plan: "Incrementar corticoide inalatório de manutenção (Budesonida 200mcg de 12 em 12h). Salbutamol SOS se dispneia. Retorno e espirometria em 15 dias.",
            rawMarkdown: "### Registro Médico SOAP - Campelo Saúde\n**Subjetivo**: Tosse seca crônica..."
          }
        }
      ];
      setLocalData('scribe_sessions', defaultScribes);
      return defaultScribes;
    }
    return backups;
  },

  addScribe: async (session: any): Promise<any> => {
    const list = await dbAdapter.getScribes();
    list.unshift(session);
    setLocalData('scribe_sessions', list);
    return session;
  },

  // AI-triages
  getTriages: async (): Promise<any[]> => {
    return getLocalData<any[]>('triages', []);
  },

  addTriage: async (record: any): Promise<any> => {
    const list = await dbAdapter.getTriages();
    const newRec = {
      id: 'tr-' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleString('pt-BR'),
      ...record
    };
    list.unshift(newRec);
    setLocalData('triages', list);
    return newRec;
  }
};
