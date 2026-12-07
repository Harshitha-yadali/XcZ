// src/utils/sectionReorderUtils.ts
import { ResumeData, UserType } from '../types/resume';

export interface SectionOrderRule {
  section: string;
  position: number;
  required: boolean;
}

export interface ReorderInstruction {
  section: string;
  currentPosition: number;
  targetPosition: number;
  action: 'move_up' | 'move_down' | 'keep';
}

export type ResumeSection =
  | 'intro' | 'education' | 'skills' | 'workExperience' | 'projects'
  | 'certifications' | 'achievements' | 'additionalSections';

/**
 * The one section order the preview, the PDF and the Word file all follow.
 * ATS parsers read any order; this order is for the recruiter's 6-second scan.
 * - student (looking for an internship): academics first, projects are the main evidence.
 * - fresher (graduate): degree/CGPA/year near the top (Indian campus and portal filters), then internships before projects.
 * - experienced: work history leads, education moves down but is never dropped.
 */
export const RESUME_SECTION_ORDER: Record<UserType, ResumeSection[]> = {
  student: ['intro', 'education', 'skills', 'projects', 'workExperience', 'certifications', 'achievements', 'additionalSections'],
  fresher: ['intro', 'education', 'skills', 'workExperience', 'projects', 'certifications', 'achievements', 'additionalSections'],
  experienced: ['intro', 'skills', 'workExperience', 'projects', 'education', 'certifications', 'achievements', 'additionalSections'],
};

/** Opening paragraph: experienced people get a summary, others an objective; fall back to whichever exists so it never vanishes. */
export function getResumeIntro(resume: Pick<ResumeData, 'summary' | 'careerObjective'>, userType: UserType): { title: string; text: string } | null {
  const summary = String(resume.summary || '').trim();
  const objective = String(resume.careerObjective || '').trim();
  const text = userType === 'experienced' ? summary || objective : objective || summary;
  if (!text) return null;
  return { title: text === summary ? 'Professional Summary' : 'Career Objective', text };
}

export const SECTION_ORDER_RULES: Record<UserType, SectionOrderRule[]> = {
  experienced: [
    { section: 'header', position: 1, required: true },
    { section: 'summary', position: 2, required: true },
    { section: 'skills', position: 3, required: true },
    { section: 'experience', position: 4, required: true },
    { section: 'projects', position: 5, required: false },
    { section: 'education', position: 6, required: true },
    { section: 'certifications', position: 7, required: false }
  ],
  fresher: [
    { section: 'header', position: 1, required: true },
    { section: 'careerObjective', position: 2, required: true },
    { section: 'skills', position: 3, required: true },
    { section: 'experience', position: 4, required: false },
    { section: 'projects', position: 5, required: true },
    { section: 'education', position: 6, required: true },
    { section: 'certifications', position: 7, required: false },
    { section: 'achievements', position: 8, required: false }
  ],
  student: [
    { section: 'header', position: 1, required: true },
    { section: 'careerObjective', position: 2, required: true },
    { section: 'education', position: 3, required: true },
    { section: 'skills', position: 4, required: true },
    { section: 'projects', position: 5, required: true },
    { section: 'experience', position: 6, required: false },
    { section: 'certifications', position: 7, required: false },
    { section: 'achievements', position: 8, required: false }
  ]
};

export function detectCurrentOrder(resumeData: ResumeData): string[] {
  const order: string[] = ['header'];

  if (resumeData.summary) order.push('summary');
  if (resumeData.careerObjective) order.push('careerObjective');
  if (resumeData.education?.length > 0) order.push('education');
  if (resumeData.skills?.length > 0) order.push('skills');
  if (resumeData.workExperience?.length > 0) order.push('experience');
  if (resumeData.projects?.length > 0) order.push('projects');
  if (resumeData.certifications?.length > 0) order.push('certifications');
  if (resumeData.achievements?.length > 0) order.push('achievements');

  return order;
}

export function generateReorderInstructions(
  resumeData: ResumeData,
  userType: UserType
): ReorderInstruction[] {
  const currentOrder = detectCurrentOrder(resumeData);
  const rules = SECTION_ORDER_RULES[userType];
  const instructions: ReorderInstruction[] = [];

  // Create a map of target positions
  const targetPositions = new Map<string, number>();
  rules.forEach(rule => {
    targetPositions.set(rule.section, rule.position);
  });

  // Generate instructions for each section
  currentOrder.forEach((section, currentIndex) => {
    const targetPosition = targetPositions.get(section);

    if (targetPosition !== undefined) {
      const currentPos = currentIndex + 1; // 1-indexed for display
      const targetPos = targetPosition;

      let action: 'move_up' | 'move_down' | 'keep' = 'keep';
      if (currentPos < targetPos) {
        action = 'move_down';
      } else if (currentPos > targetPos) {
        action = 'move_up';
      }

      instructions.push({
        section,
        currentPosition: currentPos,
        targetPosition: targetPos,
        action
      });
    }
  });

  return instructions.filter(inst => inst.action !== 'keep');
}

export function reorderResumeSections(
  resumeData: ResumeData,
  userType: UserType
): ResumeData {
  // The actual reordering happens during rendering/export
  // This function just returns the data with a flag indicating it's been validated
  return {
    ...resumeData,
    origin: 'reordered'
  };
}

export function getSectionDisplayName(section: string): string {
  const displayNames: Record<string, string> = {
    header: 'Header (Name & Contact)',
    summary: 'Professional Summary',
    careerObjective: 'Career Objective',
    education: 'Education',
    skills: 'Skills',
    experience: 'Work Experience',
    projects: 'Projects',
    certifications: 'Certifications',
    achievements: 'Achievements'
  };

  return displayNames[section] || section.toUpperCase();
}

export function visualizeSectionOrder(sections: string[], rules: SectionOrderRule[]): string {
  const visualization: string[] = [];

  sections.forEach((section, index) => {
    const rule = rules.find(r => r.section === section);
    const currentPos = index + 1;
    const targetPos = rule?.position || '?';
    const status = currentPos === targetPos ? '✓' : '✗';

    visualization.push(`${status} ${currentPos}. ${getSectionDisplayName(section)} ${currentPos !== targetPos ? `→ should be ${targetPos}` : ''}`);
  });

  return visualization.join('\n');
}

export const sectionReorderUtils = {
  detectCurrentOrder,
  generateReorderInstructions,
  reorderResumeSections,
  getSectionDisplayName,
  visualizeSectionOrder
};
