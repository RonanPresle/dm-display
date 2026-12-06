import { useId, type InputHTMLAttributes } from "react";
import { Field, fieldClass, type FieldLabelProps } from "./Field";

export type InputProps = FieldLabelProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id"> & {
    value: string;
    onChange: (value: string) => void;
  };

export function Input({
  label,
  hideLabel,
  value,
  onChange,
  className = "",
  ...rest
}: InputProps) {
  const id = useId();
  return (
    <Field id={id} label={label} hideLabel={hideLabel}>
      <input
        {...rest}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldClass} ${className}`}
      />
    </Field>
  );
}
