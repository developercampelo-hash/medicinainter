import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined in the environment. AI features will fallback to deterministic rules.");
}

// In-memory clinical databases (acting as the Core EMR database)
let patients = [
  {
    id: "pat-1",
    name: "Eleanor Vance",
    age: 42,
    gender: "Female" as const,
    bloodType: "A+",
    email: "eleanor.vance@gmail.com",
    phone: "+1 (555) 0192-3312",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120",
    entryDate: "2026-02-14",
    recentSymptom: "Mild persistent hypertension, fatigue",
    riskLevel: "Medium" as const,
    conditions: ["Hypercholesterolemia", "Vit. D Deficiency"],
    allergies: ["Penicillin", "Peanuts"],
    vitalsHistory: [
      { timestamp: "09:00 AM", heartRate: 72, bloodPressureSystolic: 120, bloodPressureDiastolic: 80, bloodOxygen: 98, temperature: 36.6, bloodGlucose: 95 },
      { timestamp: "11:00 AM", heartRate: 75, bloodPressureSystolic: 135, bloodPressureDiastolic: 85, bloodOxygen: 97, temperature: 36.7, bloodGlucose: 110 },
      { timestamp: "01:00 PM", heartRate: 82, bloodPressureSystolic: 142, bloodPressureDiastolic: 91, bloodOxygen: 98, temperature: 36.8, bloodGlucose: 140 },
      { timestamp: "03:00 PM", heartRate: 78, bloodPressureSystolic: 138, bloodPressureDiastolic: 88, bloodOxygen: 99, temperature: 36.6, bloodGlucose: 105 },
      { timestamp: "05:00 PM", heartRate: 71, bloodPressureSystolic: 128, bloodPressureDiastolic: 82, bloodOxygen: 98, temperature: 36.5, bloodGlucose: 98 }
    ]
  },
  {
    id: "pat-2",
    name: "Arthur Pendelton",
    age: 67,
    gender: "Male" as const,
    bloodType: "O-",
    email: "arthur.p@outlook.com",
    phone: "+1 (555) 0144-8891",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=120",
    entryDate: "2026-03-01",
    recentSymptom: "Shortness of breath, mild peripheral edema",
    riskLevel: "High" as const,
    conditions: ["Type 2 Diabetes", "Chronic Heart Failure"],
    allergies: ["Sulfa Drugs"],
    vitalsHistory: [
      { timestamp: "08:00 AM", heartRate: 88, bloodPressureSystolic: 148, bloodPressureDiastolic: 95, bloodOxygen: 94, temperature: 36.4, bloodGlucose: 145 },
      { timestamp: "10:00 AM", heartRate: 91, bloodPressureSystolic: 152, bloodPressureDiastolic: 98, bloodOxygen: 93, temperature: 36.5, bloodGlucose: 180 },
      { timestamp: "12:00 PM", heartRate: 85, bloodPressureSystolic: 145, bloodPressureDiastolic: 92, bloodOxygen: 95, temperature: 36.6, bloodGlucose: 165 },
      { timestamp: "02:00 PM", heartRate: 89, bloodPressureSystolic: 140, bloodPressureDiastolic: 90, bloodOxygen: 94, temperature: 36.4, bloodGlucose: 155 },
      { timestamp: "04:00 PM", heartRate: 87, bloodPressureSystolic: 139, bloodPressureDiastolic: 89, bloodOxygen: 95, temperature: 36.5, bloodGlucose: 142 }
    ]
  },
  {
    id: "pat-3",
    name: "Lucas Moreira",
    age: 29,
    gender: "Male" as const,
    bloodType: "AB+",
    email: "lucas.m@gmail.com",
    phone: "+55 (11) 98877-6655",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=120",
    entryDate: "2026-05-10",
    recentSymptom: "Acute dry cough, retrosternal pain",
    riskLevel: "Low" as const,
    conditions: ["Seasonal Asthmatic Bronchitis"],
    allergies: ["Dust Mites", "Aspirin"],
    vitalsHistory: [
      { timestamp: "09:00 AM", heartRate: 64, bloodPressureSystolic: 115, bloodPressureDiastolic: 75, bloodOxygen: 99, temperature: 36.8, bloodGlucose: 88 },
      { timestamp: "12:00 PM", heartRate: 68, bloodPressureSystolic: 118, bloodPressureDiastolic: 76, bloodOxygen: 99, temperature: 37.0, bloodGlucose: 102 },
      { timestamp: "03:00 PM", heartRate: 70, bloodPressureSystolic: 112, bloodPressureDiastolic: 74, bloodOxygen: 98, temperature: 36.9, bloodGlucose: 90 }
    ]
  },
  {
    id: "pat-4",
    name: "Clara Schumann",
    age: 54,
    gender: "Female" as const,
    bloodType: "B-",
    email: "clara.s@schumann.com",
    phone: "+49 (030) 1245-7890",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120",
    entryDate: "2026-05-20",
    recentSymptom: "Severe acute chest pain radiating to left shoulder",
    riskLevel: "Critical" as const,
    conditions: ["Ischemic Heart Disease", "Hyperthyroidism"],
    allergies: ["Shellfish"],
    vitalsHistory: [
      { timestamp: "07:30 AM", heartRate: 104, bloodPressureSystolic: 165, bloodPressureDiastolic: 102, bloodOxygen: 91, temperature: 36.9, bloodGlucose: 130 },
      { timestamp: "07:45 AM", heartRate: 112, bloodPressureSystolic: 172, bloodPressureDiastolic: 106, bloodOxygen: 90, temperature: 37.1, bloodGlucose: 135 },
      { timestamp: "08:00 AM", heartRate: 108, bloodPressureSystolic: 158, bloodPressureDiastolic: 98, bloodOxygen: 93, temperature: 37.0, bloodGlucose: 128 }
    ]
  }
];

