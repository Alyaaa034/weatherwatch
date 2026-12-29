export default function ConfirmDialog({ open, title, message, danger, onConfirm, onCancel }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="glass-card rounded-3xl p-6 max-w-sm w-full flex flex-col gap-4"
      >
        <h3 className="text-lg font-display font-semibold text-[#0F1E3D]">{title}</h3>
        <p className="text-sm text-[#3D4F70]">{message}</p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl glass-card-subtle text-sm font-semibold text-[#0F1E3D] hover:bg-[#E0EEFF] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer ${
              danger ? "bg-[#B91C1C] hover:bg-[#991B1B]" : "bg-[#175CD3] hover:opacity-90"
            }`}
          >
            Ya
          </button>
        </div>
      </div>
    </div>
  );
}
