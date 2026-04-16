import React, { useState, useEffect } from 'react';
import { Defect, AISuggestion } from '../../types';
import { SelectField } from '../ui/SelectField';
import { Button } from '../ui/Button';
import { generateId } from '../../utils';
import { aiClassifyDefect } from '../../services/ai.service';
import { useToast } from '../../hooks/useToast';
import { UIConfig } from '../../types/config.types';
import styles from './DefectFormModal.module.css';

interface Props {
  defect?: Defect | null;
  config: UIConfig;
  onSave: (defect: Defect) => void;
  onClose: () => void;
}

type FormState = Record<string, string>;

export function DefectFormModal({ defect, config, onSave, onClose }: Props) {
  const { toast } = useToast();
  const isEdit = !!defect;
  const { fields, ai, actions } = config.form;

  // Build initial state from config defaults
  const buildInitial = (): FormState => {
    const state: FormState = {};
    fields.forEach((f) => { state[f.key] = f.default ?? ''; });
    return state;
  };

  const [form, setForm] = useState<FormState>(buildInitial());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isClassifying, setIsClassifying] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<AISuggestion | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (defect) {
      const state: FormState = {};
      fields.forEach((f) => { state[f.key] = String((defect as any)[f.key] ?? f.default ?? ''); });
      setForm(state);
    } else {
      setForm(buildInitial());
    }
    setErrors({});
    setAiSuggestion(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defect]);

  const set = (key: string, val: string) => {
    setForm((f) => ({ ...f, [key]: val }));
    setErrors((e) => { const n = { ...e }; delete n[key]; return n; });
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.required && !form[f.key]?.trim()) errs[f.key] = `${f.label} is required`;
      if (f.maxLength && (form[f.key]?.length ?? 0) > f.maxLength) errs[f.key] = `${f.label} must be under ${f.maxLength} characters`;
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleClassify = async () => {
    const descField = fields.find((f) => f.aiClassify);
    if (!descField) return;
    if (!form[descField.key]?.trim()) {
      setErrors((e) => ({ ...e, [descField.key]: 'Enter a description first' }));
      return;
    }
    setIsClassifying(true);
    try {
      const suggestion = await aiClassifyDefect(form[descField.key]);
      setAiSuggestion(suggestion);
      setForm((f) => ({
        ...f,
        category: suggestion.category || f.category,
        severity: suggestion.severity || f.severity,
        assignee: suggestion.potentialAssignee || f.assignee,
      }));
      toast({ title: ai.successToast, variant: 'success' });
    } catch {
      toast({ title: ai.errorToast, variant: 'destructive' });
    } finally {
      setIsClassifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSaving(true);
    await new Promise((r) => setTimeout(r, 300));
    const now = new Date().toISOString();
    const saved: Defect = defect
      ? { ...defect, ...form as any, updatedAt: now }
      : {
          id: generateId(),
          ...form as any,
          status: 'New',
          priority: 'Normal',
          agingDays: 0,
          createdBy: 'Current User',
          createdAt: now,
          updatedAt: now,
          events: [{ id: generateId(), status: 'New', timestamp: now, user: 'Current User', note: 'Defect created' }],
        };
    onSave(saved);
    setIsSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className={styles.body}>
        <div className={styles.formGrid}>
          {fields.map((f) => {
            const colClass = f.colSpan === 2 ? styles.colSpan2 : styles.colSpan1;
            const hasAi = f.aiClassify && ai.enabled;

            if (f.type === 'text') {
              return (
                <div key={f.key} className={`${styles.fieldGroup} ${colClass}`}>
                  <label className={styles.label} htmlFor={`df-${f.key}`}>
                    {f.label}{f.required && <span className={styles.required}> *</span>}
                  </label>
                  <input
                    id={`df-${f.key}`}
                    type="text"
                    value={form[f.key] ?? ''}
                    onChange={(e) => set(f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className={`${styles.input} ${errors[f.key] ? styles.inputError : ''}`}
                    maxLength={f.maxLength}
                    autoFocus={f.autoFocusOnCreate && !isEdit}
                  />
                  {errors[f.key] && <span className={styles.errorMsg}>{errors[f.key]}</span>}
                </div>
              );
            }

            if (f.type === 'textarea') {
              return (
                <div key={f.key} className={`${styles.fieldGroup} ${colClass}`}>
                  <div className={styles.descHeader}>
                    <label className={styles.label} htmlFor={`df-${f.key}`}>
                      {f.label}{f.required && <span className={styles.required}> *</span>}
                    </label>
                    {hasAi && (
                      <Button type="button" variant="outline" size="sm" isLoading={isClassifying} onClick={handleClassify} className={styles.aiBtn}>
                        {!isClassifying && (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ marginRight: 4 }}>
                            <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
                          </svg>
                        )}
                        {isClassifying ? ai.loadingLabel : ai.buttonLabel}
                      </Button>
                    )}
                  </div>
                  <textarea
                    id={`df-${f.key}`}
                    rows={f.rows ?? 4}
                    value={form[f.key] ?? ''}
                    onChange={(e) => set(f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className={`${styles.textarea} ${errors[f.key] ? styles.inputError : ''}`}
                  />
                  {errors[f.key] && <span className={styles.errorMsg}>{errors[f.key]}</span>}
                  {hasAi && aiSuggestion && (
                    <div className={styles.aiSuggestion}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
                      <span>AI suggested: <strong>{aiSuggestion.severity}</strong> severity · <strong>{aiSuggestion.category}</strong> category</span>
                    </div>
                  )}
                </div>
              );
            }

            if (f.type === 'select') {
              const opts = (config.options[f.optionsKey!] ?? []).map((o) => ({ value: o.value, label: o.label }));
              return (
                <div key={f.key} className={`${styles.fieldGroup} ${colClass}`}>
                  <SelectField
                    id={`df-${f.key}`}
                    label={f.label}
                    value={form[f.key] ?? (f.default ?? '')}
                    onChange={(v) => set(f.key, v)}
                    options={opts}
                    required={f.required}
                  />
                  {errors[f.key] && <span className={styles.errorMsg}>{errors[f.key]}</span>}
                </div>
              );
            }

            return null;
          })}
        </div>
      </div>

      <div className={styles.footer}>
        <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>
          {actions.cancel?.label ?? 'Cancel'}
        </Button>
        <Button type="submit" variant="primary" isLoading={isSaving}>
          {isEdit ? (actions.save?.label ?? 'Save Changes') : (actions.create?.label ?? 'Create Defect')}
        </Button>
      </div>
    </form>
  );
}
