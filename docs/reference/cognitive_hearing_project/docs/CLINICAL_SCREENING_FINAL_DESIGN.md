# OBLIGE AI Clinical Screening — Final Design

## Decision

The product is a screening-record and workflow system, not a diagnostic engine. Hearing questionnaires, browser sound-response trials, clock drawing, SSQ-12, and MoCA must remain separate in storage, display, export, and any review workflow. There is no combined “hearing/cognitive health” score.

The supplied grading standards are treated as product requirements, not as instructions to fabricate test content or clinical thresholds.

## Scoring policy

| Instrument / task | What the application records | What may be calculated | What is prohibited |
| --- | --- | --- | --- |
| Existing age-matched hearing questionnaire | Item response, skip logic, source/version, completion | Only a documented, approved item-level rule for that specific questionnaire | A generic point rule, unanswered = zero, diagnosis, hearing-loss severity |
| SSQ-12 | Approved translation, 0–10 response/anchor as supplied by the approved instrument, N/A, item/domain completion, version | Domain and overall values only from the approved SSQ-12 configuration and its minimum-completion rule | Mixing it with purchase intent, tone responses, or another questionnaire; unofficial threshold labels |
| Browser sound response | Frequency, ear, volume step, heard/not heard, device, environment, timestamp, method, reliability/validity | Response table and completion only | dB HL, audiogram, hearing threshold, “pass/fail”, or an overall hearing status |
| Clock drawing | Drawing file/vector, task version, input method, accommodation/interruption record, reviewer and review status | Only a qualified reviewer applying the selected approved protocol | Pixel-based automatic diagnosis or combining it with other task points |
| MoCA | Authorised session reference, examiner, credential/status, language/version, conditions, authorised final record | Only in the authorised MoCA workflow | Hosting, reproducing, adapting, or calculating MoCA inside this application |
| Proprietary visual tasks | Item-set version, selections, accuracy, time, conditions | Task-performance measures only | Mini-Cog/MoCA total, dementia-risk, normal/impaired category, clinical cutoff before validation |

Missing required items always produce **incomplete**, never a numerical zero. Each score record stores `instrument_id`, `instrument_version`, `rule_id`, `rule_version`, item IDs, answer mapping, answered count, completion status, computed-by, computed-at, and review status.

For infant flows, add a caregiver concern item (“Are you concerned about your child’s hearing or communication?”) as a separate, high-visibility escalation flag. It is not folded into a risk score; a “yes” prompts the approved local follow-up pathway.

## Screen map

```text
Welcome / consent
        |
Accommodations & participant profile ----> Stop / defer if conditions unsuitable
        |
Hearing instrument chooser
   |                         |
Age-matched questionnaire    SSQ-12 (approved configuration only)
   \                         /
    ---- Hearing record review ---- Optional reference sound-response task
                                           |
Clinical cognitive workspace -- Clock drawing -- authorised MoCA handoff
                                           |
                              Separate encounter review sheet
                                           |
                          Consent-gated export / clinician share
```

## Drawn interface specification

### 1. Clinical workspace (implemented)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ CLINICAL PROTOCOL GATE                                  REVIEW REQUIRED  │
│ Assessment workspace                                                     │
│ Select instrument · record conditions · no combined wellness index       │
├──────────┬──────────┬──────────┬──────────┬──────────────────────────────┤
│ 1 Consent│ 2 SSQ-12 │ 3 Sound  │ 4 Clock  │ 5 MoCA handoff               │
└──────────┴──────────┴──────────┴──────────┴──────────────────────────────┘
┌──────────────────┐ ┌──────────────────┐ ┌────────────────────────────────┐
│ SSQ-12           │ │ Clock drawing    │ │ MoCA                           │
│ configuration    │ │ manual review    │ │ authorised delivery            │
│ version + N/A    │ │ [Open task]      │ │ examiner / version / handoff   │
└──────────────────┘ └──────────────────┘ └────────────────────────────────┘
```

### 2. SSQ-12 questionnaire screen

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Hearing questionnaire · SSQ-12                     5 / 12 answered       │
│ v{instrument_version} · {approved locale} · Patient self-report          │
├──────────────────────────────────────────────────────────────────────────┤
│ Item 05                                                              [?]  │
│ [Approved item wording from controlled library]                           │
│  0 ──── 1 ──── 2 ──── 3 ──── 4 ──── 5 ──── 6 ──── 7 ──── 8 ──── 9 ──── 10  │
│  [Not applicable]      [Save response]                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ Conditions: language [ ] assistive device [ ] interruption [ ]            │
│ [Back]                                                     [Next item]    │
└──────────────────────────────────────────────────────────────────────────┘
```