let appointments = [
  { id: "app-1", patientId: "pat-1", patientName: "Eleanor Vance", date: "2026-05-26", time: "10:30 AM", reason: "Cardiovascular reassessment after lipid test", status: "Scheduled" as const, type: "Follow-up" as const },
  { id: "app-2", patientId: "pat-2", patientName: "Arthur Pendelton", date: "2026-05-26", time: "02:00 PM", reason: "Echocardiogram and blood glucose stabilization overview", status: "Scheduled" as const, type: "Consultation" as const },
  { id: "app-3", patientId: "pat-3", patientName: "Lucas Moreira", date: "2026-05-27", time: "09:00 AM", reason: "Asthmatic inhaler dosage adjustment", status: "Scheduled" as const, type: "Checkup" as const },
  { id: "app-4", patientId: "pat-4", patientName: "Clara Schumann", date: "2026-05-26", time: "08:15 AM", reason: "Immediate cardiac monitoring & pain diagnosis", status: "Completed" as const, type: "Emergency" as const }
];

let scribeSessions: any[] = [
  {
    id: "sc-1",
    timestamp: "2026-05-25 15:30 PM",
    patientId: "pat-3",
    patientName: "Lucas Moreira",
    status: "Completed" as const,
    transcript: "Patient reports mild retrosternal chest discomfort especially when coughing. Cough is mostly dry and worse at night. Using rescue inhaler twice daily with limited relief. Blood oxygen is stable at 98%, no fever. Chest sounds exhibit soft expiratory wheezing in upper lobes.",
    soapAnalysis: {
      subjective: "Patient experiences chest tightness and dry cough aggravated at night. Responding partially to albuterol rescue inhaler, demanding 2 puffs daily.",
      objective: "O2 Sat: 98%, Temp: 36.9°C. Auscultation: Mild high-pitched expiratory wheezing localized in bilateral upper lobes. No accessory muscle use.",
      assessment: "Acute exacerbation of seasonal bronchial asthma. Retrosternal discomfort secondary to frequent intense dry coughing.",
      plan: "Increase maintenance inhaled corticosteroids (Budesonide 200mcg twice daily). Substitute rescue albuterol as-needed with strict instructions on urgent clinic visits if dyspnea increases. Schedule 2 weeks spirometry checkup.",
      rawMarkdown: "### SOAP Clinical Record\n\n**Subjective:** ...\n**Objective:** ..."
    }
  }
];

