import React, { useState, useCallback, useEffect, useMemo } from 'react';
import client from '../../api/api.client';
import { Modal }       from '../ui/Modal';
import { SelectField } from '../ui/SelectField';
import { useToast }    from '../../hooks/useToast';
import type { EntityScreenConfig, SchemaField } from '../../types/entity-screen.types';
import styles from './EntityFormModal.module.css';

// ─── Props ────────────────────────────────────────────────────────────────────

interface EntityFormModalProps {
  open:      boolean;
  onClose:   () => void;
  onSave:    (item: Record<string, any>) => void;
  editItem:  Record<string, any> | null;
  config:    EntityScreenConfig;
  mutating?: boolean;  // disables Save while a CRUD call is in flight
}

// ─── Build initial form state ─────────────────────────────────────────────────

function buildInitialForm(
  fields: string[],
  schema: SchemaField[],
  editItem: Record<string, any> | null,
): Record<string, string> {
  const fieldMap = new Map(schema.map((f) => [f.key, f]));
  const form: Record<string, string> = {};
  for (const key of fields) {
    const field = fieldMap.get(key);
    if (!field) continue;
    if (editItem) {
      form[key] = editItem[key] !== undefined ? String(editItem[key]) : (field.defaultValue ?? '');
    } else {
      form[key] = field.defaultValue ?? '';
    }
  }
  return form;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function EntityFormModal({ open, onClose, onSave, editItem, config, mutating = false }: EntityFormModalProps) {
  const { toast } = useToast();
  const isEdit = Boolean(editItem);

  const formFields = useMemo(
    () => config.form.fields.map((key) => config.schema.find((f) => f.key === key)).filter(Boolean) as SchemaField[],
    [config.form.fields, config.schema],
  );

  const [form,      setForm]      = useState<Record<string, string>>({});
  const [errors,    setErrors]    = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState(false);

  // Re-initialise form whenever the modal opens or editItem changes
  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(config.form.fields, config.schema, editItem));
      setErrors({});
    }
  }, [open, editItem, config.form.fields, config.schema]);

  const handleChange = useCallback((key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
  }, []);

  // ── AI classify ─────────────────────────────────────────────────────────────
  const aiConfig = config.form.ai;
  const handleAiClassify = useCallback(async () => {
    if (!aiConfig?.enabled || !aiConfig.triggerField) return;
    const description = form[aiConfig.triggerField];
    if (!description?.trim()) {
      toast({ title: 'Enter a description first', variant: 'default' });
      return;
    }
    setAiLoading(true);
    try {
      const res = await client.post('/ai/classify', { description });
      const suggestion: Record<string, string> = res.data ?? {};
      const updates: Record<string, string> = {};

      // Apply any response keys that match form field keys
      for (const fk of config.form.fields) {
        if (suggestion[fk] !== undefined) updates[fk] = String(suggestion[fk]);
      }
      // Special mapping: potentialAssignee → assignee or assignedTo
      if (suggestion.potentialAssignee) {
        for (const alias of ['assignee', 'assignedTo']) {
          if (config.form.fields.includes(alias)) {
            updates[alias] = suggestion.potentialAssignee;
          }
        }
      }

      setForm((prev) => ({ ...prev, ...updates }));
      toast({ title: aiConfig.successToast, variant: 'success' });
    } catch {
      toast({ title: aiConfig.errorToast, variant: 'destructive' });
    } finally {
      setAiLoading(false);
    }
  }, [aiConfig, form, config.form.fields, toast]);

  // ── Validate & submit ────────────────────────────────────────────────────────
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const errs: Record<string, string> = {};
      for (const field of formFields) {
        if (field.required && !form[field.key]?.trim()) {
          errs[field.key] = `${field.label} is required`;
        }
        if (field.maxLength && form[field.key]?.length > field.maxLength) {
          errs[field.key] = `Max ${field.maxLength} characters`;
        }
      }
      if (Object.keys(errs).length > 0) { setErrors(errs); return; }

      // Pass clean form data — EntityScreen is responsible for ID assignment
      const saved = editItem ? { ...editItem, ...form } : { ...form };
      onSave(saved);
    },
    [form, formFields, editItem, onSave],
  );

  const title     = isEdit ? config.form.editTitle : config.form.createTitle;
  const saveLabel = isEdit
    ? (config.form.actions?.save?.label   ?? 'Save Changes')
    : (config.form.actions?.create?.label ?? 'Create');
  const cancelLabel = config.form.actions?.cancel?.label ?? 'Cancel';

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth={600}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.grid}>
          {formFields.map((field) => {
            const val     = form[field.key] ?? '';
            const errMsg  = errors[field.key];
            const isAiTrigger = aiConfig?.enabled && field.aiClassifyTrigger;
            const colClass = field.colSpan === 2 ? styles.colFull : styles.colHalf;

            return (
              <div key={field.key} className={`${styles.fieldWrap} ${colClass}`}>
                <label htmlFor={`ef-${field.key}`} className={styles.label}>
                  {field.label}
                  {field.required && <span className={styles.required}>*</span>}
                </label>

                {field.formType === 'textarea' && (
                  <div className={styles.textareaWrap}>
                    <textarea
                      id={`ef-${field.key}`}
                      className={`${styles.textarea} ${errMsg ? styles.inputError : ''}`}
                      value={val}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      rows={field.rows ?? 3}
                      maxLength={field.maxLength}
                      autoFocus={!isEdit && field.autoFocusOnCreate && field.formType === 'textarea'}
                    />
                    {isAiTrigger && (
                      <button
                        type="button"
                        className={styles.aiBtn}
                        onClick={handleAiClassify}
                        disabled={aiLoading}
                        title={aiLoading ? aiConfig!.loadingLabel : aiConfig!.buttonLabel}
                      >
                        {aiLoading ? (
                          <span className={styles.aiSpinner} />
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <path d="M12 2a5 5 0 0 1 5 5v1a5 5 0 0 1-10 0V7a5 5 0 0 1 5-5z"/>
                            <path d="M2 12h2m16 0h2M12 20v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>
                          </svg>
                        )}
                        {aiLoading ? aiConfig!.loadingLabel : aiConfig!.buttonLabel}
                      </button>
                    )}
                  </div>
                )}

                {(field.formType === 'text' || field.formType === 'number' || field.formType === 'date') && (
                  <input
                    id={`ef-${field.key}`}
                    type={field.formType}
                    className={`${styles.input} ${errMsg ? styles.inputError : ''}`}
                    value={val}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    maxLength={field.maxLength}
                    autoFocus={!isEdit && field.autoFocusOnCreate}
                  />
                )}

                {field.formType === 'select' && field.optionsKey && (
                  <SelectField
                    id={`ef-${field.key}`}
                    value={val}
                    onChange={(v) => handleChange(field.key, v)}
                    options={config.options[field.optionsKey] ?? []}
                    required={field.required}
                  />
                )}

                {errMsg && <span className={styles.errMsg}>{errMsg}</span>}
              </div>
            );
          })}
        </div>

        <div className={styles.footer}>
          <button type="button" className={styles.btnCancel} onClick={onClose}>
            {cancelLabel}
          </button>
          <button type="submit" className={styles.btnSave} disabled={mutating || aiLoading}>
            {mutating ? 'Saving…' : saveLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
