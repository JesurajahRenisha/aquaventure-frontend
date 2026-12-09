import { useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { uploadImage } from '../../api/uploadApi'
import { errorMessage, imageUrl } from '../../utils/format'
import { phoneInputProps, withPhoneSanitizer } from '../../utils/phone'

export function Field({ label, optional, error, hint, className = '', children }) {
  return (
    <div className={`field${error ? ' invalid' : ''} ${className}`}>
      {label && <label>{label}{optional && <span className="opt"> (optional)</span>}</label>}
      {children}
      {error ? <span className="err">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  )
}

export const Input = (props) => <input className="input" {...props} />
/** Contact-number input: digits only, at most 10. Looks exactly like Input. */
export const PhoneInput = ({ onChange, ...props }) => <Input {...phoneInputProps} {...props} onChange={withPhoneSanitizer(onChange)} />
export const Textarea = (props) => <textarea className="textarea" {...props} />

/** options: [{ value, label }] or strings */
export function Select({ options, placeholder, ...props }) {
  return (
    <select className="select" {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

/** Toggle-chip multi select. value: array */
export function ChipSelect({ options, value = [], onChange }) {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
  return (
    <div className="check-chips">
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value
        const l = typeof o === 'string' ? o : o.label
        return <button type="button" key={v} className={value.includes(v) ? 'on' : ''} onClick={() => toggle(v)}>{l}</button>
      })}
    </div>
  )
}

/** Free-text tags with suggestions (languages, certifications). */
export function TagInput({ value = [], onChange, suggestions = [], placeholder = 'Type and press Enter' }) {
  const [text, setText] = useState('')
  const add = (t) => {
    const v = t.trim()
    if (v && !value.includes(v)) onChange([...value, v])
    setText('')
  }
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="chips">
        {value.map((v) => (
          <span className="chip blue" key={v}>{v}
            <X size={12} style={{ cursor: 'pointer' }} onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`} />
          </span>
        ))}
      </div>
      <input className="input" value={text} placeholder={placeholder} list={suggestions.length ? 'tag-suggestions' : undefined}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(text) } }}
        onBlur={() => text && add(text)} />
      {suggestions.length > 0 && (
        <>
          <datalist id="tag-suggestions">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
          <div className="check-chips">
            {suggestions.filter((s) => !value.includes(s)).map((s) => (
              <button type="button" key={s} onClick={() => add(s)}>+ {s}</button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** Uploads through POST /api/uploads/image and returns the URL via onChange. */
export function ImageUpload({ value, onChange, category, shape = 'rect', height = 140 }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const pick = async (file) => {
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Please choose a JPG or PNG image')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Images must be smaller than 10 MB')
      return
    }
    setBusy(true)
    setError(null)
    try {
      onChange(await uploadImage(file, category))
    } catch (e) {
      setError(errorMessage(e, 'Upload failed'))
    } finally {
      setBusy(false)
    }
  }
  const round = shape === 'circle'
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div onClick={() => ref.current?.click()} role="button" tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && ref.current?.click()}
        style={{ position: 'relative', width: round ? height : '100%', height, borderRadius: round ? '50%' : 12, cursor: 'pointer',
          border: '1px dashed #b9c8de', background: '#f8fafd', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
        {value ? <img src={imageUrl(value)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (
          <span className="muted row" style={{ gap: 6 }}><ImagePlus size={18} /> Upload image</span>
        )}
        {busy && <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.7)' }}>
          <Loader2 className="spin" size={22} /></span>}
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="row small">
        {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>Remove</button>}
        <span className="muted">JPG or PNG, up to 10 MB</span>
      </div>
      {error && <span className="err small" style={{ color: 'var(--av-red)' }}>{error}</span>}
    </div>
  )
}