let triageRecords: any[] = [];

// ==========================================
// Patient API endpoints
// ==========================================
app.get("/api/patients", (req, res) => {
  res.json(patients);
});

app.post("/api/patients", (req, res) => {
  const newPatient = {
    id: `pat-${patients.length + 1}`,
    vitalsHistory: [],
    avatar: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 500000)}?auto=format&fit=crop&q=80&w=120`,
    entryDate: new Date().toISOString().split('T')[0],
    ...req.body
  };
  patients.push(newPatient);
  res.status(201).json(newPatient);
});

app.put("/api/patients/:id/vitals", (req, res) => {
  const { id } = req.params;
  const patient = patients.find(p => p.id === id);
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const record = {
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...req.body
  };
  patient.vitalsHistory.push(record);
  
  // Calculate risk level based on newly inserted vitals as fallback
  const hr = record.heartRate;
  const sys = record.bloodPressureSystolic;
  const ox = record.bloodOxygen;
  
  if (ox < 90 || hr > 120 || sys > 170) {
    patient.riskLevel = "Critical";
  } else if (ox < 94 || hr > 100 || sys > 140) {
    patient.riskLevel = "High";
  } else if (hr > 90 || sys > 130) {
    patient.riskLevel = "Medium";
  } else {
    patient.riskLevel = "Low";
  }
  
  res.json(patient);
});

// ==========================================
// Appointment API endpoints
// ==========================================
app.get("/api/appointments", (req, res) => {
  res.json(appointments);
});

app.post("/api/appointments", (req, res) => {
  const newApp = {
    id: `app-${appointments.length + 1}`,
    ...req.body
  };
  appointments.push(newApp);
  res.status(201).json(newApp);
});

app.patch("/api/appointments/:id/status", (req, res) => {
  const { id } = req.params;
  const appItem = appointments.find(a => a.id === id);
  if (!appItem) return res.status(404).json({ error: "Appointment not found" });

  appItem.status = req.body.status;
  res.json(appItem);
});

// ==========================================
// AI-Powered Clinician Scribe Segment (SOAP Note Generator)
// ==========================================
app.post("/api/scribe/analyze", async (req, res) => {
  const { text, patientId, patientName } = req.body;
  if (!text) return res.status(400).json({ error: "Text transcript is required" });

  if (!ai) {
    // Return deterministic fallback mock of SOAP structured notes if API Key is not loaded
    const assessmentSoap = {
      subjective: "Patient presented with typical symptoms as reported: " + text.slice(0, 100),
      objective: "Vitals stable, normal respiratory rate. Diagnostic sounds normal unless specified.",
      assessment: "Symptomatology matches common regional patterns. Low acute indicator.",
      plan: "Standard hydration, rest, monitor temperature daily. Follow-up clinic review if persisting 3 days.",
      rawMarkdown: "### Fallback SOAP Generated Note (No API Key)\n\n*Subjective*: " + text
    };
    return res.json({ subjective: assessmentSoap.subjective, objective: assessmentSoap.objective, assessment: assessmentSoap.assessment, plan: assessmentSoap.plan });
  }

  try {
    const prompt = `You are an expert AI clinical scribe assisting doctors. 
A clinic consultation audio summary or doctor dictation notes was recorded:
"${text}"

For the patient "${patientName || 'Unknown Patient'}", transform this raw transcript into a highly refined, professional medical SOAP clinical progress card.
Format your response as a JSON object matching this schema structure:
{
  "subjective": "summarized subjective history of symptoms, patient voice, details",
  "objective": "physical exam remarks, captured vitals from transcript, objective values",
  "assessment": "differential diagnosis, clinical assessment, risks",
  "plan": "detailed next-steps, prescriptions, safety nets, medical exams ordered",
  "rawMarkdown": "A complete beautifully stylized medical document consolidating the SOAP card in comprehensive clinical markdown format."
}

Return strictly the raw JSON object, do not wrap in markdown blocks like \`\`\`json. Ensure strict compliance on medical clarity.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subjective: { type: Type.STRING },
            objective: { type: Type.STRING },
            assessment: { type: Type.STRING },
            plan: { type: Type.STRING },
            rawMarkdown: { type: Type.STRING }
          },
          required: ["subjective", "objective", "assessment", "plan", "rawMarkdown"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    
    // Save scribe session in backend
    const record = {
      id: `sc-${scribeSessions.length + 1}`,
      timestamp: new Date().toLocaleString(),
      patientId: patientId || "unknown",
      patientName: patientName || "General Intake",
      status: "Completed",
      transcript: text,
      soapAnalysis: parsed
    };
    scribeSessions.unshift(record);

    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini Scribe Error:", error);
    res.status(500).json({ error: "Failed to process medical transcription: " + error.message });
  }
});

// ==========================================
// AI Symptom Triage Checker & Clinical Insights
// ==========================================
app.post("/api/triage/check", async (req, res) => {
  const { symptomsText, patientId, patientName, temp, hr, o2 } = req.body;
  if (!symptomsText) return res.status(400).json({ error: "Symptom description is required" });

  if (!ai) {
    // Mock response fallback when API key is offline
    const fallbackResponse = {
      urgency: "Medium" as const,
      possibleCauses: ["Mild Systemic Reaction", "Respiratory Congestion", "Fatigue Syndrome"],
      recommendations: ["Ensure rest and sleep", "Avoid triggers", "Maintain liquid intake"],
      adviceWarning: "Please consult an offline doctor for safety reasons.",
      fullReportMarkdown: "### Fallback Triage Report (API Key Offline)\nSymptoms: " + symptomsText
    };
    return res.json(fallbackResponse);
  }

  try {
    const prompt = `You are a licensed medical expert triage AI.
An intake report has been submitted for patient ${patientName || "Anonymous"}:
Symptoms reported: "${symptomsText}"
Current recorded vitals: Temperature: ${temp || "N/A"}°C, Heart Rate: ${hr || "N/A"} bpm, Blood Oxygen O2: ${o2 || "N/A"}%.

Evaluate this clinical intake carefully. Grade the patient's immediate health urgency level: "Low", "Medium", "High", or "Critical".
Generate a list of possible matching medical conditions/causes, first-aid tips or immediate clinical recommendations, a prominent warning disclaimer, and a styled patient-friendly medical guidelines report.

Structure your response into the following JSON schema:
{
  "urgency": "Low" | "Medium" | "High" | "Critical",
  "possibleCauses": ["cause 1", "cause 2"],
  "recommendations": ["step 1", "step 2"],
  "adviceWarning": "a strict critical medical disclaimer advising physical visits if worsening",
  "fullReportMarkdown": "An beautiful medical layout with headers, bulletin points, explanation of vitals impacts, and triage priority explanation."
}

Return strictly a valid JSON object matching this schema. Avoid markdown blocks wrappers in response.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            urgency: { type: Type.STRING, description: "Low, Medium, High, or Critical" },
            possibleCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            adviceWarning: { type: Type.STRING },
            fullReportMarkdown: { type: Type.STRING }
          },
          required: ["urgency", "possibleCauses", "recommendations", "adviceWarning", "fullReportMarkdown"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");

    // Persist triage report records in-memory
    const newRecord = {
      id: `tr-${triageRecords.length + 1}`,
      patientId: patientId || "anon",
      patientName: patientName || "Visitor",
      timestamp: new Date().toLocaleString(),
      symptomsText,
      ...parsed
    };
    triageRecords.unshift(newRecord);

    // If patient is known, update their recent symptom and potentially their risk level!
    if (patientId) {
      const p = patients.find(pat => pat.id === patientId);
      if (p) {
        p.recentSymptom = symptomsText;
        p.riskLevel = parsed.urgency;
      }
    }

    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini Triage Error:", error);
    res.status(500).json({ error: "Failed to perform AI symptom check: " + error.message });
  }
});

