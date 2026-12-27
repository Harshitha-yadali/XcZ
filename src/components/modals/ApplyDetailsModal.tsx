import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardCheck } from 'lucide-react';
import { autoApplyOrchestratorService } from '../../services/autoApplyOrchestratorService';
import { missingProfileFields } from '../../services/profileCompleteness';
import type { ApplyDetails } from '../../utils/applyDetails';

interface Props {
  isOpen: boolean;
  userId: string;
  /** What the profile lacks, as missingProfileFields names it. */
  missing: string[];
  /** What the uploaded resume says, for the user to check. */
  found: ApplyDetails;
  onClose: () => void;
  onSaved: () => void;
}

const FIELDS: { key: keyof ApplyDetails; group: string; label: string; hint: string; type?: string }[] = [
  { key: 'full_name', group: 'Full name', label: 'Full name', hint: 'As on your resume' },
  { key: 'phone', group: 'Phone', label: 'Phone', hint: '+91 9876543210', type: 'tel' },
  { key: 'city', group: 'City', label: 'City you live in', hint: 'Hyderabad' },
  { key: 'degree', group: 'Education', label: 'Degree', hint: 'B.Tech in Computer Science' },
  { key: 'school', group: 'Education', label: 'College', hint: 'College or university name' },
  { key: 'year', group: 'Education', label: 'Passing year', hint: '2026' },
];

/**
 * Asks only for what the profile lacks, already filled in from the resume, and
 * then carries on with the same job. It replaces a trip to the full profile
 * page, which is where most people who pressed Apply used to stop.
 */
export const ApplyDetailsModal: React.FC<Props> = ({ isOpen, userId, missing, found, onClose, onSaved }) => {
  const [values, setValues] = useState<ApplyDetails>(found);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (isOpen) { setValues(found); setProblem(''); }
  }, [isOpen, found]);

  if (!isOpen) return null;
  const fields = FIELDS.filter((field) => missing.includes(field.group));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const blank = fields.find((field) => !values[field.key].trim());
    if (blank) return setProblem(`Please fill in: ${blank.label}.`);
    // The same rule that opened this window, so saving can never lead back to it.
    const still = missingProfileFields({
      full_name: values.full_name, email_address: 'x', phone: values.phone, current_location: values.city,
      education_details: [{ degree: values.degree, school: values.school }],
    }).filter((name) => missing.includes(name));
    if (still.length) return setProblem(`Please check: ${still.join(', ')}.${still.includes('Phone') ? ' A phone number needs 10 digits.' : ''}`);
    setSaving(true);
    setProblem('');
    try {
      await autoApplyOrchestratorService.saveApplyDetails(userId, values, missing);
      onSaved();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Your details could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
      <form onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="apply-details-title" className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-dark-100 p-6 shadow-xl">
        <h2 id="apply-details-title" className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-gray-100">
          <ClipboardCheck className="w-6 h-6 text-emerald-500" aria-hidden="true" />
          Check your details
        </h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
          Companies ask for these. We filled in what we found in your resume, so please correct anything wrong. You do this only once.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className="block text-sm text-gray-700 dark:text-gray-300">
              {field.label}
              <input
                type={field.type || 'text'}
                value={values[field.key]}
                onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
                placeholder={field.hint}
                maxLength={150}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-gray-300 dark:border-dark-300 bg-white dark:bg-dark-200 px-3 text-base sm:text-sm text-gray-900 dark:text-gray-100"
              />
            </label>
          ))}
        </div>
        {problem && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{problem}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} disabled={saving} className="min-h-[44px] rounded-lg border border-gray-300 dark:border-dark-300 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
            Not now
          </button>
          <button type="submit" disabled={saving} className="min-h-[44px] rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? 'Saving…' : 'Save and continue'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
};
