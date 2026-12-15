import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useToast, type ToastTone } from '../../context/ToastContext';

const TONE_STYLES: Record<ToastTone, string> = {
  info: 'border-sonar/40 bg-trench/95 text-mist',
  success: 'border-victory/50 bg-trench/95 text-mist',
  warning: 'border-brass/50 bg-trench/95 text-brass-light',
  danger: 'border-flare/50 bg-trench/95 text-mist',
};

function ToneIcon({ tone }: { tone: ToastTone }) {
  if (tone === 'success') return <CheckCircle2 className="w-4 h-4 text-victory shrink-0" />;
  if (tone === 'warning') return <AlertTriangle className="w-4 h-4 text-brass-light shrink-0" />;
  if (tone === 'danger') return <ShieldAlert className="w-4 h-4 text-flare shrink-0" />;
  return <Info className="w-4 h-4 text-sonar shrink-0" />;
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  return (
    <div className="fixed top-20 right-4 z-[70] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.96 }}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl ${TONE_STYLES[toast.tone]}`}
          >
            <ToneIcon tone={toast.tone} />
            <p className="text-xs font-medium leading-relaxed flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-muted hover:text-mist cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
