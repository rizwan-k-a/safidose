import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { analysePrescriptionApi, getGeminiExplanationApi, getMedicineApi, searchMedicinesApi } from './api/client';
import { readWorkflow, writeWorkflow } from './state/session';
import { findDuplicateIngredients } from './data/duplicateIngredients';
import {
  demonstrationScenarios,
  evaluateDemonstrationScenario,
  getDemonstrationScenario,
  checkDoseWarning,
  type DoseWarningState,
} from './data/demonstrationScenarios';
import { medicines as demoMedicines } from './data/medicines';
import { getNetworkMedicines } from './data/networkGraphData';
import DrugInteractionNetworkGraph from './components/DrugInteractionNetworkGraph';
import type { Interaction, MedicationDirection, Medicine, Patient, Step } from './types';
import BionisDashboardDemo from './components/watermelon/bionis-dashboard/demo';
import CloudShader from './components/CloudShader';
import AgenticBall from './components/AgenticBall';
import AnimatedList from './components/AnimatedList';
import MagneticDock from './components/MagneticDock';
import StrokeText from './components/StrokeText';
import StarBorder from './components/StarBorder';
import AnimatedContent from './components/AnimatedContent';

const steps: { key: Step; label: string }[] = [
  { key: 'patient', label: 'Patient' },
  { key: 'prescription', label: 'Prescription' },
  { key: 'results', label: 'Review' },
];

const wait = (milliseconds: number) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function Loader({ label }: { label: string }) {
  return (
    <div className="loader-wrapper" role="status" aria-live="polite">
      <span className="loader" aria-hidden="true" />
      <span className="letter-wrapper">
        {label.split('').map((letter, index) => <span className={`loader-letter${letter === ' ' ? ' loader-space' : ''}`} style={{ animationDelay: `${index * 0.1}s` }} key={`${letter}-${index}`}>{letter}</span>)}
      </span>
    </div>
  );
}

function Logo() {
  return <Link className="brand" to="/" aria-label="Safidose home"><img src="/logo.svg" alt="Safidose" className="brand-logo" /></Link>;
}

function WorkflowPagination({ activeStep }: { activeStep: Step }) {
  const activeIndex = steps.findIndex((step) => step.key === activeStep);
  const previousPath = activeIndex === 0 ? '/' : `/${steps[activeIndex - 1].key}`;
  const nextPath = activeIndex < steps.length - 1 ? `/${steps[activeIndex + 1].key}` : undefined;
  return (
    <nav className="workflow-pagination" aria-label="Prescription steps">
      <Link className="workflow-pagination-link workflow-pagination-direction" to={previousPath}>
        <span aria-hidden="true">←</span> Back
      </Link>
      {nextPath ? (
        <Link className="workflow-pagination-link workflow-pagination-direction" to={nextPath}>
          Forward <span aria-hidden="true">→</span>
        </Link>
      ) : (
        <span className="workflow-pagination-link workflow-pagination-direction disabled" aria-disabled="true">
          Forward <span aria-hidden="true">→</span>
        </span>
      )}
    </nav>
  );
}

function Layout({ children, activeStep }: { children: React.ReactNode; activeStep?: Step }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dockItems = [
    { id: 'home', label: 'Home', isActive: location.pathname === '/', onSelect: () => navigate('/') },
    {
      id: 'prescription',
      label: 'Prescription',
      isActive: location.pathname === '/prescription' || location.pathname === '/results' || location.pathname === '/patient',
      onSelect: () => navigate('/prescription'),
    },
    { id: 'how-it-works', label: 'How it works', onSelect: () => {
      if (location.pathname === '/') {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        navigate('/#how-it-works');
      }
    } },
  ];
  return (
    <div className="app-shell">
      <CloudShader />
      <header className="topbar">
        <AnimatedContent className="nav-content" trigger="mount" distance={18} direction="vertical" duration={0.65} stagger={0.06}>
          <Logo />
          <MagneticDock items={dockItems} />
        </AnimatedContent>
      </header>
      <main><AnimatedContent className="page-content" distance={32} duration={0.8} stagger={0.08}>{children}</AnimatedContent></main>
      <footer className="footer">
        <Logo />
        <span>Decision support, not medical advice.</span>
        <span>© {new Date().getFullYear()} Safidose</span>
      </footer>
    </div>
  );
}

function Home() {
  const navigate = useNavigate();
  return (
    <Layout>
      <section className="hero page-width">
        <h1 className="hero-title"><StrokeText text="Clarity before" /><br /><StrokeText text="the next dose." className="hero-title-script" /></h1>
        <p className="hero-copy">Review multi-drug prescriptions for interactions, coverage limits, and labeled clinical evidence without noisy dashboards.</p>
        <div className="button-row"><StarBorder className="hero-start-button" onClick={() => navigate('/patient')}>Review a prescription <span>→</span></StarBorder></div>
        <div className="hero-note">For education and decision support. Always confirm with a qualified clinician.</div>
      </section>
      <section id="how-it-works" className="section page-width">
        <div className="section-intro">
          <p className="kicker">A quieter way to check</p>
          <h2>One prescription.<br /><em>Every relationship.</em></h2>
          <p>Move from patient context to a pair-by-pair view of the medicines that matter. No noisy dashboard. No false certainty.</p>
        </div>
        <div className="workflow-grid">
          {[
            ['01', 'Set the context', 'Use a synthetic patient profile or begin with your own notes.'],
            ['02', 'Build the list', 'Search by generic name, brand, or ingredient and review your selection.'],
            ['03', 'Read the evidence', 'See labeled findings, coverage limits, and the provenance behind each result.'],
          ].map(([number, title, copy]) => (
            <article className="feature-card" key={number}><span className="feature-number">{number}</span><h3>{title}</h3><p>{copy}</p></article>
          ))}
        </div>
      </section>
      <section id="data-note" className="data-note page-width">
        <span className="note-symbol">✳</span>
        <div><p className="kicker">An honest starting point</p><p>Local mode uses imported Indian product data and DDInter coverage. An incomplete result means “not covered here,” never “safe.”</p><small className="provenance-line">Sources: RxNorm • DDInter • openFDA / DailyMed</small></div>
        <Link to="/prescription" className="text-link">View the workspace →</Link>
      </section>
    </Layout>
  );
}

