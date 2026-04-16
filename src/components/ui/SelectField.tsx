import React from 'react';
import styles from './SelectField.module.css';

interface SelectOption { value: string; label: string; }

interface SelectFieldProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  required?: boolean;
}

export function SelectField({ id, label, value, onChange, options, required }: SelectFieldProps) {
  return (
    <div className={styles.wrapper}>
      {label && <label htmlFor={id} className={styles.label}>{label}</label>}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={styles.select}
        required={required}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