The controlled content library, rather than client code, supplies question wording, anchors, source/permission reference, reverse scoring (if any), N/A policy, domain mapping, and scoring rule version. The participant never sees a medical category.

### 3. Supervised clock drawing screen

```text
┌─────────────────────────────────────────────┬────────────────────────────┐
│ Clock drawing · supervised task              │ Examiner review             │
│ Instruction shown once; no sample answer     │ □ Numbers reviewed          │
│                                             │ □ Sequence/placement         │
│          ┌───────────────────────┐          │ □ Hands reviewed             │
│          │     blank canvas      │          │ Reviewer: [name / ID]        │
│          │                       │          │ Conditions: [record]         │
│          └───────────────────────┘          │ [Save review]                │
│ [Pen] [Eraser] [Clear]  [Complete drawing]  │ Review status: Pending       │
└─────────────────────────────────────────────┴────────────────────────────┘
```

Never expose a completed example. Saving a drawing and completing reviewer criteria are distinct events. A review can be amended, and the audit log retains reviewer, time, protocol version, and prior value.

### 4. Encounter review / export screen (implemented)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Encounter summary                     [Export review sheet]              │
│ Separate results, not a combined score                                    │
├────────────────────────────────┬─────────────────────────────────────────┤
│ Hearing health records          │ Cognitive task records                  │
│ Questionnaire: N responses      │ Clock: captured / review pending         │
│ Browser sound: N trials          │ MoCA: authorised pathway / separate      │
│ Limitation: not audiometry       │ No diagnosis or impairment label         │
├────────────────────────────────┴─────────────────────────────────────────┤
│ 1 Validate conditions | 2 Review approved instrument | 3 Give guidance    │
└──────────────────────────────────────────────────────────────────────────┘
```

The printable sheet mirrors this separation. It reports completion and limitations, not `0/100` cards, “normal”, “warning”, or device recommendations.

## Clinical controls required before deployment

1. Obtain the applicable SSQ-12 rights/translation approval and configure the source-controlled item set and scoring rule.
2. Use MoCA only via MoCA Cognition’s authorised delivery/permission pathway. Do not embed its test material or instructions in OBLIGE AI.
3. Establish the selected clock-drawing protocol, reviewer eligibility, training, inter-rater quality checks, and an amendment/audit policy.
4. Validate browser/device/environment disclosures and gate or label all uncalibrated tone output as reference sound-response data.
5. Implement role-based access: participant, clinician/examiner, reviewer, organisation administrator. Restrict raw drawings and any authorised instrument records to the minimum necessary roles.
6. Record consent separately for service delivery, health/research use, care-team sharing, and any audio capture. Enforce guardian consent for minors and a deletion/withdrawal workflow.
7. Test keyboard/touch access, high-contrast presentation, screen-reader labels, larger targets, language selection, pause/resume, offline/retry recovery, and a “stop / call staff” action.

## Data model additions

## MVP implementation status

The current implementation provides a dedicated external-assessment record screen for MoCA, SSQ-12, or another authorised instrument. It stores only the version, language, examiner, completion status, clinician-approved permitted summary, referral decision, and attestation. It never contains test items, response sheets, app-calculated totals, cut-offs, or diagnostic language.

Referral requests can be saved from the care-institutions screen and are intentionally write-only in the browser. The encounter screen shows records saved during the current encounter. Cross-encounter history, staff review, amendments, and status changes must be enabled only after staff authentication and role-based read policies are implemented.

```text
instrument_catalog(id, version, locale, source_reference, permission_status,
                   content_status, scoring_rule_id, active_from, retired_at)
instrument_attempt(id, session_id, instrument_id, instrument_version, status,
                   started_at, completed_at, conditions_json)
instrument_response(id, attempt_id, item_id, response_value, is_na,
                    skipped_by_logic, answered_at)
instrument_result(id, attempt_id, rule_id, rule_version, raw_result_json,
                  completion_rate, review_status, reviewed_by, reviewed_at)
clinical_review_audit(id, entity_type, entity_id, prior_value_json,
                      new_value_json, reviewer_id, reason, created_at)
```

Profile, purchase intention, instrument response, task file, result, and sharing-consent tables remain separate and are joined only by a pseudonymous session/participant key. Purchase intent must never be read by scoring code.
