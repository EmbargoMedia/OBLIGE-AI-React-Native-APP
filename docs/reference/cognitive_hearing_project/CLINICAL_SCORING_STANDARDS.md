# OBLIGE AI Healthcare Platform — Enterprise Clinical Scoring Standards & Metrics

> **Document Version:** 2.0.0  
> **Applicable System:** OBLIGE AI Hearing & Neurocognitive Digital Screening Platform  
> **Target Audience:** Clinicians, ENT Specialists, Neurologists, Audiologists, Healthcare Enterprise Administrators, System Integrators  
> **Last Updated:** October 2026  

---

## 1. Executive Summary & Clinical Architecture

The **OBLIGE AI Healthcare Platform** is designed to provide rapid, standardized, non-invasive digital screening for age-related hearing decline, otologic risk factors, and neurocognitive impairment across diverse global populations. 

To ensure enterprise-grade reliability and seamless integration with hospital health systems (EHR/EMR), the scoring algorithms implemented within OBLIGE AI strictly adhere to internationally recognized clinical guidelines published by:
- **World Health Organization (WHO, 2021)**: *World Report on Hearing* (Four-frequency Pure Tone Average, $\text{PTA}_4$, and Hearing Loss Grading).
- **American Speech-Language-Hearing Association (ASHA)**: Clinical Pure-Tone Screening Guidelines.
- **Dr. Soo Borson et al. (2000, 2006)**: Standardized **Mini-Cog©** Dementia and Cognitive Impairment Screening Protocol.
- **Ventry & Weinstein (1982) / Newman et al. (1990) / Koo & Kim (2000)**: **Hearing Handicap Inventory for the Elderly (HHIE-S / K-HHIE)**.
- **U.S. Food & Drug Administration (FDA) & AAO-HNS**: Otologic "Red Flags" for Mandatory Medical Referral.
- **Wechsler Adult Intelligence Scale (WAIS-IV) & Raven’s Progressive Matrices (RPM)**: Perceptual Reasoning Index (PRI) Matrix Logic.
- **The Lancet Commission on Dementia Prevention, Intervention, and Care (Livingston et al., 2020 & 2024)**: Dual Sensory-Cognitive Risk Stratification.