// Get all previous scribe/triage records
app.get("/api/reports/scribe", (req, res) => {
  res.json(scribeSessions);
});

app.get("/api/reports/triage", (req, res) => {
  res.json(triageRecords);
});

// ==========================================
// AI-Powered Layman-to-Medical Term Translator for Anamnese
// ==========================================
app.post("/api/anamnese/translate-terms", async (req, res) => {
  const { patientWords } = req.body;
  if (!patientWords) return res.status(400).json({ error: "Patient words are required" });

  if (!ai) {
    const lowercase = patientWords.toLowerCase();
    let term = "Sintomatologia inespecífica";
    let cid = "R69";
    let detail = "Investigação diagnóstica em curso.";

    if (lowercase.includes("cabeça") || lowercase.includes("dor de cabeça")) {
      term = "Cefaleia Aguda / Hemicrania";
      cid = "R51";
      detail = "Sensação dolorosa referida na região cefálica, de caráter tensional ou vascular.";
    } else if (lowercase.includes("barriga") || lowercase.includes("estômago") || lowercase.includes("dor na barriga") || lowercase.includes("dor de barriga")) {
      term = "Algia Abdominal / Dor Epigástrica";
      cid = "R10.4";
      detail = "Desconforto doloroso referenciado em topografia visceral abdominal.";
    } else if (lowercase.includes("ar") || lowercase.includes("falta de ar") || lowercase.includes("cansaço")) {
      term = "Dispneia de Esforço / Desconforto Respiratório";
      cid = "R06.0";
      detail = "Dificuldade ventilatória percebida de forma subjetiva, com padrão de hiperpneia secundária.";
    } else if (lowercase.includes("enjoo") || lowercase.includes("vomito") || lowercase.includes("vômito")) {
      term = "Sialorreia com Náuseas e Êmese";
      cid = "R11";
      detail = "Estímulo emético central ou periférico com refluxo gástrico associado.";
    } else if (lowercase.includes("peito") || lowercase.includes("dor no peito")) {
      term = "Precordialgia / Angina Pectoris a esclarecer";
      cid = "I20.9";
      detail = "Dor torácica anterior com padrão constritivo. Necessita exclusão de coronariopatia aguda.";
    } else if (lowercase.includes("febre")) {
      term = "Hipertermia / Estado Febril";
      cid = "R50.9";
      detail = "Elevação patológica da temperatura corporal basal acima de 37.8°C.";
    }

    const mockResult = {
      technicalTerm: term,
      clinicalSynonym: "Terminologia Médica Adequada",
      cid10: cid,
      patientWordsMatched: patientWords,
      definition: detail
    };
    return res.json(mockResult);
  }

  try {
    const prompt = `You are an expert AI clinical semiologist assisting Brazilian doctors.
The patient explained their symptoms in informal layman's Portuguese (Brazilian Portuguese):
"${patientWords}"

Translate this patient's description into a highly precise medical technical term/semiological wording (proposta em português) to help the doctor structure the anamnesis/medical record text.
Provide your response as a JSON object matching this schema:
{
  "technicalTerm": "Proposed clinical term in Portuguese (e.g., Cefaleia Pulsátil, Disúria, Claudicação Intermitente)",
  "clinicalSynonym": "Medical synonym/related terminology",
  "cid10": "Most relevant ICD-10/CID-10 code (e.g., R51, R06.0)",
  "patientWordsMatched": "Layman phrases translated from user's text",
  "definition": "Brief physiological explanation describing the technical semiology of this term"
}

Return ONLY the raw JSON object, without any markdown formatting wrappers.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            technicalTerm: { type: Type.STRING },
            clinicalSynonym: { type: Type.STRING },
            cid10: { type: Type.STRING },
            patientWordsMatched: { type: Type.STRING },
            definition: { type: Type.STRING }
          },
          required: ["technicalTerm", "clinicalSynonym", "cid10", "patientWordsMatched", "definition"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini Translate Terms Error:", error);
    res.status(500).json({ error: "Failed to translate clinical terms: " + error.message });
  }
});


// Handle SPA and assets routing
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
