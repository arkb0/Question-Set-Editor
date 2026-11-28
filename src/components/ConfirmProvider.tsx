import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Modal } from "./Modal";

export interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}

type Confirm = (opts: ConfirmOptions) => Promise<boolean>;

const Ctx = createContext<Confirm | null>(null);

export function useConfirm(): Confirm {
  const c = useContext(Ctx);
  if (!c) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return c;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback<Confirm>((o) => {
    resolver.current?.(false);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setOpts(o);
    });
  }, []);

  const settle = useCallback((v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  }, []);

  const value = useMemo(() => confirm, [confirm]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {opts && (
        <Modal
          title={opts.title}
          onClose={() => settle(false)}
          initialFocus="[data-cancel]"
          footer={
            <>
              <button type="button" data-cancel className="btn" onClick={() => settle(false)}>
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${opts.danger ? "btn-danger-solid" : "btn-primary"}`}
                onClick={() => settle(true)}
              >
                {opts.confirmLabel ?? "Confirm"}
              </button>
            </>
          }
        >
          {opts.message}
        </Modal>
      )}
    </Ctx.Provider>
  );
}