```
+----------------------------------------------------------------------------------------------------+
|                                    OBLIGE AI CLINICAL FLOW                                         |
+----------------------------------------------------------------------------------------------------+
|  [Step 1] Demographics & Accommodations (Age Group, Gender, Birthdate, Language, Education)        |
|                                         |                                                          |
|  [Step 2] Hearing Risk Questionnaire (K-HHIE 41-Item / Adolescent Sekhar et al. / Infant JCIH)    |
|                                         |                                                          |
|  [Step 3] Pure-Tone Screening (WHO 2021 PTA-4: 500, 1000, 2000, 4000 Hz; Left & Right Ears)       |
|                                         |                                                          |
|  [Step 4] Neurocognitive Screening (Mini-Cog© [Recall + CDT] + WAIS Matrix Reasoning + Memory)     |
|                                         |                                                          |
|  [Step 5] Integrated Clinical Dashboard & Lancet Commission Dual Sensory-Cognitive Risk Engine    |
|                                         |                                                          |
|  [Step 6] Care Referral & Certified Clinic Mapping (PostGIS-Enabled Spatial Navigation)            |
|                                         |                                                          |
|  [Step 7] Longitudinal Follow-up, Secure Sharing, Retest Reminders (1 / 3 / 6 Months)              |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Test-by-Test Scoring Standards & Formulas

### 2.1 Step 2: Hearing Risk Assessment & Otologic History

#### A. Adults (Ages 19+) — K-HHIE & HHIE-S Clinical Standard
- **Instrument Origin:** Adapted from the *Hearing Handicap Inventory for the Elderly* (Ventry & Weinstein, 1982; Newman et al., 1990) and validated Korean version (Koo & Kim, 2000) under advisory consultation from the Chonnam National University Hospital AI Healthcare Commercialization Support Center.
- **Scoring Scale:**
  - Affirmative response (`"예"` / `"Yes"`) = **4 points**
  - Occasional response (`"가끔"` / `"Sometimes"`) = **2 points**
  - Negative response (`"아니오"` / `"No"`) = **0 points**
- **Handicap Index Formula:**
  $$\text{HHIE Handicap Index (\%)} = \left( \frac{\sum \text{Item Points}}{\text{Maximum Possible Points}} \right) \times 100$$
- **Clinical Cutoffs & Interpretation (Ventry & Weinstein, 1982; Lichtenstein et al., 1988):**
  - **0% to 16% (0–8 pts in 10-item HHIE-S):** *No / Minimal Self-Perceived Handicap.* Normal functional communication.
  - **18% to 42% (10–24 pts in 10-item HHIE-S):** *Mild-to-Moderate Handicap.* ~50% probability of hearing impairment; audiological evaluation recommended.
  - **> 42% (26–40 pts in 10-item HHIE-S):** *Significant / Severe Handicap.* ~84% probability of hearing loss; strong indication for hearing aid trial and diagnostic pure-tone audiometry.

#### B. FDA & AAO-HNS Otologic Red Flags Check
Any affirmative response to the following specific items automatically raises an **Otologic Medical Referral Flag**:
1. **Active Ear Drainage (Otorrhea):** Fluid or discharge within the previous 90 days (Item #39).
2. **Tympanic Perforation:** History of ruptured eardrum (Item #38).
3. **Chronic Otitis Media:** History of recurrent ear infections (Item #37).
4. **Subjective Asymmetry:** Noticeable difference in hearing acuity between ears (Items #31–34).

#### C. Adolescents (Ages 13–18) — Sekhar et al. (Penn State Protocol)
- 13-item checklist assessing classroom acoustics, listening effort, and high-frequency speech understanding (Sekhar et al., 2014, *Journal of Medical Screening*).
- **Cutoff:** $\ge 6$ affirmative items triggers an automatic recommendation for pure-tone screening.

#### D. Infants & Toddlers (Ages 4–71 Months) — JCIH High-Risk Registry
- Based on the Joint Committee on Infant Hearing (JCIH 2019 Position Statement) and National Infant Screening Milestones (Lee et al., 2016):
- **Immediate Referral Flags:** NICU hospitalization $\ge 5$ days; failed initial newborn hearing screening; developmental delay in sound localization.

---

### 2.2 Step 3: Pure-Tone Sound Recognition & Audiometric Screening

#### A. Four-Frequency Pure Tone Average ($\text{PTA}_4$) — WHO (2021) Standard
The World Health Organization’s *World Report on Hearing (2021)* establishes the four-frequency pure-tone average as the international standard for evaluating hearing impairment severity.

$$\text{PTA}_4 = \frac{\text{Threshold}_{500\text{Hz}} + \text{Threshold}_{1000\text{Hz}} + \text{Threshold}_{2000\text{Hz}} + \text{Threshold}_{4000\text{Hz}}}{4}$$

- **Threshold Determination in OBLIGE AI:** The lowest calibrated volume level (dB) where the participant reliably registers pure-tone perception for each test frequency.
- **Better Hearing Ear Principle:** Severity grade is categorized based on the **better-hearing ear** ($\text{Better-Ear PTA}_4 = \min(\text{Left PTA}_4, \text{Right PTA}_4)$).

| WHO Grade | Category | Threshold Range ($\text{Better-Ear PTA}_4$) | Clinical Implication |
| :---: | :--- | :---: | :--- |
| **Grade 0** | **Normal Hearing** | $< 20\text{ dB HL}$ | No hearing difficulty in quiet or soft conversation. |
| **Grade 1** | **Mild Hearing Loss** | $20 \text{ to } < 35\text{ dB HL}$ | Difficulty hearing soft speech in noisy environments. |
| **Grade 2** | **Moderate Hearing Loss** | $35 \text{ to } < 50\text{ dB HL}$ | Difficulty hearing conversational speech; amplification beneficial. |
| **Grade 3** | **Moderately Severe Hearing Loss** | $50 \text{ to } < 65\text{ dB HL}$ | Cannot hear conversational speech; hearing aids strongly recommended. |
| **Grade 4** | **Severe Hearing Loss** | $65 \text{ to } < 80\text{ dB HL}$ | Speech must be shouted; hearing aids or cochlear implants indicated. |
| **Grade 5** | **Profound Hearing Loss** | $80 \text{ to } < 95\text{ dB HL}$ | Very loud sounds audible; communication via lip-reading / sign / CI. |
| **Grade 6** | **Complete / Total Hearing Loss** | $\ge 95\text{ dB HL}$ | Total deafness. |
| **Unilateral** | **Unilateral Hearing Loss** | Better ear $< 20\text{ dB}$, Poorer ear $\ge 35\text{ dB}$ | Impaired sound localization and speech-in-noise perception. |

#### B. High-Frequency Pure Tone Average ($\text{HF-PTA}$)
$$\text{HF-PTA} = \frac{\text{Threshold}_{3000\text{Hz}} + \text{Threshold}_{4000\text{Hz}} + \text{Threshold}_{8000\text{Hz}}}{3}$$
- **Clinical Relevance:** Highly sensitive to early **age-related sensorineural hearing loss (presbycusis)** and **noise-induced hearing damage**, which typically manifest first at 3,000 to 8,000 Hz before affecting conversational frequencies ($0.5–2\text{ kHz}$).

#### C. Interaural Asymmetry Metric
$$\Delta \text{PTA} = |\text{Left PTA}_4 - \text{Right PTA}_4|$$
- **Threshold of Clinical Significance:** $\Delta \text{PTA} \ge 15\text{ dB}$.
- **Clinical Action:** Triggers an immediate **Asymmetric Sensorineural Loss Alert**. Per AAO-HNS guidelines, unilateral or asymmetric loss mandates ENT physical examination and imaging (e.g. MRI) to rule out retrocochlear lesions (vestibular schwannoma/acoustic neuroma) or sudden sensorineural hearing loss (SSNHL).

#### D. ASHA Screening Standard (Pass / Refer)
- Frequencies: **1000 Hz, 2000 Hz, and 4000 Hz**.
- Criterion: Response at $\le 25\text{ dB HL}$ in both ears.
- **Pass:** Normal response across all screening frequencies in both ears.
- **Refer:** Absent response at any single frequency in either ear $\rightarrow$ Diagnostic pure-tone audiometry indicated.

---

### 2.3 Step 4: Neurocognitive Screening

#### A. Standard Mini-Cog© Algorithm (Borson et al., 2000; 2006)
The Mini-Cog© is a widely validated, rapid cognitive screening tool approved by the Alzheimer’s Association, Medicare Annual Wellness Visit protocols, and geriatric clinics worldwide. It evaluates delayed recall, executive functioning, visuospatial skills, and abstract conceptualization.

The total score ranges from **0 to 5 points**, computed as:
$$\text{Total Mini-Cog Score} = \text{Word Recall Score (0–3)} + \text{Clock Drawing Score (0 or 2)}$$

##### 1. Delayed Word Recall (0 to 3 points)
- Three non-associated target stimulus items (e.g., *Apple, Bicycle, Umbrella*) presented during initial registration.
- Recalled after an intervening distractor activity (visual pattern matching task).
- **Scoring:** 1 point per word correctly recalled without prompting (Max = 3).

##### 2. Clock Drawing Test (CDT) — Digital Automated Scoring (dCDT)
In OBLIGE AI, the Clock Drawing Task combines a pre-drawn clinical template with an automated computer-vision and polar-coordinate vector geometry scoring engine (`evaluateClockCanvas`):
- **Template Architecture:**
  - Standard circular dial ($R = 135\text{ px}$) rendered on a $320 \times 320\text{ px}$ canvas.
  - Cardinal hour ticks at $12, 3, 6, 9$ o'clock ($90^\circ$ quadrant anchors) and sub-ticks at $1, 2, 4, 5, 7, 8, 10, 11$.
  - Central pivot dot ($cx, cy$) serving as origin for hand vector tracing.
  - One-click reference sample template (`Sample Clock / 예시 완성`) allowing participants/clinicians to test and inspect standard 11:10 geometry.
- **Automated Algorithmic Scoring:**
  1. **`hasAllNumbers` (Completeness across 12 sectors):** Segments the number perimeter band ($0.48R \le r \le 1.15R$) into 12 radial sectors of $30^\circ$ each. Evaluates user ink presence ($\ge 15$ dark ink pixels per sector). The criterion is satisfied if $\ge 9$ of 12 sectors contain user-drawn digits.
  2. **`isPositionsAccurate` (Cardinal Anchors):** Verifies that user marks are present at all four cardinal quadrant poles: Sector 12 ($345^\circ–15^\circ$), Sector 3 ($75^\circ–105^\circ$), Sector 6 ($165^\circ–195^\circ$), and Sector 9 ($255^\circ–285^\circ$).
  3. **`isClockwise` (Radial Progression & Absence of Neglect):** Computes pixel density across the left hemisphere ($180^\circ–360^\circ$) versus right hemisphere ($0^\circ–180^\circ$). Ensures bilateral balance (ratio between $0.3$ and $3.0$) and multi-sector clockwise distribution, ruling out hemispatial neglect.
  4. **`isHandsCorrect` (11:10 Vector Verification):** Analyzes radial stroke vectors originating from the center hub ($r < 0.20R$) extending into the inner-to-mid dial ($0.15R \le r \le 0.78R$). Detects the hour hand in the Sector 11 wedge ($305^\circ–345^\circ$) and the minute hand in the Sector 2 wedge ($45^\circ–85^\circ$).
- **Score Assignment:**
  - If all 4 criteria are verified $\rightarrow$ **2 points (Normal Clock)**.
  - If any element is missing $\rightarrow$ **0 points (Abnormal Clock / Impairment Indicator)**.
  - The results are displayed with real-time badges (`✓ Met` / `Not Met`) and embedded into the official clinical PDF without manual delays.

##### 3. Clinical Decision Thresholds
| Total Score | Borson Classification | Clinical Action & Diagnostic Accuracy |
| :---: | :--- | :--- |
| **0, 1, or 2 points** | **Screen Positive** (Higher likelihood of impairment) | **Sensitivity: 76–99%, Specificity: 89–93%** for clinically significant cognitive impairment. Comprehensive neurological workup indicated (MoCA, MMSE, neuroimaging). |
| **3, 4, or 5 points** | **Screen Negative** (Lower likelihood of dementia) | Within age-expected screening limits. Annual cognitive tracking recommended. |

#### B. Perceptual Matrix Reasoning Index (WAIS-IV / RPM Model)
- Four progressive geometric matrix problems assessing fluid intelligence, rule induction, and spatial logic.
- **Scoring:** 0 to 4 correct ($0\%, 25\%, 50\%, 75\%, 100\%$).
  - **4/4:** Superior fluid reasoning and executive organization.
  - **3/4:** Intact abstract visual reasoning.
  - **2/4:** Borderline perceptual reasoning strain.
  - **0–1/4:** Visuoperceptual or rule-induction deficit.

#### C. Delayed Visual Recognition Memory
- Evaluates delayed visual episodic memory retention:
- **Scoring:** 0 to 3 target items correctly recognized ($0–100\%$).

#### D. Global Cognitive Index (GCI Composite)
To provide enterprise health systems with a holistic metric across executive and memory subtests, OBLIGE AI computes a weighted **Global Cognitive Index (0–100%)**:
$$\text{GCI} = \left(\frac{\text{Mini-Cog Score}}{5} \times 50\right) + \left(\frac{\text{Matrix Score}}{4} \times 25\right) + \left(\frac{\text{Visual Memory Score}}{3} \times 25\right)$$

- **$\text{GCI} \ge 75$:** Normal Cognitive Profile
- **$50 \le \text{GCI} < 75$:** Borderline / Mild Vulnerability
- **$\text{GCI} < 50$ or $\text{Mini-Cog} \le 2$:** Elevated Impairment Risk (Clinical Evaluation Indicated)

---

## 3. The Lancet Commission Dual Sensory-Cognitive Risk Engine

In landmark epidemiological syntheses published by **The Lancet Commission on Dementia Prevention, Intervention, and Care (Livingston et al., 2020 & 2024)**, **midlife to late-life hearing loss was identified as the single largest modifiable risk factor for dementia**, accounting for approximately **7% to 8% of all dementia cases worldwide**.

### Mechanistic Synergy:
1. **Cognitive Load Burden:** When auditory perception is degraded, the brain diverts precious prefrontal and parietal cognitive resources simply to decode corrupted acoustic signals, degrading working memory and executive processing.
2. **Sensory Deprivation & Cortical Atrophy:** Chronic auditory deprivation induces structural atrophy in temporal and superior temporal auditory brain regions.
3. **Social Withdrawal & Isolation:** Hearing difficulty leads to communication fatigue, depression, and social disengagement, which independently accelerate cognitive decline.

### OBLIGE AI 4-Tier Risk Stratification Matrix

```
                          AUDITORY STATUS (WHO PTA-4 / K-HHIE)
                         Normal Hearing     Hearing Loss / Risk
                      +-------------------+--------------------+
