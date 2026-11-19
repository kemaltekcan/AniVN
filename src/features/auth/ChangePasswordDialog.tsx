import { useEffect, useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { PASSWORD_RESET_COOLDOWN_MINUTES, maskEmail } from "../../domain/passwordReset";
import { fetchOwnEmail, requestPasswordReset } from "./authService";

type Props = { onClose: () => void };

type Stage = { name: "confirm" } | { name: "sent" } | { name: "failed"; message: string };

// Menüden şifre değiştirme: kişinin kendi e-postasına şifre yenileme bağlantısı gönderilir.
export function ChangePasswordDialog({ onClose }: Props) {
  const [email, setEmail] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>({ name: "confirm" });
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    fetchOwnEmail().then((ownEmail) => {
      if (isCancelled) return;
      setEmail(ownEmail);
      setIsLoaded(true);
    });
    return () => { isCancelled = true; };
  }, []);

  async function handleSend() {
    if (isSending || email === null) return;
    setIsSending(true);
    const sendError = await requestPasswordReset(email);
    setIsSending(false);
    setStage(sendError ? { name: "failed", message: sendError } : { name: "sent" });
  }

  if (!isLoaded) return <ModalFrame label="Şifreyi değiştir" onClose={onClose}><p className="muted">Yükleniyor…</p></ModalFrame>;

  if (email === null) {
    return (
      <ModalFrame label="Şifreyi değiştir" onClose={onClose}>
        <p className="dialog__message">E-posta adresin bulunamadı. Çıkış yapıp “Şifremi unuttum” ile devam edebilirsin.</p>
        <button type="button" className="btn btn--wide" onClick={onClose} autoFocus>Kapat</button>
      </ModalFrame>
    );
  }

  if (stage.name === "sent") {
    return (
      <ModalFrame label="Bağlantı gönderildi" onClose={onClose}>
        <p className="dialog__message">Bağlantı {maskEmail(email)} adresine gönderildi.</p>
        <p className="muted">Bağlantıya basıp yeni şifreni belirle. Gelmediyse spam klasörünü kontrol et; {PASSWORD_RESET_COOLDOWN_MINUTES} dakika sonra tekrar isteyebilirsin.</p>
        <button type="button" className="btn btn--wide" onClick={onClose} autoFocus>Kapat</button>
      </ModalFrame>
    );
  }

  if (stage.name === "failed") {
    return (
      <ModalFrame label="Bağlantı gönderilemedi" onClose={onClose}>
        <p role="alert" className="dialog__message">{stage.message}</p>
        <button type="button" className="btn btn--wide" onClick={onClose} autoFocus>Kapat</button>
      </ModalFrame>
    );
  }

  return (
    <ConfirmDialog
      message="Şifre yenileme bağlantısı gönderilsin mi?"
      detail={`Bağlantı ${maskEmail(email)} adresine gönderilecek. Bağlantıya basınca yeni şifreni belirleyeceksin.`}
      cancelLabel="Vazgeçtim"
      confirmLabel="Evet, gönder"
      onCancel={onClose}
      onConfirm={handleSend}
    />
  );
}
