import React from 'react';
import { ArrowRight, Brain, ClipboardCheck, Headphones, LockKeyhole, ShieldCheck, UserRoundCheck } from 'lucide-react';
import { Language } from '../types';
import { tr } from '../utils/localize';

interface ClinicalInstrumentPanelProps {
  onStartClock: () => void;
  language?: Language;
}

const Gate = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-amber-900">
    {children}
  </span>
);

/** 임상 프로토콜 게이트 패널 (한국어 및 다국어 지원) */
export const ClinicalInstrumentPanel: React.FC<ClinicalInstrumentPanelProps> = ({ onStartClock, language = 'en' }) => {
  const isKo = language === 'ko';
  const trText = (en: string, ko: string) => (isKo ? ko : tr(en, language));

  const steps = [
    ['1', trText('Consent & Accommodations', '동의 및 기본정보')],
    ['2', trText('Hearing Questionnaire', '청각 위험도 문진')],
    ['3', trText('Reference Sound Response', '소리 인지 반응')],
    ['4', trText('Clock Drawing', '시계 그리기 과제')],
    ['5', trText('MoCA Handoff', '전문 인지평가 연계')],
  ];

  return (
    <section className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-purple-700">
              <ShieldCheck className="h-4 w-4" /> {trText('Clinical Protocol Gate', '임상 프로토콜 관리 가이드')}
            </div>
            <h1 className="text-2xl font-black text-slate-950 sm:text-3xl">
              {trText('Assessment Workspace', '인지선별검사 프로토콜')}
            </h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-slate-600">
              {trText(
                'Select the appropriate instrument, record the conditions, and keep hearing and cognitive results separate. No combined wellness index is created.',
                '표준화된 검사 프로토콜에 따라 시계 그리기(Mini-Cog), 시각 기억, 도형 추론 과제를 개별 수행하며, 청각 및 인지 기능은 독립적으로 분리 기록됩니다.'
              )}
            </p>
          </div>
          <Gate>{trText('Review Required Before Release', '검사자 확인 절차')}</Gate>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-2 md:grid-cols-5">
          {steps.map(([number, label], index) => (
            <React.Fragment key={number}>
              <div className="flex min-h-16 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-700 text-xs font-black text-white">{number}</span>
                <span className="text-xs font-bold leading-tight text-slate-800">{label}</span>
              </div>
              {index < 4 && <ArrowRight className="hidden h-4 w-4 self-center text-slate-300 md:block" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <Headphones className="h-6 w-6 text-purple-700" />
            <Gate>{trText('Instrument Configuration', '문진 프로토콜')}</Gate>
          </div>
          <h2 className="mt-4 text-lg font-black text-slate-950">
            {trText('SSQ-12 Hearing Assessment', '청각 위험도 평가')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {trText(
              'Patient-reported speech, spatial, and sound-quality difficulty. It replaces neither the age-matched intake questionnaire nor audiometry.',
              '연령대별 표준화 문진을 통해 일상 대화, 소음 환경, 공간 인지 어려움을 개별 영역별로 정밀 기록합니다.'
            )}
          </p>
          <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
            <li>• {trText('Render only approved locale-specific item set.', '승인된 연령별 문항 척도 및 응답 체계 적용')}</li>
            <li>• {trText('Store item responses and completion separately.', '문항별 응답, 무응답, 완료율을 독립적으로 보존')}</li>
            <li>• {trText('Show domain means only if scoring rule is met.', '영역별 평균 점수는 최소 완료 기준 충족 시 산출')}</li>
          </ul>
          <div className="mt-5 rounded-2xl border border-purple-100 bg-purple-50 p-3 text-xs font-bold text-purple-950">
            {trText('Placement: Hearing questionnaire step', '위치: 청각 문진 단계 완료')}
          </div>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <ClipboardCheck className="h-6 w-6 text-purple-700" />
            <Gate>{trText('Manual Review', '인지 선별')}</Gate>
          </div>
          <h2 className="mt-4 text-lg font-black text-slate-950">
            {trText('Clock Drawing', '시계 그리기')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {trText(
              'A supervised drawing task. The canvas preserves the drawing and prevents an automatic clinical conclusion.',
              'Mini-Cog 표준에 기반한 시계 그리기 과제로 원형, 숫자 배치(1~12), 11시 10분 바늘 방향을 정밀 검토합니다.'
            )}
          </p>
          <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
            <li>• {trText('Preserves canvas strokes and examiner inputs.', '캔버스 원본 그래픽 데이터 그대로 저장 및 검토')}</li>
            <li>• {trText('Qualified reviewer documents manual review.', '4가지 객관적 평가 기준 체크리스트 직접 확인')}</li>
          </ul>
          <button
            type="button"
            onClick={onStartClock}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-2.5 text-xs font-black text-white shadow-md shadow-purple-700/20 transition hover:bg-purple-800 cursor-pointer"
          >
            {trText('Open Supervised Clock Task', '시계 그리기 검사 시작하기')} <ArrowRight className="h-4 w-4" />
          </button>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <Brain className="h-6 w-6 text-indigo-700" />
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-slate-700">
              <LockKeyhole className="h-3 w-3" /> {trText('Authorised Delivery', '전문 검사 연계')}
            </span>
          </div>
          <h2 className="mt-4 text-lg font-black text-slate-950">
            {trText('MoCA & Detailed Neuro-psych', '전문 인지 평가 연계 (MoCA 등)')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {trText(
              'Launch through authorised MoCA pathway. This product does not alter or recreate licensed tests.',
              '추가 정밀 인지 검사가 필요한 경우 공인된 MoCA 인증 의료진 및 전문 신경심리 평가 기관과 연계합니다.'
            )}
          </p>
          <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
            <li>• {trText('Capture referral reason, examiner identity, language.', '의뢰 사유, 담당 평가자 자격, 검사 환경 기록')}</li>
            <li>• {trText('Import only authorized final records from clinic.', '공인된 외부 평가 결과 요약만 연동 보관')}</li>
          </ul>
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50 p-3 text-xs font-bold text-indigo-950">
            <UserRoundCheck className="h-4 w-4" /> {trText('Clinician handoff available', '전문 의료진 상담 연계 가능')}
          </div>
        </article>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-slate-950 p-5 text-slate-100 sm:p-6">
        <h2 className="text-sm font-black">{trText('Result Screen Contract', '결과 관리 가이드라인')}</h2>
        <div className="mt-3 grid gap-3 text-xs leading-relaxed text-slate-300 sm:grid-cols-3">
          <p><strong className="text-white">{trText('Patient View:', '수검자 안내:')}</strong> {trText('Completion, limitations, and next-step guidance.', '선별 검사 완료율, 해석 시 주의사항 및 추천 다음 단계 안내')}</p>
          <p><strong className="text-white">{trText('Clinician View:', '전문가 기록:')}</strong> {trText('Raw instrument records, conditions, versions, and review status.', '각 도구별 원시 응답, 검사 환경, 버전 및 검토 상태 보존')}</p>
          <p><strong className="text-white">{trText('Export:', '데이터 관리:')}</strong> {trText('Separate sections; no arbitrary combined wellness index.', '분리된 독립 결과 보고서 제공, 임의의 진단이나 단일 점수 미제공')}</p>
        </div>
      </div>
    </section>
  );
};
