import type { GanttController, TaskStore } from '@arktikum/gantt-core'
import type { PrintOptions, PrintPageOptions, PrintPaper } from '@arktikum/gantt-react'

import { Button, Dialog, FormLayout, FormRow, Input, Select, Switcher, SwitcherItem } from '@arktikum/components-react'
import { countPrintPages, printGantt } from '@arktikum/gantt-react'
import { useState } from 'react'

import styles from './PrintButton.module.css'

const PAPERS: readonly PrintPaper[] = ['A4', 'A3', 'A1', 'Letter']
const MS_PER_DAY = 24 * 60 * 60 * 1000

interface PrintButtonProps {
  controller: GanttController
  taskStore: TaskStore
  /** What is shown on the screen */
  options: PrintOptions
}

export function PrintButton(props: PrintButtonProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button
        title="Print the plan or save it as a PDF"
        onClick={() => setIsOpen(true)}
      >
        Print
      </Button>
      {isOpen && (
        <PrintDialog
          {...props}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}

function PrintDialog({ controller, taskStore, options, onClose }: PrintButtonProps & { onClose: () => void }) {
  const [page, setPage] = useState<Required<PrintPageOptions>>({ paper: 'A4', orientation: 'landscape' })
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const pageCount = countPrintPages(controller, taskStore, page)
  const hasWrongDates = from !== '' && to !== '' && from > to

  const handlePrint = () => {
    onClose()
    void printGantt(controller, taskStore, {
      ...options,
      ...page,
      startDate: from ? new Date(from) : undefined,
      // The end is exclusive
      endDate: to ? new Date(new Date(to).getTime() + MS_PER_DAY) : undefined,
    })
  }

  return (
    <Dialog
      className={styles.dialog}
      title="Print"
      onClose={onClose}
    >
      <FormLayout>
        <FormRow
          label="Paper"
          htmlFor="print-paper"
        >
          <Select
            id="print-paper"
            width="fullWidth"
            value={page.paper}
            onChange={(e) => setPage({ ...page, paper: e.target.value as PrintPaper })}
          >
            {PAPERS.map((paper) => (
              <option key={paper}>{paper}</option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Orientation">
          <Switcher
            aria-label="Orientation"
            size="small"
            value={page.orientation}
            onValueChange={(value) => setPage({ ...page, orientation: value as 'landscape' | 'portrait' })}
          >
            <SwitcherItem value="landscape">Landscape</SwitcherItem>
            <SwitcherItem value="portrait">Portrait</SwitcherItem>
          </Switcher>
        </FormRow>
        <FormRow
          label="From"
          htmlFor="print-from"
        >
          <Input
            id="print-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </FormRow>
        <FormRow
          label="To"
          htmlFor="print-to"
        >
          <Input
            id="print-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </FormRow>
      </FormLayout>
      <div className={styles.footer}>
        <span className={styles.pages}>{pageCount === 1 ? '1 page' : `${pageCount} pages`}</span>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          disabled={pageCount === 0 || hasWrongDates}
          onClick={handlePrint}
        >
          Print
        </Button>
      </div>
    </Dialog>
  )
}
