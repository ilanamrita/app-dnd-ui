import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

interface NewPasswordFieldProps {
  id: string
  name: string
  label: string
  fieldClass: string
  description?: string
  invalid?: boolean
  onChange: () => void
}

export function NewPasswordField({ id, name, label, fieldClass, description, invalid, onChange }: NewPasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <>
      <label className="text-sm font-medium" htmlFor={id}>{label}</label>
      <div className="relative">
        <input className={fieldClass + ' pr-14'} id={id} name={name} type={visible ? 'text' : 'password'}
          autoComplete="new-password" aria-describedby={description} aria-invalid={invalid || undefined}
          minLength={15} maxLength={1024} onChange={onChange} required />
        <button className="absolute right-1 bottom-1 grid size-10 cursor-pointer place-items-center rounded-sm text-gold-light hover:text-ivory"
          type="button" aria-controls={id} aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}
          onClick={() => setVisible(!visible)}>
          <Icon size={19} aria-hidden="true" />
        </button>
      </div>
    </>
  )
}
