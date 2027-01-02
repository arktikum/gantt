import type { FormEvent } from 'react'

import {
  Button,
  Checkbox,
  FormLayout,
  FormRow,
  Input,
  Select,
  Switcher,
  SwitcherItem,
  Textarea,
} from '@arktikum/components-react'
import { useId, useState } from 'react'

import type { PropertyDraft, PropertyKind } from './propertyDraft.ts'

import styles from './PropertiesDialog.module.css'
import { KIND_NAMES } from './propertyDraft.ts'

interface PropertyFormProps {
  initialDraft: PropertyDraft
  /** The types to choose from */
  kinds: readonly PropertyKind[]
  onSave: (draft: PropertyDraft) => void
  onCancel: () => void
}

export function PropertyForm({ initialDraft, kinds, onSave, onCancel }: PropertyFormProps) {
  const id = useId()
  const [draft, setDraft] = useState(initialDraft)
  const [currencies] = useState(getCurrencies)

  const change = (changes: Partial<PropertyDraft>) => setDraft((current) => ({ ...current, ...changes }))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSave(draft)
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
    >
      <FormLayout>
        <FormRow
          label="Name"
          htmlFor={`${id}-name`}
        >
          <Input
            id={`${id}-name`}
            autoFocus
            required
            pattern=".*\S.*"
            value={draft.name}
            onChange={(e) => change({ name: e.target.value })}
          />
        </FormRow>
        <FormRow label="Type">
          {kinds.length > 1 ? (
            <Switcher
              className={styles.type}
              aria-label="Type"
              size="small"
              value={draft.kind}
              onValueChange={(kind) => change({ kind: kind as PropertyKind })}
            >
              {kinds.map((kind) => (
                <SwitcherItem
                  key={kind}
                  value={kind}
                >
                  {KIND_NAMES[kind]}
                </SwitcherItem>
              ))}
            </Switcher>
          ) : (
            KIND_NAMES[draft.kind]
          )}
        </FormRow>
        {draft.kind === 'enum' && (
          <FormRow
            label="Options"
            htmlFor={`${id}-options`}
          >
            <Textarea
              id={`${id}-options`}
              className={styles.options}
              required
              placeholder="One in each line"
              value={draft.options}
              onChange={(e) => change({ options: e.target.value })}
            />
          </FormRow>
        )}
        {draft.kind === 'money' && (
          <FormRow
            label="Currency"
            htmlFor={`${id}-currency`}
          >
            <Select
              id={`${id}-currency`}
              width="fullWidth"
              value={draft.currency}
              onChange={(e) => change({ currency: e.target.value })}
            >
              {currencies.map(({ code, name }) => (
                <option
                  key={code}
                  value={code}
                >
                  {code} – {name}
                </option>
              ))}
            </Select>
          </FormRow>
        )}
        {(draft.kind === 'number' || draft.kind === 'money') && (
          <FormRow label="Groups">
            <Checkbox
              checked={draft.hasSum}
              onChange={(e) => change({ hasSum: e.target.checked })}
            >
              Show the sum of their tasks
            </Checkbox>
          </FormRow>
        )}
      </FormLayout>
      <div className={styles.footer}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          variant="primary"
          type="submit"
        >
          Save
        </Button>
      </div>
    </form>
  )
}

function getCurrencies() {
  const names = new Intl.DisplayNames(undefined, { type: 'currency' })
  return Intl.supportedValuesOf('currency').map((code) => ({ code, name: names.of(code) }))
}