COGNITIVE    Normal   |      TIER 1       |       TIER 2       |
STATUS      Cognition |   Low Overall     |  Isolated Auditory |
(Mini-Cog)            |    Risk (Green)   |    Risk (Amber)    |
                      +-------------------+--------------------+
             Cognitive|      TIER 3       |       TIER 4       |
            Impairment| Isolated Cognitive| Dual Sensory-Cognitive|
               Risk   |   Risk (Indigo)   | High Risk (Rose)   |
                      +-------------------+--------------------+
```

### Detailed Tier Protocols

#### Tier 1: Low Overall Sensory & Cognitive Risk (Green)
- **Profile:** $\text{Better-Ear PTA}_4 < 20\text{ dB}$, $\text{HHIE} < 18\%$, $\text{Mini-Cog} \ge 3$, $\text{GCI} \ge 75$.
- **Clinical Protocol:** Routine annual preventive tracking; educate on acoustic hygiene ($< 85\text{ dB}$).

#### Tier 2: Isolated Auditory Impairment Risk (Amber)
- **Profile:** $\text{Better-Ear PTA}_4 \ge 25\text{ dB}$ OR $\text{HHIE} \ge 18\%$ OR Asymmetry $\ge 15\text{ dB}$; $\text{Mini-Cog} \ge 3$.
- **Clinical Protocol:** Diagnostic Pure-Tone Audiometry & Otolaryngology consult. Fitting of hearing amplification to **prevent secondary cognitive decline** caused by prolonged sensory deprivation.

#### Tier 3: Isolated Cognitive Screening Vulnerability (Indigo)
- **Profile:** Normal hearing thresholds; $\text{Mini-Cog} \le 2$ OR $\text{GCI} < 50$.
- **Clinical Protocol:** Because hearing is confirmed normal, cognitive test scores are **not confounded by auditory miscommunication**. Refer to a Memory Clinic or Neurologist for formal MoCA / MMSE / Neuropsychological evaluation.

#### Tier 4: Dual Sensory-Cognitive High Risk (Rose / Alert)
- **Profile:** Co-occurring hearing impairment ($\text{PTA}_4 \ge 25\text{ dB}$ or handicap) **AND** cognitive screening flag ($\text{Mini-Cog} \le 2$ or $\text{GCI} < 50$).
- **Clinical Protocol:** **Highest Clinical Priority.** Multidisciplinary care (ENT/Audiology + Neurology/Geriatrics). Fit hearing aids immediately to unload cognitive burden, and perform cognitive testing in acoustic-assisted conditions.

---

## 4. Enterprise Clinical Triage Decision Tree

```
                                [PARTICIPANT COMPLETED SCREENING]
                                                |
               +--------------------------------+--------------------------------+
               |                                                                 |
     [OTOLOGIC RED FLAGS?]                                            [RED FLAGS NEGATIVE]
     (Discharge, Perforation,                                                    |
      Asymmetry >= 15 dB)                                      +-----------------+-----------------+
               |                                               |                                   |
         YES -> URGENT ENT MEDICAL                     [WHO PTA-4 >= 25 dB]               [WHO PTA-4 < 25 dB]
                REFERRAL (Rule out                             |                                   |
                acoustic neuroma /               +-------------+-------------+       +-------------+-------------+
                chronic infection)               |                           |       |                           |
                                          [Mini-Cog <= 2]             [Mini-Cog >= 3] [Mini-Cog <= 2]             [Mini-Cog >= 3]
                                                 |                           |               |                           |
                                           [TIER 4: DUAL               [TIER 2:        [TIER 3:                    [TIER 1:
                                            HIGH RISK]                 AUDITORY RISK]  COGNITIVE RISK]             LOW RISK]
                                                 |                           |               |                           |
                                          ENT + Neurology             Audiology        Memory Clinic /              Annual
                                          Collaborative Care          Hearing Aids     Neurology Workup             Retest
