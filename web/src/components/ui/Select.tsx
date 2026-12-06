import { useId, type SelectHTMLAttributes } from "react";
import { Field, fieldClass, type FieldLabelProps } from "./Field";

export type SelectOption = { value: string; label: string };

export type SelectProps = FieldLabelProps &
  Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    "value" | "onChange" | "id" | "children" | "multiple"
  > & {
    value: string;
    options: readonly SelectOption[];
    onChange: (value: string) => void;
  };

export function Select({
  label,
  hideLabel,
  value,
  options,
  onChange,
  className = "",
  ...rest
}: SelectProps) {
  const id = useId();
  return (
    <Field id={id} label={label} hideLabel={hideLabel}>
      <select
        {...rest}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldClass} ${className}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
