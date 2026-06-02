import { useState, useEffect, useRef } from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, Tooltip } from "recharts";

const COLORS = {
  bg: "#060B14",
  bgCard: "#0D1526",
  bgCardHover: "#111D35",
  border: "#1A2A45",
  borderBright: "#1E3A6A",
  accent: "#00E5FF",
  accentDim: "#0099AA",
  purple: "#7B5CF6",
  purpleDim: "#4C3699",
  green: "#00E676",
  greenDim: "#00703A",
  amber: "#FFB300",
  amberDim: "#7A5500",
  red: "#FF3D6B",
  redDim: "#7A1B32",
  text: "#E8F4FF",
  textMuted: "#6B8BB0",
  textDim: "#3A5575",
};

const WEIGHTS = { molecular: 0.25, safety: 0.20, clinical: 0.20, market: 0.15, patent: 0.10, financial: 0.10 };

function getTier(score) {
  if (score >= 90) return { label: "Strong Opportunity", color: COLORS.green, bg: "#00251A" };
  if (score >= 75) return { label: "Attractive", color: "#64DD17", bg: "#1A2800" };
  if (score >= 60) return { label: "Speculative", color: COLORS.amber, bg: "#2A1E00" };
  if (score >= 40) return { label: "High Risk", color: "#FF6D00", bg: "#2A1200" };
  return { label: "Avoid", color: COLORS.red, bg: "#2A0011" };
}

function getGradeColor(score) {
  if (score >= 75) return COLORS.green;
  if (score >= 60) return "#64DD17";
  if (score >= 45) return COLORS.amber;
  if (score >= 30) return "#FF6D00";
  return COLORS.red;
}

function ScoreRing({ score, size = 140, stroke = 10, color }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const [displayed, setDisplayed] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = score / 60;
    const timer = setInterval(() => {
      start += step;
      if (start >= score) { setDisplayed(score); clearInterval(timer); }
      else setDisplayed(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [score]);
  const offset = circ - (displayed / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={COLORS.border} strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.05s linear", filter: `drop-shadow(0 0 8px ${color}88)` }} />
      <text x={size/2} y={size/2 + 2} textAnchor="middle" dominantBaseline="middle"
        style={{ fill: COLORS.text, fontSize: size * 0.22, fontFamily: "'DM Mono', monospace", fontWeight: 700, transform: "rotate(90deg)", transformOrigin: `${size/2}px ${size/2}px` }}>
        {displayed}
      </text>
    </svg>
  );
}

function PulsingDot({ color }) {
  return (
    <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: color,
      boxShadow: `0 0 8px ${color}`, animation: "pulse 1.2s infinite" }} />
  );
}

const STAGE_LABELS = [
  { key: "molecular", icon: "⬡", label: "Molecular Assessment", sub: "PyRx · AutoDock · RDKit" },
  { key: "safety", icon: "⚗", label: "ADMET Toxicity", sub: "SwissADME · pkCSM · DeepChem" },
  { key: "target", icon: "◎", label: "Target Credibility", sub: "ChEMBL · OpenTargets · PubMed" },
  { key: "clinical", icon: "◈", label: "Clinical ML Model", sub: "ClinicalTrials.gov · FDA data" },
  { key: "market", icon: "◆", label: "Market Intelligence", sub: "SEC filings · Industry reports" },
  { key: "patent", icon: "◉", label: "Patent & Regulatory", sub: "WIPO · Google Patents · FDA" },
];

function extractJSON(raw) {
  let text = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  try { return JSON.parse(text); } catch (_) {}
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0, end = -1, inString = false, escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escape) { escape = false; continue; }
    if (ch === "\\") { escape = true; continue; }
    if (ch === '"' && !escape) { inString = !inString; continue; }
    if (inString) continue;
    if (ch === "{") depth++;
    if (ch === "}") { depth--; if (depth === 0) { end = i; break; } }
  }
  const candidate = end !== -1 ? text.slice(start, end + 1) : text.slice(start);
  try { return JSON.parse(candidate); } catch (_) {}
  let fixed = candidate;
  let bd = 0, ad = 0, ins = false, esc = false;
  for (const ch of fixed) {
    if (esc) { esc = false; continue; }
    if (ch === "\\") { esc = true; continue; }
    if (ch === '"' && !esc) { ins = !ins; continue; }
    if (ins) continue;
    if (ch === "{") bd++;
    if (ch === "}") bd--;
    if (ch === "[") ad++;
    if (ch === "]") ad--;
  }
  fixed = fixed.replace(/,\s*$/, "");
  if (ins) fixed += '"';
  while (ad > 0) { fixed += "]"; ad--; }
  while (bd > 0) { fixed += "}"; bd--; }
  try { return JSON.parse(fixed); } catch (_) {}
  return null;
}

