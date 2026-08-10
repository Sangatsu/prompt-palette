import { useState } from 'react'
import { Modal } from '../../components/ui/Modal'
import type { PromptItem } from '../../types/prompt'

type Props = {
  items: PromptItem[]
  promptText: string
  onRemove: (id: string) => void
  onMove: (id: string, direction: 'up' | 'down') => void
  onClear: () => void
  onClose: () => void
}

export const PromptEditor = ({ items, promptText, onRemove, onMove, onClear, onClose }: Props) => {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [isClearConfirmationOpen, setIsClearConfirmationOpen] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText)
      setCopyStatus('success')
    } catch {
      setCopyStatus('error')
    }
  }

  const handleClear = () => {
    onClear()
    setIsClearConfirmationOpen(false)
  }

  return (
    <Modal title="現在のプロンプト" eyebrow="PROMPT EDITOR" onClose={onClose} wide>
      <div className="prompt-editor">
        <section className="prompt-preview-box" aria-label="プロンプト全文">
          <p>{promptText || '英語候補はまだ選択されていません'}</p>
          <span>{items.length} phrases</span>
        </section>

        {copyStatus === 'success' && <p className="copy-feedback success" role="status">✓ コピーしました</p>}
        {copyStatus === 'error' && <p className="copy-feedback error" role="alert">コピーできませんでした</p>}

        <div className="prompt-editor-heading">
          <div><strong>選択した表現</strong><span>上下ボタンで順番を変更できます</span></div>
          <button className="danger-text" type="button" onClick={() => setIsClearConfirmationOpen(true)} disabled={items.length === 0}>全削除</button>
        </div>

        {isClearConfirmationOpen && (
          <div className="clear-confirmation" role="alertdialog" aria-label="プロンプトを全削除">
            <p><strong>すべて削除しますか？</strong><span>この操作は取り消せません。</span></p>
            <div>
              <button type="button" onClick={() => setIsClearConfirmationOpen(false)}>やめる</button>
              <button className="danger-confirm-button" type="button" onClick={handleClear}>すべて削除</button>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="prompt-items-empty">
            <span aria-hidden="true">✦</span>
            <p>辞書から英語候補を追加してください。</p>
          </div>
        ) : (
          <ol className="prompt-item-list">
            {items.map((item, index) => (
              <li className="prompt-item-row" key={item.id}>
                <span className="prompt-item-number">{String(index + 1).padStart(2, '0')}</span>
                <div className="prompt-item-copy">
                  <strong>{item.english}</strong>
                  <small>{item.japanese}</small>
                </div>
                <div className="prompt-order-actions">
                  <button type="button" onClick={() => onMove(item.id, 'up')} disabled={index === 0} aria-label={`${item.english}を上へ移動`}>↑</button>
                  <button type="button" onClick={() => onMove(item.id, 'down')} disabled={index === items.length - 1} aria-label={`${item.english}を下へ移動`}>↓</button>
                  <button className="danger-text" type="button" onClick={() => onRemove(item.id)} aria-label={`${item.english}を削除`}>×</button>
                </div>
              </li>
            ))}
          </ol>
        )}

        <footer className="prompt-editor-actions">
          <button className="secondary-button" type="button" onClick={onClose}>閉じる</button>
          <button className="primary-button" type="button" onClick={() => void handleCopy()} disabled={items.length === 0}>
            {copyStatus === 'success' ? '✓ コピー済み' : '全文をコピー'}
          </button>
        </footer>
      </div>
    </Modal>
  )
}
