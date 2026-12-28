import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
export default function ConfirmDelete({
  name,
  detail,
  close,
  remove,
}: {
  name: string;
  detail: string;
  close: () => void;
  remove: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="deleteTitle"
      aria-describedby="deleteDetail"
      className="frameModal confirmDelete card"
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) close();
      }}
    >
      <div className="form">
        <div className="deleteIcon">
          <Trash2 />
        </div>
        <h2 id="deleteTitle">Silmek istediğinize emin misiniz?</h2>
        <div id="deleteDetail">
          <strong>{name}</strong>
          <p>{detail}</p>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="frameButtons">
          <button className="secondary" disabled={pending} onClick={close}>
            Hayır
          </button>
          <button
            className="primary confirmYes"
            disabled={pending}
            onClick={async () => {
              if (pending) return;
              setPending(true);
              try {
                await remove();
                close();
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "İşlem tamamlanamadı.",
                );
                setPending(false);
              }
            }}
          >
            {pending ? "Siliniyor…" : "Evet"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
