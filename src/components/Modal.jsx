import { useEffect, useRef } from 'react';

const Modal = ({ title, onClose, className = '', hideTitle = false, children }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="modal-body">
        {!hideTitle && <h3>{title}</h3>}
        {children}
      </div>
    </dialog>
  );
};

export default Modal;
