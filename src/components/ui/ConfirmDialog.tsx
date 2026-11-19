import { ModalFrame } from "./ModalFrame";

type Props = {
  message: string;
  detail?: string;
  cancelLabel: string; // kırmızı buton
  confirmLabel: string; // yeşil buton
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({ message, detail, cancelLabel, confirmLabel, onCancel, onConfirm }: Props) {
  return (
    <ModalFrame label={message} onClose={onCancel}>
      <p className="dialog__message">{message}</p>
      {detail && <p className="muted">{detail}</p>}
      <div className="dialog__actions">
        <button type="button" className="btn btn--danger" onClick={onCancel} autoFocus>{cancelLabel}</button>
        <button type="button" className="btn btn--success" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </ModalFrame>
  );
}
