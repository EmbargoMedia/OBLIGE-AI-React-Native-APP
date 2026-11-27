# Team Git Collaboration & Code Integration Protocol

## 1. Branching Strategy

To guarantee zero regression and avoid merge conflicts, all team members will follow the Git feature branch workflow based off `develop`:

```
                       [main] (Production - Tagged v1.0.0 on Oct 22)
                          ▲
                          │ (Squash & Merge after UAT)
                      [develop] (Integration & Staging)
                          ▲
       ┌──────────────────┴──────────────────┐
       │                                     │
[feat/shrey-core]                 [feat/neel-screening-api]
 (Shrey / Oct 19 & 21)             (Neel / Oct 19 - 22)
```

### Protected Branch Rules:
* `main`: Strictly locked. No direct pushes. Final release branch on Thursday, October 22.
* `develop`: Active integration branch. Requires passing TypeScript build (`npm run build`) before merging.
* Feature branches must be cut from `develop` and rebased daily before merging.

---

## 2. Team Branch Directory

| Team Member | Assigned Branch | Component Scope | Base Branch |
| :--- | :--- | :--- | :--- |
| **Shrey** | `feat/shrey-core` | Supabase migrations, DDL, RLS, Edge Functions, views, PDF generation, Kakao/SMS share, reminders | `develop` |
| **Neel** | `feat/neel-screening-api` | Step 1–4 API wiring, PostGIS map query, Dashboard UI | `develop` |

---

## 3. Commit Message Standards (Conventional Commits)

All commits must follow the conventional commit format:
```
<type>(<scope>): <short description>
```

### Allowed Types:
* `feat`: A new feature (e.g. `feat(screening): connect pure-tone frequency trials to supabase`)
* `fix`: A bug fix (e.g. `fix(clinics): add seoul city hall fallback when gps permission denied`)
* `docs`: Documentation updates (e.g. `docs(api): update questionnaire response payload spec`)
* `chore`: Build or dependency adjustments (e.g. `chore(deps): add @supabase/supabase-js`)
* `test`: Test suite additions (e.g. `test(scoring): verify dual index aggregation math`)

---

## 4. Integration Milestones & Sync Checkpoints

### Milestone 1: Monday, Oct 19 — 18:00 (Today's Cutoff)
* **Shrey** pushes Supabase client instance (`src/lib/supabaseClient.ts`) and database TypeScript interfaces (`src/types/database.types.ts`) to `develop`.
* **Neel** verifies `npm run build` succeeds on `develop`.
* *State: Ready for Wednesday morning integration.*

### Milestone 2: Wednesday, Oct 21 — 14:00 (Handoff Checkpoint)
* **Neel** pushes updated props interfaces for `Step5IntegratedReport` and `Step7ShareAndFollowup` to `develop`.
* **Shrey** pulls latest `develop` into `feat/shrey-core` to ensure PDF report and Kakao share components receive live database props without compilation errors.

### Milestone 3: Wednesday, Oct 21 — 18:30 (Feature Integration PRs)
* **Neel** opens PR: `feat/neel-screening-api` $\rightarrow$ `develop`.
* **Shrey** opens PR: `feat/shrey-core` $\rightarrow$ `develop`.
* **Shrey** reviews, tests, resolves any conflicts, and merges into `develop`.

### Milestone 4: Thursday, Oct 22 — 15:00 (Final Deployment & Code Freeze)
* **Neel** verifies Institutional Dashboard and full E2E screening on `develop`.
* Final PR: `develop` $\rightarrow$ `main` tagged as `v1.0.0-mvp`.

---

## 5. Conflict Resolution Protocol

1. If two developers touch the same file (e.g. [`src/types/index.ts`](file:///c:/Users/shrey/Downloads/Cognitive%20Hearing/src/types/index.ts) or [`src/App.tsx`](file:///c:/Users/shrey/Downloads/Cognitive%20Hearing/src/App.tsx)):
   * **Rule:** Rebase instead of merge: `git fetch origin && git rebase origin/develop`.
   * **Scope ownership:** Neel owns `App.tsx` routing state; Shrey owns modal invocation in `Step7ShareAndFollowup.tsx` and database schema definitions.
2. In case of unresolved merge conflicts, the engineering team aligns on code merge resolution.
