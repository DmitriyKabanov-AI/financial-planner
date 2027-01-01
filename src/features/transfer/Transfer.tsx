import { useState } from "react"
import { Download, FileJson, FileSpreadsheet, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/display"
import { asCSV, asJSON, download, parsePlan } from "@/core/transfer"
import { emptyPlan } from "@/core/model"
import { notify, openModal, savePlan, usePlan } from "@/store"

export function Recovery() {
  const recovery = usePlan((s) => s.recovery)
  if (!recovery) return null
  return (
    <div className="recovery" role="alert">
      Не удалось прочитать сохранённый план. Данные не перезаписаны. Восстановите план из JSON или
      очистите его в настройках.
      {recovery.raw !== null && (
        <Button variant="outline" size="sm" onClick={() => download(recovery.raw ?? "", "json")}>
          Скачать исходные данные
        </Button>
      )}
    </div>
  )
}
export function ImportFields({ onImported }: { onImported?: () => void }) {
  const plan = usePlan((s) => s.plan)
  const [file, setFile] = useState<File>()
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  async function load(source: File | string) {
    setError("")
    try {
      const data = parsePlan(
        typeof source === "string" ? source : await source.text(),
        plan.demo ? emptyPlan(2026) : plan,
      )
      openModal({
        type: "confirm",
        title: "Импортировать план?",
        description:
          "Данные из JSON заменят соответствующие разделы плана. Операций в новом плане — " +
          data.events.length +
          ", целей — " +
          data.goals.length +
          ".",
        action: "Импортировать",
        onConfirm: () => {
          if (savePlan(data, "Данные импортированы", true)) {
            setText("")
            onImported?.()
          }
        },
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : "Неверный формат JSON"
      setError(message)
      notify(message, true)
    }
  }
  return (
    <>
      <p className="muted">
        Подходит и файл из старой версии «Финплана». Проверим формат до сохранения.
      </p>
      <label className="field">
        <span>Файл с данными</span>
        <input
          type="file"
          accept=".json,application/json"
          className="file-field"
          onChange={(e) => {
            setFile(e.currentTarget.files?.[0])
            setError("")
          }}
        />
      </label>
      <Button disabled={!file} onClick={() => file && load(file)}>
        <Upload size={17} />
        Импорт из файла
      </Button>
      <hr />
      <label className="field">
        <span>Или вставьте JSON</span>
        <textarea
          aria-label="Или вставьте JSON"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError("")
          }}
          className="field-input"
          rows={5}
          placeholder='{ "startDate": … }'
        />
      </label>
      <Button variant="outline" disabled={!text.trim()} onClick={() => load(text)}>
        Импорт из текста
      </Button>
      {error && (
        <p role="alert" className="negative">
          {error}
        </p>
      )}
    </>
  )
}

export function Transfer() {
  const plan = usePlan((s) => s.plan)
  const rows = usePlan((s) => s.forecast.rows)
  return (
    <div className="content-grid transfer">
      <Card className="form">
        <h2>Экспорт</h2>
        <FileJson className="text-primary" size={30} />
        <h3>Финансовый план в JSON</h3>
        <p className="muted">
          Все настройки, операции, цели и изменения дней. Используйте для резервной копии и переноса на
          другое устройство.
        </p>
        <Button onClick={() => download(asJSON(plan), "json")}>
          <Download size={17} />
          Экспорт JSON
        </Button>
        <hr />
        <FileSpreadsheet className="positive" size={30} />
        <h3>Календарь в CSV</h3>
        <p className="muted">Дневные суммы, остатки и заметки для работы в таблицах.</p>
        <Button variant="outline" onClick={() => download(asCSV(rows), "csv")}>
          <Download size={17} />
          Экспорт CSV
        </Button>
      </Card>
      <Card className="form">
        <h2>Импорт JSON</h2>
        <ImportFields />
      </Card>
    </div>
  )
}