```

---

## 5. Software Implementation Reference

The platform’s computational implementation is maintained in:
- [`src/utils/scoring.ts`](file:///Users/neelalohithrkashyap/Downloads/EmbargoMedia_Oblige_flutter-main/cognitive_hearing_project/src/utils/scoring.ts): Primary TypeScript scoring engine.
- [`src/components/Step5IntegratedReport.tsx`](file:///Users/neelalohithrkashyap/Downloads/EmbargoMedia_Oblige_flutter-main/cognitive_hearing_project/src/components/Step5IntegratedReport.tsx): Interactive enterprise dashboard UI.
- [`src/components/PdfReportModal.tsx`](file:///Users/neelalohithrkashyap/Downloads/EmbargoMedia_Oblige_flutter-main/cognitive_hearing_project/src/components/PdfReportModal.tsx): Standardized printable clinical reports with pure hex styling.
- [`src/components/Step7ShareAndFollowup.tsx`](file:///Users/neelalohithrkashyap/Downloads/EmbargoMedia_Oblige_flutter-main/cognitive_hearing_project/src/components/Step7ShareAndFollowup.tsx): Patient summary and automated retest scheduler.

---

## 6. Disclaimers & Regulatory Boundary Management

1. **Non-Diagnostic Nature:** The OBLIGE AI Healthcare Platform is a digital health wellness and screening tool. It does not provide medical diagnoses, treatment plans, or prescription recommendations.
2. **Hardware Calibration Limitations:** In-browser pure-tone sound generation via consumer headphones/earphones is subject to ambient environmental acoustic noise and uncalibrated transducer frequency response curves. It is an initial triage tool and does not substitute for sound-treated booth audiometry (ISO 8253-1).
3. **Professional Interpretation:** Any "Screen Positive" finding must be reviewed by a qualified healthcare professional (Audiologist, Otolaryngologist, Neurologist, or Geriatrician) before clinical interventions are initiated.