function PatientPage() {
  const navigate = useNavigate();
  const saved = readWorkflow();
  const [patient, setPatient] = useState<Patient>(saved.patient ?? { name: 'Asha Mehta', age: '58', sex: 'Female', allergies: 'None known', notes: 'Routine blood pressure and diabetes review.' });
  return (
    <Layout activeStep="patient">
      <section className="form-page page-width narrow">
        <p className="kicker">Step 01 / Patient context</p>
        <h1>Start with<br /><em>the person.</em></h1>
        <p className="lede">A little context helps keep the review grounded. Use synthetic information for this prototype.</p>
        <form className="form-card" onSubmit={(event) => { event.preventDefault(); writeWorkflow({ patient, medicineIds: readWorkflow().medicineIds }); navigate('/prescription'); }}>
          <label>Patient name <span>Optional</span><input value={patient.name} onChange={(event) => setPatient({ ...patient, name: event.target.value })} /></label>
          <label>Age <span>Optional</span><input inputMode="numeric" value={patient.age} onChange={(event) => setPatient({ ...patient, age: event.target.value })} /></label>
          <label>Sex <span>Only where relevant to a supported assessment</span><select value={patient.sex ?? ''} onChange={(event) => setPatient({ ...patient, sex: event.target.value })}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Intersex</option></select></label>
          <label>Known allergies <span>Optional</span><input value={patient.allergies ?? ''} onChange={(event) => setPatient({ ...patient, allergies: event.target.value })} placeholder="None known" /></label>
          <label>Clinical notes <span>Optional</span><textarea rows={4} value={patient.notes} onChange={(event) => setPatient({ ...patient, notes: event.target.value })} /></label>
          <div className="form-actions"><Link className="button button-light" to="/">Back</Link><button className="button button-dark" type="submit">Build prescription <span>→</span></button></div>
        </form>
        <p className="microcopy">No patient information is sent anywhere in demo mode.</p>
      </section>
    </Layout>
  );
}

function medicineFormIcon(medicine: Medicine) {
  const form = `${medicine.dosageForm ?? ''} ${medicine.category}`.toLowerCase();
  return form.includes('capsule') ? '◒' : form.includes('syrup') || form.includes('liquid') ? '◌' : '▭';
}

function TimeSelect({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="time-select">
      <button type="button" className="time-select-trigger" aria-expanded={open} onClick={() => setOpen(!open)}>{value}<span>⌄</span></button>
      {open && <div className="time-select-menu" role="listbox">
        {[1, 2, 3, 4, 5, 6].map((option) => <button type="button" role="option" aria-selected={value === option} key={option} onClick={() => { onChange(option); setOpen(false); }}>{option} time{option === 1 ? '' : 's'} per day</button>)}
      </div>}
    </div>
  );
}

function MedicineRow({ medicine, quantity, direction, onQuantityChange, onDirectionChange, onRemove }: { medicine: Medicine; quantity: number; direction: MedicationDirection; onQuantityChange: (quantity: number) => void; onDirectionChange: (direction: MedicationDirection) => void; onRemove: () => void }) {
  const timing = direction.beforeFood ? 'before' : direction.afterFood ? 'after' : 'anytime';
  return (
    <li className="medicine-entry">
      <div className="medicine-row">
        <span className="medicine-icon medicine-form-icon" aria-hidden="true">{medicineFormIcon(medicine)}</span>
        <div><strong>{medicine.genericName}</strong><span>{medicine.ingredients.join(' + ')} · {medicine.dosageForm ?? medicine.category}</span></div>
        <button type="button" className="remove-button" onClick={onRemove} aria-label={`Remove ${medicine.genericName}`}>×</button>
      </div>
      <div className="direction-controls">
        <div className="direction-control"><span>Units / dose</span><div className="tablet-stepper inline-stepper"><button type="button" onClick={() => onQuantityChange(Math.max(1, quantity - 1))} aria-label={`Decrease ${medicine.genericName} units`} disabled={quantity <= 1}>−</button><b>{quantity}</b><button type="button" onClick={() => onQuantityChange(Math.min(99, quantity + 1))} aria-label={`Increase ${medicine.genericName} units`} disabled={quantity >= 99}>+</button></div></div>
        <div className="direction-control"><span>Times per day</span><TimeSelect value={direction.dosesPerDay} onChange={(dosesPerDay) => onDirectionChange({ ...direction, dosesPerDay })} /></div>
        <div className="direction-control"><span>Meal timing</span><div className="meal-toggle" role="group" aria-label={`${medicine.genericName} meal timing`}><button type="button" className={timing === 'before' ? 'active' : ''} onClick={() => onDirectionChange({ ...direction, beforeFood: true, afterFood: false })}>Before</button><button type="button" className={timing === 'after' ? 'active' : ''} onClick={() => onDirectionChange({ ...direction, beforeFood: false, afterFood: true })}>After</button><button type="button" className={timing === 'anytime' ? 'active' : ''} onClick={() => onDirectionChange({ ...direction, beforeFood: false, afterFood: false })}>Anytime</button></div></div>
      </div>
    </li>
  );
}

