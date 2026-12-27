import { useEffect, useRef, useId } from "react";
import { useSelector } from "react-redux";

export default function Dialog({ title, children, onClose }) {
  const error = useSelector((state) => state.connection?.error);
  const ref = useRef(null);
  const headingId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      className="ws-dialog"
      ref={ref}
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="ws-panel">
        <div className="ws-heading">
          <h2 id={headingId}>{title}</h2>
          <button
            className="ws-button ws-button--secondary"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>
        {error && (
          <p role="alert" className="ws-error">
            {error}
          </p>
        )}
        {children}
      </div>
    </dialog>
  );
}
