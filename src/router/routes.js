import { OnboardingPage } from '../pages/OnboardingPage.js';
import { AssessmentPage } from '../pages/AssessmentPage.js';
import { PathPage } from '../pages/PathPage.js';
import { LessonPage } from '../pages/LessonPage.js';
import { PracticePage } from '../pages/PracticePage.js';
import { ProgressPage } from '../pages/ProgressPage.js';
import { SettingsPage } from '../pages/SettingsPage.js';
import { BackupPage } from '../pages/BackupPage.js';
import { AdminPage } from '../pages/AdminPage.js';
import { DiagnosticPage } from '../pages/DiagnosticPage.js';
export const routes = [
  { path: '/onboarding', render: OnboardingPage, skipProfileGuard: true },
  { path: '/assessment', render: AssessmentPage },
  { path: '/path', render: PathPage, requiresAssessment: true },
  { path: '/lesson/:id', render: LessonPage, requiresAssessment: true },
  { path: '/diagnostic/:id', render: DiagnosticPage, requiresAssessment: true },
  { path: '/practice/:id', render: PracticePage, requiresAssessment: true },
  { path: '/progress', render: ProgressPage, requiresAssessment: true },
  { path: '/settings', render: SettingsPage },
  { path: '/backup', render: BackupPage },
  { path: '/admin', render: AdminPage, skipProfileGuard: true },
  { path: '/', render: async () => { window.location.hash = '#/path'; } }
];