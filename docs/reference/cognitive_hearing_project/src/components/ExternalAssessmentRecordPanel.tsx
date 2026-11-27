import React, { useState } from 'react';
import { CheckCircle2, ClipboardPenLine, Loader2, LockKeyhole, Send } from 'lucide-react';
import { createParticipantReferral, saveExternalAssessmentRecord } from '../lib/supabase';
import { Language } from '../types';

interface ExternalAssessmentRecordPanelProps {
  participantId?: string;
  language?: Language;
}

interface CurrentEncounterRecord {
  instrument: string;
  version: string;
  status: string;
  referral: string;
}

/**
 * Stores only an authorised assessment's metadata and clinician-entered final
 * summary. It deliberately has no test questions, scoring logic, or cut-offs.
 */
export const ExternalAssessmentRecordPanel: React.FC<ExternalAssessmentRecordPanelProps> = ({ participantId }) => {
  const [instrumentCode, setInstrumentCode] = useState<'moca' | 'ssq12' | 'other'>('moca');
  const [instrumentVersion, setInstrumentVersion] = useState('');
  const [assessmentLanguage, setAssessmentLanguage] = useState('');
  const [examinerName, setExaminerName] = useState('');
  const [examinerCredential, setExaminerCredential] = useState('');
  const [resultStatus, setResultStatus] = useState<'completed' | 'not_completed' | 'not_available'>('completed');
  const [summary, setSummary] = useState('');
  const [referralDecision, setReferralDecision] = useState<'none' | 'consider' | 'recommended'>('none');
  const [attested, setAttested] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [currentEncounterRecords, setCurrentEncounterRecords] = useState<CurrentEncounterRecord[]>([]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!participantId || !instrumentVersion.trim() || !examinerName.trim() || !attested) {
      setMessage('Add the instrument version, examiner identity, and attestation before saving.');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await saveExternalAssessmentRecord({
        participantId,
        instrumentCode,
        instrumentVersion,
        assessmentLanguage,
        administeredAt: new Date().toISOString(),
        examinerName,
        examinerCredential,
        resultStatus,
        permittedResultSummary: summary,
        referralDecision,
        recordAttested: attested,
      });
      setCurrentEncounterRecords((records) => [...records, {
        instrument: instrumentCode === 'other' ? 'Other authorised assessment' : `${instrumentCode.toUpperCase()} (external)`,
        version: instrumentVersion.trim(),
        status: resultStatus.replace('_', ' '),
        referral: referralDecision,
      }]);
      if (referralDecision === 'recommended') {
        try {
          await createParticipantReferral({ participantId, reason: `External ${instrumentCode.toUpperCase()} assessment: clinician referral recommended.` });
        } catch (referralError) {
          console.error('External assessment referral save failed:', referralError);
          setMessage('External assessment record saved, but its referral request could not be saved. Please create the referral from the care options screen.');
          return;
        }
      }
      setMessage('External assessment record saved. No instrument score was calculated by OBLIGE AI.');
    } catch (error) {
      console.error('External assessment record save failed:', error);
      setMessage('The record could not be saved. Check the database migration and connection, then try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div><div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-purple-700"><ClipboardPenLine className="h-4 w-4" /> Staff documentation</div><h2 className="mt-1 text-lg font-black text-slate-950">External assessment record</h2></div>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-slate-700"><LockKeyhole className="h-3 w-3" /> No test content</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-600">For a clinician to document an externally authorised MoCA or SSQ-12 assessment. Enter only information you are permitted to store. OBLIGE AI does not calculate, validate, or interpret this instrument.</p>

      {!participantId ? <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-950">A participant record is required before external documentation can be saved.</p> : (
        <form className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={save}>
          <label className="text-xs font-bold text-slate-700">Instrument<select value={instrumentCode} onChange={(event) => setInstrumentCode(event.target.value as typeof instrumentCode)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium"><option value="moca">MoCA (external)</option><option value="ssq12">SSQ-12 (external)</option><option value="other">Other authorised assessment</option></select></label>
          <label className="text-xs font-bold text-slate-700">Instrument version<input value={instrumentVersion} onChange={(event) => setInstrumentVersion(event.target.value)} placeholder="e.g. authorised version / form" className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium" /></label>
          <label className="text-xs font-bold text-slate-700">Assessment language<input value={assessmentLanguage} onChange={(event) => setAssessmentLanguage(event.target.value)} placeholder="e.g. English" className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium" /></label>
          <label className="text-xs font-bold text-slate-700">Completion<select value={resultStatus} onChange={(event) => setResultStatus(event.target.value as typeof resultStatus)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium"><option value="completed">Completed externally</option><option value="not_completed">Not completed</option><option value="not_available">Result not available</option></select></label>
          <label className="text-xs font-bold text-slate-700">Examiner name<input value={examinerName} onChange={(event) => setExaminerName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium" /></label>
          <label className="text-xs font-bold text-slate-700">Credential / organisation<input value={examinerCredential} onChange={(event) => setExaminerCredential(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium" /></label>
          <label className="text-xs font-bold text-slate-700 sm:col-span-2">Permitted final summary <span className="font-medium text-slate-400">(optional; do not enter test items)</span><textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={3} placeholder="Clinician-approved outcome or follow-up note" className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 p-2.5 text-sm font-medium" /></label>
          <label className="text-xs font-bold text-slate-700 sm:col-span-2">Follow-up decision<select value={referralDecision} onChange={(event) => setReferralDecision(event.target.value as typeof referralDecision)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium"><option value="none">No referral recorded</option><option value="consider">Consider referral</option><option value="recommended">Referral recommended — create request</option></select></label>
          <label className="sm:col-span-2 flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700"><input type="checkbox" checked={attested} onChange={(event) => setAttested(event.target.checked)} className="mt-0.5 h-4 w-4" /><span>I attest that this assessment was administered externally through its authorised procedure and that this is the only information permitted for storage here.</span></label>
          <div className="sm:col-span-2 flex items-center justify-between gap-3"><span aria-live="polite" className={`text-xs font-bold ${message?.startsWith('External') ? 'text-emerald-700' : 'text-rose-700'}`}>{message}</span><button disabled={saving} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-purple-700 px-4 py-2.5 text-xs font-black text-white transition hover:bg-purple-800 disabled:opacity-60">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{saving ? 'Saving' : 'Save record'}</button></div>
        </form>
      )}
      {currentEncounterRecords.length > 0 && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-600">Current encounter records</h3>
          <ul className="mt-2 space-y-2">
            {currentEncounterRecords.map((record, index) => (
              <li key={`${record.instrument}-${record.version}-${index}`} className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                <span className="font-black text-slate-950">{record.instrument}</span> · {record.version} · {record.status} · follow-up: {record.referral}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 flex items-center gap-2 text-[11px] font-medium leading-relaxed text-slate-500"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />For production, connect this screen to authenticated staff roles and a server-side audit log; the current MVP accepts write-only, attested documentation.</p>
    </section>
  );
};
