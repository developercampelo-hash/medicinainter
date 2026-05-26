export interface VitalRecord {
  timestamp: string;
  heartRate: number; // Freq Cardíaca
  bloodPressureSystolic: number; // Pressão Sistólica
  bloodPressureDiastolic: number; // Pressão Diastólica
  bloodOxygen: number; // Saturação O2
  temperature: number; // Temperatura °C
  bloodGlucose: number; // Glicose
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other' | 'Masculino' | 'Feminino' | 'Outro';
  bloodType: string;
  email: string;
  phone: string;
  avatar: string;
  entryDate: string;
  recentSymptom?: string;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical' | 'Baixo' | 'Médio' | 'Alto' | 'Crítico';
  conditions: string[];
  allergies: string[];
  vitalsHistory: VitalRecord[];
  createdByUserId?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  time: string;
  reason: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'Agendado' | 'Concluído' | 'Cancelado';
  notes?: string;
  type: 'Checkup' | 'Consultation' | 'Emergency' | 'Follow-up' | 'Consulta' | 'Retorno' | 'Urgência';
  doctorId?: string;
}

export interface ScribeSession {
  id: string;
  timestamp: string;
  patientId: string;
  patientName: string;
  transcript: string;
  soapAnalysis?: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
    rawMarkdown?: string;
  };
  status: 'Draft' | 'Processing' | 'Completed' | 'Rascunho' | 'Processando' | 'Concluído';
}

export interface TriageRecord {
  id: string;
  patientId: string;
  patientName: string;
  timestamp: string;
  symptomsText: string;
  urgency: 'Low' | 'Medium' | 'High' | 'Critical' | 'Baixo' | 'Médio' | 'Alto' | 'Crítico';
  possibleCauses: string[];
  recommendations: string[];
  adviceWarning: string;
  fullReportMarkdown: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  avatar: string;
  availability: string;
  crm?: string;
  signature?: string; // Data URL for drawing
}

export interface AnamneseRecord {
  id: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  doctorName: string;
  doctorCrm: string;
  doctorSignature: string; // Signature Data URL
  timestamp: string;
  queixaPrincipal: string;
  historicoDoencaAtual: string;
  historicoMedico: string;
  historicoFamiliar: string;
  habitosVida: string;
  exameFisico: string;
  conclusaoAssessor: string; // Suggestion from expert AI
}

export interface UserSession {
  uid: string;
  email: string;
  name: string;
  role: 'medico' | 'paciente';
  crm?: string;
  signature?: string; // base64 ink
  patientIdLinked?: string; // if patient, points to their clinical folder
  pronoun?: 'Doutor' | 'Doutora' | '';
  avatar?: string;
}