function PairwiseScanner({
  pairs,
  onComplete,
}: {
  pairs: Array<[Medicine, Medicine]>;
  onComplete: () => void;
}) {
  const [currentPairIndex, setCurrentPairIndex] = useState(0);
  const [completedPairs, setCompletedPairs] = useState<number[]>([]);
  const total = Math.max(1, pairs.length);

  useEffect(() => {
    let pairIdx = 0;
    const totalDuration = 700;
    const intervalMs = Math.max(25, Math.floor(totalDuration / total));
    const timer = setInterval(() => {
      pairIdx += 1;
      if (pairIdx < total) {
        setCurrentPairIndex(pairIdx);
        setCompletedPairs((prev) => [...prev, pairIdx - 1]);
      } else {
        setCompletedPairs((prev) => [...prev, pairIdx - 1]);
        clearInterval(timer);
        setTimeout(onComplete, 40);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [pairs, total, onComplete]);

  const activePair = pairs[currentPairIndex] || pairs[0];
  const progressPercent = Math.min(100, Math.round(((completedPairs.length + 1) / total) * 100));

  return (
    <div className="scanner-container" role="status" aria-live="polite">
      <div className="scanner-orb-wrap">
        <div className="agentic-ball-frame" style={{ width: '104px', height: '104px', margin: '0 auto 16px' }}>
          <AgenticBall size={92} hue={200} swirl={0.25} complexity={6} />
        </div>
      </div>
      <div className="scanner-badge-row">
        <span className="scanner-live-pill">
          <span className="scanner-live-dot" />
          Active Pairwise Scan
        </span>
      </div>
      <h2 className="scanner-title">Analysing medicine relationships</h2>
      <p className="scanner-subtitle">
        Evaluating {total} unique medicine pair{total > 1 ? 's' : ''} across reference evidence…
      </p>

      <div className="scanner-progress-track">
        <div className="scanner-progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      {activePair && (
        <div className="scanner-active-card">
          <div className="scanner-step-label">
            Checking Pair {currentPairIndex + 1} of {total}
          </div>
          <div className="scanner-pair-display">
            <span>{activePair[0].genericName}</span>
            <div className="scanner-beam" aria-hidden="true" />
            <em>×</em>
            <div className="scanner-beam" aria-hidden="true" />
            <span>{activePair[1].genericName}</span>
          </div>
        </div>
      )}

      <div className="scanner-history-list">
        {pairs.slice(0, 6).map((pair, idx) => {
          const isDone = completedPairs.includes(idx);
          const isCurrent = currentPairIndex === idx;
          return (
            <div key={`${pair[0].id}-${pair[1].id}`} className={`scanner-history-item ${isDone ? 'done' : ''}`}>
              <span>
                {pair[0].genericName} × {pair[1].genericName}
              </span>
              <span>
                {isDone ? (
                  <span className="scanner-check-icon">✓ Evaluated</span>
                ) : isCurrent ? (
                  <span style={{ color: '#0ea5e9' }}>Scanning…</span>
                ) : (
                  <span style={{ color: 'var(--muted)' }}>Queued</span>
                )}
              </span>
            </div>
          );
        })}
        {pairs.length > 6 && (
          <div className="scanner-history-item done">
            <span>+ {pairs.length - 6} additional unique pairs in prescription</span>
            <span className="scanner-check-icon">✓ Evaluated</span>
          </div>
        )}
      </div>
    </div>
  );
}

function PrescriptionPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Medicine[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [matches, setMatches] = useState<Medicine[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [directions, setDirections] = useState<Record<string, MedicationDirection>>({});
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(readWorkflow().demoScenarioId ?? null);
  const [recentlyAddedId, setRecentlyAddedId] = useState('');

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.getElementById('medicine-search')?.focus();
      }
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  useEffect(() => {
    const saved = readWorkflow();
    setQuantities(saved.quantities ?? {});
    setDirections(saved.directions ?? {});
    setActiveScenarioId(saved.demoScenarioId ?? null);
    Promise.all(saved.medicineIds.map((id) => getMedicineApi(id).then(({ data }) => data).catch(() => null)))
      .then((items) => setSelected(items.filter((item): item is Medicine => item !== null)));
  }, []);

  useEffect(() => {
    if (!showResults) return;
    setIsSearching(true);
    setSearchError('');
    searchMedicinesApi(query)
      .then(({ data }) => setMatches(data))
      .catch((error: Error) => setSearchError(error.message))
      .finally(() => setIsSearching(false));
  }, [query, showResults]);

  useEffect(() => {
    writeWorkflow({
      patient: readWorkflow().patient,
      medicineIds: selected.map((item) => item.id),
      quantities: Object.fromEntries(selected.map((item) => [item.id, quantities[item.id] ?? 1])),
      directions: Object.fromEntries(
        selected.map((item) => [
          item.id,
          directions[item.id] ?? { tabletsPerDose: quantities[item.id] ?? 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
        ]),
      ),
      demoScenarioId: activeScenarioId,
    });
  }, [directions, quantities, selected, activeScenarioId]);

  function selectScenario(scenarioId: string) {
    const scenario = getDemonstrationScenario(scenarioId);
    if (!scenario) return;
    setActiveScenarioId(scenarioId);
    const meds = scenario.medicineIds.map((id) => demoMedicines.find((m) => m.id === id)!).filter(Boolean);
    setSelected(meds);
    setQuantities(
      Object.fromEntries(scenario.medicineIds.map((id) => [id, scenario.initialDirections[id]?.tabletsPerDose ?? 1])),
    );
    setDirections(scenario.initialDirections);
  }

  function loadNetworkShowcase() {
    setActiveScenarioId('network-showcase-7');
    const meds = getNetworkMedicines();
    setSelected(meds);
    setQuantities(Object.fromEntries(meds.map((m) => [m.id, 1])));
    setDirections(
      Object.fromEntries(
        meds.map((m) => [m.id, { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false }]),
      ),
    );
  }

  function clearToStandardMode() {
    setActiveScenarioId(null);
    setSelected([]);
    setQuantities({});
    setDirections({});
  }

  function addMedicine(medicine: Medicine) {
    if (!selected.some((item) => item.id === medicine.id)) {
      setRecentlyAddedId(medicine.id);
      setSelected((current) => (current.some((item) => item.id === medicine.id) ? current : [...current, medicine]));
      setQuantities((current) => ({ ...current, [medicine.id]: current[medicine.id] ?? 1 }));
      setDirections((current) => ({
        ...current,
        [medicine.id]: current[medicine.id] ?? { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
      }));
      setTimeout(() => setRecentlyAddedId(''), 350);
    }
    setQuery('');
    setShowResults(false);
  }

  return (
    <Layout activeStep="prescription">
      <section className="workspace page-width">
        <div className="workspace-head">
          <div>
            <p className="kicker">Step 02 / Prescription builder</p>
            <h1>Make the list<br /><em>make sense.</em></h1>
            <p className="lede">Search reference records or load controlled demonstration scenarios for your review.</p>
          </div>
          <div className="workspace-meta">
            <div className="step-tracker" aria-label="Prescription workflow"><span>01 Context</span><i>→</i><strong>02 Build list</strong><i>→</i><span>03 Evidence</span></div>
            <span className="coverage-chip">253,973 imported products</span>
          </div>
        </div>

        {/* Controlled Demonstration Scenarios Selector */}
        <div className="demo-scenarios-bar" aria-label="MCA Demonstration Scenarios">
          <div className="demo-scenarios-head">
            <div className="demo-scenarios-title">
              <span className="demo-pill-badge">Demonstration Scenarios</span>
              <span>Controlled Presentation Modes (7 Scenarios + Dose Rule)</span>
            </div>
            {activeScenarioId && (
              <button
                type="button"
                className="demo-reset-button"
                onClick={clearToStandardMode}
              >
                Clear / Standard Search
              </button>
            )}
          </div>

          <div className="demo-scenarios-groups">
            {/* Lower-concern */}
            <div className="demo-scenarios-row">
              <span className="demo-row-label">🟢 Lower-concern:</span>
              <div className="demo-pill-list">
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-green-1' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-green-1')}
                >
                  <span className="demo-dot demo-dot-green" />
                  01. Paracetamol & Cetirizine
                </button>
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-green-2' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-green-2')}
                >
                  <span className="demo-dot demo-dot-green" />
                  02. Amoxicillin & Cetirizine
                </button>
              </div>
            </div>

            {/* Caution */}
            <div className="demo-scenarios-row">
              <span className="demo-row-label">🟠 Caution:</span>
              <div className="demo-pill-list">
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-orange-1' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-orange-1')}
                >
                  <span className="demo-dot demo-dot-orange" />
                  03. Lisinopril & Ibuprofen
                </button>
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-orange-2' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-orange-2')}
                >
                  <span className="demo-dot demo-dot-orange" />
                  04. Amlodipine & Simvastatin
                </button>
              </div>
            </div>

            {/* High-risk */}
            <div className="demo-scenarios-row">
              <span className="demo-row-label">🔴 High-risk:</span>
              <div className="demo-pill-list">
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-red-1' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-red-1')}
                >
                  <span className="demo-dot demo-dot-red" />
                  05. Warfarin & Aspirin
                </button>
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-red-2' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-red-2')}
                >
                  <span className="demo-dot demo-dot-red" />
                  06. Warfarin & Ibuprofen
                </button>
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-red-3' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-red-3')}
                >
                  <span className="demo-dot demo-dot-red" />
                  07. Tramadol & Sertraline
                </button>
              </div>
            </div>

            {/* Interactive Demos */}
            <div className="demo-scenarios-row">
              <span className="demo-row-label">⚡ Interactive Demos:</span>
              <div className="demo-pill-list">
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'demo-dose-increase' ? 'active' : ''}`}
                  onClick={() => selectScenario('demo-dose-increase')}
                >
                  <span className="demo-dot demo-dot-dose" />
                  08. Paracetamol Dose Escalation
                </button>
                <button
                  type="button"
                  className={`demo-scenario-btn ${activeScenarioId === 'network-showcase-7' ? 'active' : ''}`}
                  onClick={loadNetworkShowcase}
                  style={{ fontWeight: 600, borderColor: '#0ea5e9' }}
                >
                  <span className="demo-dot" style={{ background: '#0ea5e9' }} />
                  🕸️ 7-Drug Network Showcase (21 Pairs)
                </button>
              </div>
            </div>
          </div>

          {activeScenarioId === 'demo-dose-increase' && (
            <div className="dose-rule-banner">
              <span className="demo-dot demo-dot-dose" style={{ marginTop: '5px' }} />
              <div>
                <strong>Dose Increase Demonstration Rule Active</strong>
                <span>
                  Paracetamol initial dosage is 1 unit/dose (baseline: no interaction). Use the <strong>+</strong> button below to increase Paracetamol to 2+ units/dose to trigger the illustrative dose warning!
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="builder-grid">
          <div className="search-panel">
            <label className="search-label" htmlFor="medicine-search">Find a medicine</label>
            <div className="search-box">
              <span>⌕</span>
              <input
                id="medicine-search"
                value={query}
                onFocus={() => setShowResults(true)}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setShowResults(true);
                }}
                placeholder="Generic, brand, or ingredient"
              />
              <kbd>Ctrl K</kbd>
            </div>

            {showResults && (
              <div className="search-results">
                {isSearching ? (
                  <div className="empty-state">Searching the Safidose reference service…</div>
                ) : searchError ? (
                  <div className="empty-state error-state">{searchError}</div>
                ) : matches.length ? (
                  matches.map((medicine) => {
                    const isSelected = selected.some((item) => item.id === medicine.id);
                    const isJustAdded = recentlyAddedId === medicine.id;
                    return (
                      <button
                        className="search-result"
                        key={medicine.id}
                        onClick={() => addMedicine(medicine)}
                        disabled={isSelected}
                      >
                        <span className="medicine-icon medicine-form-icon" aria-hidden="true">
                          {medicineFormIcon(medicine)}
                        </span>
                        <span>
                          <strong>{medicine.genericName}</strong>
                          <small>
                            {medicine.ingredients.join(' + ')} · {medicine.dosageForm ?? medicine.category}
                          </small>
                        </span>
                        <span className={`result-action ${isSelected ? 'added' : ''} ${isJustAdded ? 'just-added' : ''}`}>
                          {isSelected ? '✓ Added' : '+ Add'}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="empty-state">No reference medicine matches “{query}”.</div>
                )}
              </div>
            )}
            <div className="search-hint">
              <span className="status-dot" /> Search uses imported source records. Fuzzy matches still require identity review.
            </div>
          </div>

          <div className="selection-panel">
            <div className="panel-heading">
              <span>Your prescription</span>
              <strong>{selected.length} {selected.length === 1 ? 'medicine' : 'medicines'}</strong>
            </div>

            {selected.length ? (
              <AnimatedList
                className="medicine-list"
                items={selected}
                onItemSelect={() => undefined}
                animation="pop"
                theme="dark"
                width={420}
                maxHeight={440}
                radius={14}
                gap={8}
                stagger={0.05}
                fadeSize={56}
                frame
                showGradients
                displayScrollbar
                selectOnHover
                enableArrowNavigation
                loop={false}
                animateOnce={false}
                initialSelectedIndex={-1}
                renderItem={(medicine) => (
                  <MedicineRow
                    medicine={medicine}
                    quantity={quantities[medicine.id] ?? 1}
                    direction={
                      directions[medicine.id] ?? {
                        tabletsPerDose: quantities[medicine.id] ?? 1,
                        dosesPerDay: 1,
                        beforeFood: false,
                        afterFood: false,
                      }
                    }
                    onQuantityChange={(quantity) => setQuantities((current) => ({ ...current, [medicine.id]: quantity }))}
                    onDirectionChange={(direction) => setDirections((current) => ({ ...current, [medicine.id]: direction }))}
                    onRemove={() => {
                      setSelected(selected.filter((item) => item.id !== medicine.id));
                      setQuantities((current) => {
                        const next = { ...current };
                        delete next[medicine.id];
                        return next;
                      });
                      setDirections((current) => {
                        const next = { ...current };
                        delete next[medicine.id];
                        return next;
                      });
                    }}
                  />
                )}
              />
            ) : (
              <div className="empty-selection">
                <span className="empty-icon">＋</span>
                <p>Your list is empty</p>
                <small>Select a demonstration scenario above or add at least two medicines to begin.</small>
              </div>
            )}

            <p className="safety-note">
              Enter only directions provided by your clinician or pharmacist. Safidose does not calculate a safe dose.
            </p>

            <button
              className="button button-dark full-button"
              disabled={selected.length < 2}
              onClick={() => navigate('/results')}
            >
              Analyse interactions <span>→</span>
            </button>
            {selected.length === 1 && (
              <p className="validation-message">Add at least one more medicine to analyse pairs.</p>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}

function StatusSummary({ findings }: { findings: Interaction[] }) {
  const evidenceBacked = findings.filter((finding) => finding.status === 'evidence-backed' || finding.status === 'demonstration');
  const incomplete = findings.filter((finding) => finding.status === 'incomplete' || finding.status === 'no-match');
  return <div className="summary-card"><span className={`summary-mark ${evidenceBacked.length ? 'warning' : 'clear'}`}>{evidenceBacked.length ? '!' : '✓'}</span><div><p className="kicker">Overall assessment</p><h2>{evidenceBacked.length ? `${evidenceBacked.length} source finding${evidenceBacked.length > 1 ? 's' : ''}` : 'No matching DDInter findings'}</h2><p>{evidenceBacked.length ? 'These findings come from the imported DDInter reference and require professional review.' : 'No matching interaction record was found in the available DDInter data.'} {incomplete.length ? `${incomplete.length} pair${incomplete.length > 1 ? 's' : ''} remain incomplete.` : ''}</p></div></div>;
}

function DuplicateIngredients({ medicines }: { medicines: Medicine[] }) {
  const duplicates = findDuplicateIngredients(medicines);
  if (!duplicates.length) return null;
  return (
    <section className="duplicate-warning" aria-labelledby="duplicate-title">
      <p className="kicker">Ingredient review</p>
      <h2 id="duplicate-title">Potential duplicate ingredients</h2>
      {duplicates.map((duplicate) => <p key={duplicate.ingredient}><strong>{duplicate.ingredient}</strong> appears in {duplicate.medicines.map((item) => item.genericName).join(' and ')}. Confirm the intended products with a pharmacist.</p>)}
    </section>
  );
}

function getReviewProfile(findings: Interaction[]) {
  const evidenceCount = findings.filter((finding) => finding.status === 'evidence-backed' || finding.status === 'demonstration').length;
  const incompleteCount = findings.filter((finding) => finding.status === 'incomplete').length;
  const riskScore = Math.min(99, evidenceCount * 22 + incompleteCount * 8);
  if (riskScore >= 70) return { riskScore, label: 'Immediate check', tone: 'urgent', hue: 16, swirl: .28, complexity: 7 };
  if (riskScore >= 35) return { riskScore, label: 'Moderate review', tone: 'moderate', hue: 174, swirl: .42, complexity: 5 };
  return { riskScore, label: 'Lower source signal', tone: 'minor', hue: 200, swirl: .58, complexity: 3 };
}

function ConclusionCard({ findings }: { findings: Interaction[] }) {
  const profile = getReviewProfile(findings);
  return (
    <section className="conclusion-card" aria-labelledby="conclusion-title">
      <div className="conclusion-grid">
        <div className="conclusion-story">
          <div className="agentic-ball-frame" style={{ width: '124px', height: '124px' }}>
            <AgenticBall size={110} hue={profile.hue} swirl={profile.swirl} complexity={profile.complexity} />
          </div>
          <div className="risk-score" aria-label={`Review priority score ${profile.riskScore} out of 99`}>
            <h2 id="conclusion-title" className="conclusion-title">Review complete</h2>
            <span className="risk-score-label">Review priority score</span>
            <strong>{profile.riskScore}<small>/99</small></strong>
            <span className={`review-status ${profile.tone}`}>{profile.label}</span>
            <em>Source-review signal, not clinical risk.</em>
          </div>
        </div>
        <div className="conclusion-copy">
          <strong>Important limitation</strong>
          <p>A finding is not a diagnosis, and an absent finding is not a safety guarantee. DDInter coverage is incomplete and may contain errors. Confirm medication history, dosage, timing, allergies, and clinical context with a qualified professional.</p>
        </div>
      </div>
    </section>
  );
}

function ResultsPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Medicine[]>([]);
  const [findings, setFindings] = useState<Interaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(true);
  const [error, setError] = useState('');
  const [gemini, setGemini] = useState<{ summary: string; explanations: Record<string, string> } | null>(null);
  const [viewMode, setViewMode] = useState<'findings' | 'network'>('findings');
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [doseWarning, setDoseWarning] = useState<DoseWarningState | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    const saved = readWorkflow();
    setActiveScenarioId(saved.demoScenarioId ?? null);
    setQuantities(saved.quantities ?? {});
    if (saved.demoScenarioId === 'network-showcase-7') {
      setViewMode('network');
    }

    Promise.all(saved.medicineIds.map((id) => getMedicineApi(id).then(({ data }) => data).catch(() => null)))
      .then((items) => {
        const valid = items.filter((item): item is Medicine => item !== null);
        setSelected(valid);

        if (valid.length >= 2) {
          // If in demonstration scenario mode
          if (saved.demoScenarioId && saved.demoScenarioId !== 'network-showcase-7') {
            const result = evaluateDemonstrationScenario(
              saved.demoScenarioId,
              valid,
              saved.quantities ?? {},
              saved.directions ?? {},
            );
            setFindings(result.findings);
            setDoseWarning(result.doseWarning);
            setIsLoading(false);
            return undefined;
          }

          // Otherwise, real source-backed DDInter analysis
          return analysePrescriptionApi(valid.map((item) => item.id))
            .then(({ data }) => {
              setFindings(data);
              setIsLoading(false);
              void getGeminiExplanationApi(data)
                .then((explanation) => {
                  setGemini({
                    summary: explanation.data.summary,
                    explanations: Object.fromEntries(explanation.data.explanations.map((item) => [item.findingId, item.text])),
                  });
                })
                .catch(() => setGemini(null));
            });
        }
        setIsLoading(false);
        setIsScanning(false);
        return undefined;
      })
      .catch((requestError: Error) => {
        setError(requestError.message);
        setIsLoading(false);
        setIsScanning(false);
      });
  }, []);

  // Compute unique pairs for scanner
  const pairs = useMemo<Array<[Medicine, Medicine]>>(() => {
    const list: Array<[Medicine, Medicine]> = [];
    for (let i = 0; i < selected.length; i += 1) {
      for (let j = i + 1; j < selected.length; j += 1) {
        list.push([selected[i], selected[j]]);
      }
    }
    return list;
  }, [selected]);

  const profile = getReviewProfile(findings);
  const demoScenario = activeScenarioId ? getDemonstrationScenario(activeScenarioId) : undefined;

  return (
    <Layout activeStep="results">
      <section className="results-page page-width">
        <div className="results-head">
          <div>
            <div className="step-header-with-stepper">
              <p className="kicker">Step 03 / Interaction review</p>
              <nav className="inline-workflow-stepper" aria-label="Prescription analysis progress">
                <button
                  type="button"
                  className="stepper-step"
                  onClick={() => navigate('/patient')}
                  title="Return to Step 01: Patient Context"
                >
                  <span className="stepper-step-num">01</span>
                  <span className="stepper-step-name">Context</span>
                </button>
                <span className="stepper-step-arrow">→</span>
                <button
                  type="button"
                  className="stepper-step"
                  onClick={() => navigate('/prescription')}
                  title="Return to Step 02: Prescription Builder"
                >
                  <span className="stepper-step-num">02</span>
                  <span className="stepper-step-name">Build list</span>
                </button>
                <span className="stepper-step-arrow">→</span>
                <span className="stepper-step active" aria-current="step">
                  <span className="stepper-step-num">03</span>
                  <span className="stepper-step-name">Evidence</span>
                </span>
              </nav>
            </div>
            <h1>Read the space<br /><em>between medicines.</em></h1>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="view-mode-tabs" role="tablist" aria-label="Review view modes">
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'findings'}
                className={`view-mode-tab ${viewMode === 'findings' ? 'active' : ''}`}
                onClick={() => setViewMode('findings')}
              >
                <span>📋</span> Findings View
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'network'}
                className={`view-mode-tab ${viewMode === 'network' ? 'active' : ''}`}
                onClick={() => setViewMode('network')}
              >
                <span>🕸️</span> Network View
              </button>
            </div>
            <button className="button button-light" onClick={() => navigate('/prescription')}>
              Edit prescription
            </button>
          </div>
        </div>

        {viewMode === 'network' ? (
          <DrugInteractionNetworkGraph
            initialDose={quantities['paracetamol'] ?? 1}
            onDoseChange={(newDose) => setQuantities((q) => ({ ...q, paracetamol: newDose }))}
          />
        ) : isLoading || isScanning ? (
          <PairwiseScanner pairs={pairs} onComplete={() => setIsScanning(false)} />
        ) : error ? (
          <div className="empty-results">
            <h2>Review unavailable.</h2>
            <p className="error-state">{error}</p>
            <button className="button button-dark" onClick={() => navigate('/prescription')}>
              Back to builder →
            </button>
          </div>
        ) : selected.length < 2 ? (
          <div className="empty-results">
            <h2>Nothing to analyse yet.</h2>
            <p>Return to the prescription builder and add at least two medicines.</p>
            <button className="button button-dark" onClick={() => navigate('/prescription')}>
              Back to builder →
            </button>
          </div>
        ) : (
          <>
            {/* Illustrative Demonstration Scenario Banner */}
            {demoScenario && (
              <div className="demo-provenance-banner">
                <div>
                  <strong>Demonstration Mode: {demoScenario.title}</strong> ({demoScenario.category})
                  <div>
                    Visual outcome:{' '}
                    <strong style={{ color: demoScenario.outcome === 'green' ? '#16a34a' : demoScenario.outcome === 'orange' ? '#ea580c' : '#dc2626' }}>
                      {demoScenario.outcome.toUpperCase()}
                    </strong>{' '}
                    · Synthetic decision support scenario for academic presentation. Not a clinically validated finding.
                  </div>
                </div>
                <button
                  type="button"
                  className="button button-light"
                  onClick={() => navigate('/prescription')}
                  style={{ fontSize: '11px', padding: '6px 12px' }}
                >
                  Change Scenario
                </button>
              </div>
            )}

            {/* Controlled Dose Increase Warning State */}
            {doseWarning?.isTriggered && (
              <section className="dose-warning-card" aria-label="Illustrative dose warning">
                <div className="dose-warning-header">
                  <span className="dose-warning-badge">⚠️ Demonstration Rule</span>
                  <h3 className="dose-warning-title">{doseWarning.warningLabel}</h3>
                </div>
                <p className="dose-warning-body">{doseWarning.explanation}</p>
                <div className="dose-warning-meta">
                  <span><strong>Target medicine:</strong> {doseWarning.medicineName}</span>
                  <span><strong>Baseline parameter:</strong> {doseWarning.initialDoseText}</span>
                  <span><strong>Current prescription dose:</strong> {doseWarning.currentDoseText}</span>
                </div>
              </section>
            )}

            <ConclusionCard findings={findings} />
            <StatusSummary findings={findings} />

            <div className="results-meta">
              <span>{selected.length} {selected.length === 1 ? 'medicine' : 'medicines'}</span>
              <span>
                {findings.length} {findings.length === 1 ? 'unique pair reviewed' : 'unique pairs reviewed'} (calculated N × (N - 1) / 2)
              </span>
              <span>{demoScenario ? 'Demonstration Dataset' : 'DDInter 2.0 coverage'}</span>
            </div>

            <DuplicateIngredients medicines={selected} />

            {gemini && (
              <section className="ai-summary" aria-labelledby="ai-summary-title">
                <div>
                  <p className="kicker">Gemini explanation</p>
                  <h2 id="ai-summary-title">A plain-language reading of the evidence</h2>
                  <p>{gemini.summary}</p>
                </div>
                <small>AI-generated explanation only. Deterministic findings and source status remain authoritative.</small>
              </section>
            )}

            <div className="findings-list">
              {findings.map((finding) => {
                const outcomeClass = demoScenario
                  ? `demo-${demoScenario.outcome}`
                  : finding.status === 'evidence-backed'
                  ? profile.tone
                  : finding.status;

                const badgeText = demoScenario
                  ? demoScenario.badgeLabel
                  : finding.status === 'evidence-backed'
                  ? `${finding.severity ?? 'listed'} DDInter finding`
                  : finding.status === 'no-match'
                  ? 'No matching record'
                  : 'Coverage incomplete';

                return (
                  <article className={`finding-card ${demoScenario ? `demo-${demoScenario.outcome}` : ''}`} key={finding.id}>
                    <div className="finding-top">
                      <div className="pair">
                        <span>{finding.left.genericName}</span>
                        <i>×</i>
                        <span>{finding.right.genericName}</span>
                      </div>
                      <span className={`severity ${outcomeClass}`}>
                        {badgeText}
                      </span>
                    </div>
                    <div className="finding-body">
                      <div>
                        <p className="kicker">What we found</p>
                        <p>{finding.evidence}</p>
                      </div>
                      <div>
                        <p className="kicker">Interpretation</p>
                        <p>{gemini?.explanations[finding.id] ?? finding.explanation}</p>
                      </div>
                    </div>
                    <div className="source-line">
                      <span>Provenance</span>
                      {finding.provenance.sourceName} · {finding.provenance.notes}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </Layout>
  );
}

function InformationPage({ kind }: { kind: 'how-it-works' | 'data-note' }) {
  const isHowItWorks = kind === 'how-it-works';
  return (
    <Layout>
      <section className="info-page page-width">
        <p className="kicker">{isHowItWorks ? 'How Safidose works' : 'Data note'}</p>
        <h1>{isHowItWorks ? <>A clearer path<br /><em>through a prescription.</em></> : <>Honest about<br /><em>what we know.</em></>}</h1>
        {isHowItWorks ? (
          <div className="info-content">
            <p className="lede">Safidose guides you through three focused steps so medicine identity, context, and pairwise evidence stay in view together.</p>
            <div className="info-steps">
              {['Search a medicine by generic, brand, or ingredient.', 'Resolve the generic identity and active ingredient.', 'Add patient context without collecting unnecessary data.', 'Enter only prescription directions you already have.', 'Review every unique medicine pair exactly once.', 'Read source status, evidence, and coverage limits.', 'Treat unresolved records as incomplete, never safe.', 'Use AI explanations only as a plain-language aid.'].map((copy, index) => <article key={copy}><span>{String(index + 1).padStart(2, '0')}</span><h2>{['Search', 'Identify', 'Context', 'Directions', 'Pairwise review', 'Evidence', 'Incomplete states', 'Explanation'][index]}</h2><p>{copy}</p></article>)}
            </div>
            <Link className="button button-dark" to="/patient">Start a prescription <span>→</span></Link>
          </div>
        ) : (
          <div className="info-content">
            <p className="lede">Safidose imports identifiable medicine and interaction sources locally, while keeping source coverage and identity uncertainty visible.</p>
            <div className="data-note-full">
              <h2>What is included</h2>
              <p>The local catalogue is generated from the Indian Medicine Dataset and contains 253,973 source-imported product rows. Records are not independently clinically verified.</p>
              <h2>What is not included</h2>
              <p>RxNorm, UMLS, Meilisearch, Gemini, and DDInter are not connected in this local demo. An absent record is not a safety guarantee. These sources require configured credentials, licensing review, and verified ingestion before they can be described as live.</p>
              <h2>Use responsibly</h2>
              <p>Confirm medication history, dosage, timing, allergies, and clinical context with a qualified clinician or pharmacist.</p>
            </div>
            <Link className="button button-dark" to="/prescription">Open the workspace <span>→</span></Link>
          </div>
        )}
      </section>
    </Layout>
  );
}

export default function App() {
  const location = useLocation();
  if (location.pathname === '/how-it-works') return <InformationPage kind="how-it-works" />;
  if (location.pathname === '/data-note') return <InformationPage kind="data-note" />;
  if (location.pathname === '/patient') return <PatientPage />;
  if (location.pathname === '/prescription') return <PrescriptionPage />;
  if (location.pathname === '/medicines') return <PrescriptionPage />;
  if (location.pathname === '/results') return <ResultsPage />;
  if (location.pathname === '/dashboard') return <BionisDashboardDemo />;
  return <Home />;
}