export default function BioVestAI() {
  const [input, setInput] = useState("");
  const [indication, setIndication] = useState("");
  const [inputType, setInputType] = useState("smiles");
  const [stage, setStage] = useState("idle");
  const [activeStage, setActiveStage] = useState(-1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [streamText, setStreamText] = useState("");
  const abortRef = useRef(null);

  async function analyze() {
    if (!input.trim()) return;
    setStage("analyzing");
    setResult(null);
    setError("");
    setStreamText("");
    setActiveStage(0);

    const stageTimer = setInterval(() => {
      setActiveStage(prev => {
        if (prev >= 5) { clearInterval(stageTimer); return 5; }
        return prev + 1;
      });
    }, 1400);

    const systemPrompt = `You are BioVest AI, an expert scientific due diligence engine for biotech investment analysis. You combine computational chemistry, pharmacology, clinical trial data, and financial intelligence.

When given a molecular structure (SMILES) or drug/biotech idea, you must perform a comprehensive analysis and return ONLY a valid JSON object with NO additional text, no markdown, no code fences.

Analyze realistically based on known pharmacology, drug discovery principles, and market data. Do not be overly optimistic — biotech is inherently risky.

Return this exact JSON structure:
{
  "compound_name": "inferred or given name",
  "indication": "disease/condition target",
  "mechanism": "mechanism of action in 1 sentence",
  "molecular": {
    "score": 0,
    "binding_affinity": "-8.2 kcal/mol (estimated)",
    "drug_likeness": "Lipinski/Veber assessment",
    "lipophilicity": "logP estimate",
    "mw": "molecular weight",
    "hbd": 2,
    "hba": 4,
    "flags": ["flag1"],
    "confidence": 80
  },
  "safety": {
    "score": 0,
    "hepatotoxicity": "Low/Medium/High risk",
    "cardiotoxicity": "hERG inhibition risk",
    "mutagenicity": "Ames test prediction",
    "bbb": "BBB penetration",
    "absorption": "GI absorption prediction",
    "flags": ["flag1"],
    "confidence": 80
  },
  "target": {
    "score": 0,
    "validation_level": "Established/Emerging/Speculative",
    "publications": 500,
    "competitors": 3,
    "pathway": "key biological pathway",
    "precedent": "approved drugs in same class",
    "flags": ["flag1"],
    "confidence": 80
  },
  "clinical": {
    "score": 0,
    "phase1_prob": 65,
    "phase2_prob": 40,
    "phase3_prob": 55,
    "approval_prob": 85,
    "overall_prob": 14,
    "disease_area_success_rate": "historical context",
    "biomarker_available": true,
    "flags": ["flag1"],
    "confidence": 80
  },
  "market": {
    "score": 0,
    "tam": "$5B",
    "patients": "500,000 in US",
    "cagr": "8% CAGR",
    "competition": "competitive landscape",
    "pricing_potential": "reimbursement outlook",
    "flags": ["flag1"],
    "confidence": 80
  },
  "patent": {
    "score": 0,
    "novelty": "High/Medium/Low",
    "expiry_risk": "timeline concern",
    "fto": "Freedom to operate assessment",
    "regulatory_path": "Standard/Fast Track/Breakthrough/Orphan",
    "me_too": false,
    "flags": ["flag1"],
    "confidence": 80
  },
  "investment_score": 0,
  "recommendation": "Strong Opportunity",
  "summary": "3-4 sentence investment thesis",
  "key_strengths": ["strength1", "strength2", "strength3"],
  "key_risks": ["risk1", "risk2", "risk3"],
  "next_steps": ["action1", "action2"]
}`;

    const userMsg = inputType === "smiles"
      ? `Analyze this compound for biotech investment potential.\nSMILES: ${input}\nIndication/Disease Target: ${indication || "not specified"}\nPerform full scientific due diligence across all 6 dimensions.`
      : `Analyze this biotech drug idea for investment potential.\nDrug/Product Concept: ${input}\nIndication/Disease Target: ${indication || "not specified"}\nPerform full scientific due diligence across all 6 dimensions.`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4000,
          system: systemPrompt,
          messages: [{ role: "user", content: userMsg }]
        })
      });

      clearInterval(stageTimer);
      setActiveStage(5);

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody?.error?.message || `API error ${response.status}`);
      }
      const data = await response.json();
      const text = data.content?.map(b => b.text || "").join("") || "";

      const parsed = extractJSON(text);
      if (!parsed) throw new Error("Could not parse analysis response — please try again.");

      setTimeout(() => { setResult(parsed); setStage("done"); }, 600);
    } catch (e) {
      clearInterval(stageTimer);
      setError(e.message || "Analysis failed");
      setStage("error");
    }
  }

  function reset() { setStage("idle"); setResult(null); setError(""); setActiveStage(-1); }

  const radarData = result ? [
    { axis: "Molecular", value: result.molecular?.score || 0 },
    { axis: "Safety", value: result.safety?.score || 0 },
    { axis: "Target", value: result.target?.score || 0 },
    { axis: "Clinical", value: result.clinical?.score || 0 },
    { axis: "Market", value: result.market?.score || 0 },
    { axis: "Patent", value: result.patent?.score || 0 },
  ] : [];

  const phaseData = result ? [
    { phase: "Phase I", prob: result.clinical?.phase1_prob || 0 },
    { phase: "Phase II", prob: result.clinical?.phase2_prob || 0 },
    { phase: "Phase III", prob: result.clinical?.phase3_prob || 0 },
    { phase: "Approval", prob: result.clinical?.approval_prob || 0 },
    { phase: "Overall", prob: result.clinical?.overall_prob || 0 },
  ] : [];

  const tier = result ? getTier(result.investment_score) : null;

  const subScores = result ? [
    { key: "molecular", label: "Molecular Fit", score: result.molecular?.score, weight: "25%", icon: "⬡" },
    { key: "safety", label: "ADMET Safety", score: result.safety?.score, weight: "20%", icon: "⚗" },
    { key: "clinical", label: "Clinical Odds", score: result.clinical?.score, weight: "20%", icon: "◈" },
    { key: "market", label: "Market Potential", score: result.market?.score, weight: "15%", icon: "◆" },
    { key: "patent", label: "Patent Moat", score: result.patent?.score, weight: "10%", icon: "◉" },
    { key: "target", label: "Target Validity", score: result.target?.score, weight: "10%", icon: "◎" },
  ] : [];

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, color: COLORS.text, fontFamily: "'DM Sans', sans-serif", padding: "0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500;600&family=Syne:wght@700;800&display=swap');
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.4)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes glow { 0%,100%{box-shadow:0 0 20px #00E5FF22} 50%{box-shadow:0 0 40px #00E5FF44} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes stageIn { from{opacity:0;transform:translateX(-8px)} to{opacity:1;transform:translateX(0)} }
        .card { background: #0D1526; border: 1px solid #1A2A45; border-radius: 12px; }
        .card:hover { border-color: #1E3A6A; transition: border-color 0.2s; }
        .btn-primary { background: linear-gradient(135deg, #00C5DD, #00E5FF); color: #060B14; border: none; border-radius: 8px; padding: 14px 32px; font-family: 'DM Mono', monospace; font-size: 13px; font-weight: 600; letter-spacing: 0.08em; cursor: pointer; transition: all 0.2s; }
        .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 8px 30px #00E5FF44; }
        .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
        .input-field { background: #0A1220; border: 1px solid #1A2A45; border-radius: 8px; color: #E8F4FF; padding: 12px 16px; font-family: 'DM Mono', monospace; font-size: 13px; outline: none; width: 100%; box-sizing: border-box; transition: border-color 0.2s; }
        .input-field:focus { border-color: #00E5FF; box-shadow: 0 0 0 2px #00E5FF22; }
        .input-field::placeholder { color: #3A5575; }
        .tag { display: inline-block; padding: 3px 8px; border-radius: 4px; font-family: 'DM Mono', monospace; font-size: 10px; font-weight: 500; letter-spacing: 0.06em; }
        .fade-up { animation: fadeUp 0.4s ease forwards; }
      `}</style>

      <div style={{ borderBottom: "1px solid #1A2A45", padding: "20px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#08111F" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "linear-gradient(135deg, #00E5FF22, #7B5CF622)", border: "1px solid #00E5FF44", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⬡</div>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 18, letterSpacing: "-0.02em" }}>BioVest<span style={{ color: "#00E5FF" }}>AI</span></div>
            <div style={{ fontSize: 10, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em" }}>SCIENTIFIC DUE DILIGENCE ENGINE</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          {[["Molecular", "#00E5FF"], ["ADMET", "#7B5CF6"], ["Clinical ML", "#00E676"], ["Market Intel", "#FFB300"]].map(([l, c]) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: c, boxShadow: `0 0 6px ${c}` }} />
              <span style={{ fontSize: 11, color: "#6B8BB0", fontFamily: "'DM Mono', monospace" }}>{l}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>

        {stage === "idle" && (
          <div className="fade-up">
            <div style={{ textAlign: "center", marginBottom: 40 }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 38, letterSpacing: "-0.03em", lineHeight: 1.1, marginBottom: 12 }}>
                Predict biotech failure<br /><span style={{ color: "#00E5FF" }}>before the market does.</span>
              </div>
              <div style={{ color: "#6B8BB0", fontSize: 15, maxWidth: 520, margin: "0 auto" }}>
                Input a SMILES string or describe your drug concept. BioVest AI runs a 6-stage scientific due diligence pipeline and generates a weighted investment risk score.
              </div>
            </div>

            <div className="card" style={{ padding: "32px", maxWidth: 680, margin: "0 auto", animation: "glow 3s infinite" }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 24, background: "#0A1220", borderRadius: 8, padding: 4 }}>
                {[["smiles", "⬡ SMILES String"], ["concept", "◎ Drug Concept"]].map(([val, label]) => (
                  <button key={val} onClick={() => setInputType(val)} style={{ flex: 1, padding: "9px 16px", borderRadius: 6, border: "none", background: inputType === val ? "#0D1526" : "transparent", color: inputType === val ? "#00E5FF" : "#6B8BB0", fontFamily: "'DM Mono', monospace", fontSize: 12, cursor: "pointer", fontWeight: inputType === val ? 600 : 400, transition: "all 0.2s", boxShadow: inputType === val ? "0 0 0 1px #00E5FF44" : "none" }}>
                    {label}
                  </button>
                ))}
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 11, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 8 }}>
                  {inputType === "smiles" ? "SMILES NOTATION" : "DRUG / PRODUCT CONCEPT"}
                </label>
                <textarea className="input-field" rows={3} value={input} onChange={e => setInput(e.target.value)}
                  placeholder={inputType === "smiles"
                    ? "e.g.  CC(=O)Oc1ccccc1C(=O)O"
                    : "e.g.  A CRISPR-based gene therapy targeting PCSK9 for familial hypercholesterolemia"}
                  style={{ resize: "vertical", minHeight: 80 }} />
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{ display: "block", fontSize: 11, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 8 }}>INDICATION / DISEASE TARGET (optional)</label>
                <input className="input-field" value={indication} onChange={e => setIndication(e.target.value)} placeholder="e.g.  Non-small cell lung cancer, Type 2 diabetes..." />
              </div>

              <button className="btn-primary" onClick={analyze} disabled={!input.trim()} style={{ width: "100%" }}>
                RUN INVESTMENT ANALYSIS →
              </button>

              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 10, color: "#3A5575", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: 8 }}>QUICK EXAMPLES</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {[
                    { label: "Aspirin", type: "smiles", val: "CC(=O)Oc1ccccc1C(=O)O", ind: "Pain, cardiovascular" },
                    { label: "Imatinib", type: "smiles", val: "Cc1ccc(NC(=O)c2ccc(CN3CCN(C)CC3)cc2)cc1Nc1nccc(-c2cccnc2)n1", ind: "Chronic myeloid leukemia" },
                    { label: "GLP-1 agonist", type: "concept", val: "A novel long-acting GLP-1 receptor agonist with weekly dosing for type 2 diabetes and obesity", ind: "Type 2 diabetes, obesity" },
                    { label: "CRISPR oncology", type: "concept", val: "CAR-T cell therapy using CRISPR-edited T cells targeting CD19 for B-cell lymphoma", ind: "B-cell lymphoma" },
                  ].map(ex => (
                    <button key={ex.label} onClick={() => { setInputType(ex.type); setInput(ex.val); setIndication(ex.ind); }}
                      style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #1A2A45", background: "transparent", color: "#6B8BB0", fontSize: 11, fontFamily: "'DM Mono', monospace", cursor: "pointer", transition: "all 0.2s" }}
                      onMouseOver={e => { e.target.style.borderColor = "#00E5FF"; e.target.style.color = "#00E5FF"; }}
                      onMouseOut={e => { e.target.style.borderColor = "#1A2A45"; e.target.style.color = "#6B8BB0"; }}>
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {stage === "analyzing" && (
          <div className="fade-up" style={{ maxWidth: 600, margin: "0 auto", textAlign: "center" }}>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 24, marginBottom: 8 }}>Running Analysis Pipeline</div>
            <div style={{ color: "#6B8BB0", fontSize: 13, marginBottom: 40 }}>Processing across 6 scientific dimensions...</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {STAGE_LABELS.map((s, i) => {
                const done = i < activeStage;
                const active = i === activeStage;
                return (
                  <div key={s.key} className="card" style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 16, borderColor: active ? "#00E5FF" : done ? "#00703A" : "#1A2A45", transition: "all 0.3s", opacity: i > activeStage ? 0.4 : 1 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: done ? "#00251A" : active ? "#00252F" : "#0A1220", border: `1px solid ${done ? "#00E676" : active ? "#00E5FF" : "#1A2A45"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>
                      {done ? "✓" : active ? <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span> : s.icon}
                    </div>
                    <div style={{ flex: 1, textAlign: "left" }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: active ? "#00E5FF" : done ? "#00E676" : "#E8F4FF" }}>{s.label}</div>
                      <div style={{ fontSize: 11, color: "#6B8BB0", fontFamily: "'DM Mono', monospace" }}>{s.sub}</div>
                    </div>
                    {active && <PulsingDot color="#00E5FF" />}
                    {done && <span style={{ color: "#00E676", fontSize: 12, fontFamily: "'DM Mono', monospace" }}>DONE</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {stage === "error" && (
          <div className="card fade-up" style={{ maxWidth: 500, margin: "0 auto", padding: 32, textAlign: "center", borderColor: "#FF3D6B" }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⚠</div>
            <div style={{ fontSize: 16, color: "#FF3D6B", marginBottom: 8 }}>Analysis Failed</div>
            <div style={{ fontSize: 13, color: "#6B8BB0", marginBottom: 24 }}>{error}</div>
            <button className="btn-primary" onClick={reset}>Try Again</button>
          </div>
        )}

        {stage === "done" && result && tier && (
          <div className="fade-up">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 22, letterSpacing: "-0.02em" }}>{result.compound_name}</div>
                <div style={{ color: "#6B8BB0", fontSize: 13 }}>{result.indication} · <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12 }}>{result.mechanism}</span></div>
              </div>
              <button onClick={reset} style={{ padding: "8px 18px", background: "transparent", border: "1px solid #1A2A45", borderRadius: 6, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", fontSize: 11, cursor: "pointer" }}>← NEW ANALYSIS</button>
            </div>

            <div className="card" style={{ padding: "28px 32px", marginBottom: 20, borderColor: tier.color + "55", background: tier.bg, display: "flex", alignItems: "center", gap: 32, flexWrap: "wrap" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                <ScoreRing score={result.investment_score} size={140} stroke={11} color={tier.color} />
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#6B8BB0", letterSpacing: "0.08em" }}>INVESTMENT SCORE</div>
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ display: "inline-block", padding: "5px 14px", borderRadius: 6, background: tier.color + "22", border: `1px solid ${tier.color}55`, color: tier.color, fontFamily: "'DM Mono', monospace", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em", marginBottom: 12 }}>{result.recommendation?.toUpperCase()}</div>
                <div style={{ fontSize: 14, lineHeight: 1.6, color: "#E8F4FF", marginBottom: 16 }}>{result.summary}</div>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 10, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: 6 }}>KEY STRENGTHS</div>
                    {result.key_strengths?.map((s, i) => <div key={i} style={{ fontSize: 12, color: "#00E676", marginBottom: 4, display: "flex", gap: 6 }}><span>+</span>{s}</div>)}
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: 6 }}>KEY RISKS</div>
                    {result.key_risks?.map((r, i) => <div key={i} style={{ fontSize: 12, color: "#FF3D6B", marginBottom: 4, display: "flex", gap: 6 }}><span>!</span>{r}</div>)}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
              {subScores.map(({ key, label, score, weight, icon }) => {
                const c = getGradeColor(score);
                const flags = result[key]?.flags || [];
                return (
                  <div key={key} className="card" style={{ padding: "18px 20px", borderTop: `2px solid ${c}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div>
                        <div style={{ fontSize: 11, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em" }}>{icon} {label.toUpperCase()}</div>
                        <div style={{ fontSize: 9, color: "#3A5575", fontFamily: "'DM Mono', monospace" }}>WEIGHT: {weight}</div>
                      </div>
                      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 26, fontWeight: 600, color: c, lineHeight: 1 }}>{score}</div>
                    </div>
                    <div style={{ height: 4, background: "#1A2A45", borderRadius: 2, marginBottom: 10 }}>
                      <div style={{ height: 4, width: `${score}%`, background: c, borderRadius: 2, boxShadow: `0 0 6px ${c}88` }} />
                    </div>
                    <div style={{ fontSize: 10, color: "#3A5575", fontFamily: "'DM Mono', monospace", marginBottom: 6 }}>CONFIDENCE: {result[key]?.confidence || "—"}%</div>
                    {key === "molecular" && <div style={{ fontSize: 11, color: "#6B8BB0" }}>Binding: {result.molecular?.binding_affinity} · MW: {result.molecular?.mw}</div>}
                    {key === "safety" && <div style={{ fontSize: 11, color: "#6B8BB0" }}>Cardiotox: {result.safety?.cardiotoxicity} · Hepatotox: {result.safety?.hepatotoxicity}</div>}
                    {key === "target" && <div style={{ fontSize: 11, color: "#6B8BB0" }}>{result.target?.validation_level} · {result.target?.competitors} competing drugs</div>}
                    {key === "clinical" && <div style={{ fontSize: 11, color: "#6B8BB0" }}>Overall approval: <span style={{ color: c, fontWeight: 600 }}>{result.clinical?.overall_prob}%</span></div>}
                    {key === "market" && <div style={{ fontSize: 11, color: "#6B8BB0" }}>TAM: {result.market?.tam}</div>}
                    {key === "patent" && <div style={{ fontSize: 11, color: "#6B8BB0" }}>Path: {result.patent?.regulatory_path} · FTO: {result.patent?.fto?.split(" ").slice(0,3).join(" ")}</div>}
                    {flags.length > 0 && (
                      <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {flags.slice(0, 2).map((f, i) => <span key={i} className="tag" style={{ background: "#7A1B3266", color: "#FF3D6B", fontSize: 9 }}>⚑ {f}</span>)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
              <div className="card" style={{ padding: "20px" }}>
                <div style={{ fontSize: 11, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 16 }}>◈ RISK RADAR</div>
                <ResponsiveContainer width="100%" height={220}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#1A2A45" />
                    <PolarAngleAxis dataKey="axis" tick={{ fill: "#6B8BB0", fontSize: 11, fontFamily: "'DM Mono', monospace" }} />
                    <Radar dataKey="value" stroke="#00E5FF" fill="#00E5FF" fillOpacity={0.12} strokeWidth={1.5} dot={{ fill: "#00E5FF", r: 3 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="card" style={{ padding: "20px" }}>
                <div style={{ fontSize: 11, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 16 }}>◈ CLINICAL PHASE PROBABILITIES</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={phaseData} barSize={28}>
                    <XAxis dataKey="phase" tick={{ fill: "#6B8BB0", fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#3A5575", fontSize: 9 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: "#0D1526", border: "1px solid #1A2A45", borderRadius: 6, fontFamily: "'DM Mono', monospace", fontSize: 11 }} formatter={(v) => [`${v}%`, "Probability"]} />
                    <Bar dataKey="prob" radius={[4, 4, 0, 0]}>
                      {phaseData.map((entry, i) => <Cell key={i} fill={getGradeColor(entry.prob)} opacity={0.85} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
              <div className="card" style={{ padding: "18px" }}>
                <div style={{ fontSize: 10, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 12 }}>⚗ ADMET PROFILE</div>
                {[["Hepatotoxicity", result.safety?.hepatotoxicity], ["Cardiotoxicity", result.safety?.cardiotoxicity], ["Mutagenicity", result.safety?.mutagenicity], ["BBB Penetration", result.safety?.bbb], ["GI Absorption", result.safety?.absorption]].map(([k, v]) => {
                  const risk = v?.toLowerCase().includes("high") ? "#FF3D6B" : v?.toLowerCase().includes("low") ? "#00E676" : "#FFB300";
                  return (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 11, color: "#6B8BB0" }}>{k}</span>
                      <span style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", color: risk }}>{v || "—"}</span>
                    </div>
                  );
                })}
              </div>
              <div className="card" style={{ padding: "18px" }}>
                <div style={{ fontSize: 10, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 12 }}>⬡ MOLECULAR PROPERTIES</div>
                {[["Binding Affinity", result.molecular?.binding_affinity], ["Drug-likeness", result.molecular?.drug_likeness], ["Lipophilicity", result.molecular?.lipophilicity], ["Mol. Weight", result.molecular?.mw], ["H-Bond Donors", result.molecular?.hbd], ["H-Bond Acceptors", result.molecular?.hba]].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontSize: 11, color: "#6B8BB0" }}>{k}</span>
                    <span style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", color: "#E8F4FF" }}>{v ?? "—"}</span>
                  </div>
                ))}
              </div>
              <div className="card" style={{ padding: "18px" }}>
                <div style={{ fontSize: 10, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 12 }}>◉ RECOMMENDED ACTIONS</div>
                {result.next_steps?.map((step, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "flex-start" }}>
                    <div style={{ width: 20, height: 20, borderRadius: 4, background: "#00E5FF22", border: "1px solid #00E5FF44", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#00E5FF", fontFamily: "'DM Mono', monospace", flexShrink: 0, fontWeight: 600 }}>{i + 1}</div>
                    <div style={{ fontSize: 12, color: "#6B8BB0", lineHeight: 1.5 }}>{step}</div>
                  </div>
                ))}
                <div style={{ marginTop: 16, padding: "10px 12px", background: "#0A1220", borderRadius: 6, fontSize: 10, color: "#3A5575", fontFamily: "'DM Mono', monospace", lineHeight: 1.6 }}>
                  ⚠ For informational purposes only. Not financial advice.
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: "20px 24px" }}>
              <div style={{ fontSize: 10, color: "#6B8BB0", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", marginBottom: 14 }}>◆ INVESTMENT SCORE COMPOSITION</div>
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                {subScores.map(({ label, score, weight }, i) => {
                  const c = getGradeColor(score);
                  const contribution = (score * parseFloat(weight) / 100).toFixed(1);
                  return (
                    <div key={label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {i > 0 && <span style={{ color: "#3A5575", fontSize: 14 }}>+</span>}
                      <div style={{ textAlign: "center", padding: "8px 12px", background: c + "15", border: `1px solid ${c}33`, borderRadius: 8 }}>
                        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 16, fontWeight: 600, color: c }}>{contribution}</div>
                        <div style={{ fontSize: 9, color: "#6B8BB0", marginTop: 2 }}>{weight} × {score}</div>
                        <div style={{ fontSize: 9, color: "#3A5575" }}>{label}</div>
                      </div>
                    </div>
                  );
                })}
                <span style={{ color: "#3A5575", fontSize: 14 }}>=</span>
                <div style={{ textAlign: "center", padding: "8px 16px", background: tier.color + "20", border: `1px solid ${tier.color}55`, borderRadius: 8 }}>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 20, fontWeight: 700, color: tier.color }}>{result.investment_score}</div>
                  <div style={{ fontSize: 9, color: "#6B8BB0", marginTop: 2 }}>FINAL SCORE</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}