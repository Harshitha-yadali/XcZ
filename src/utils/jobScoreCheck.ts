import type { JobListing } from '../types/jobs';

/** Router state that opens the score checker already filled in for this job. */
export const scoreCheckState = (job: Pick<JobListing, 'role_title' | 'description' | 'full_description' | 'short_description' | 'qualification'>) => ({
  jobTitle: job.role_title,
  jobDescription: [
    job.full_description || job.description,
    job.short_description ? `\n\nKey Points: ${job.short_description}` : '',
    job.qualification ? `\n\nQualifications: ${job.qualification}` : '',
  ].filter(Boolean).join('\n'),
});
