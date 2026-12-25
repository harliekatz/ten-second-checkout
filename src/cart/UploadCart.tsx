/**
 * The ways to show us a cart: share its tab, or upload a screenshot. Entering it by hand is offered when a picture didn't work, and on a phone, which can't share a tab.
 * The same menu opens on a store's page and on the homepage. The homepage doesn't know the store yet, so entering it by hand asks that first.
 */
import type { Icon } from '@phosphor-icons/react';
import { ImageSquare } from '@phosphor-icons/react/dist/csr/ImageSquare';
import { MonitorArrowUp } from '@phosphor-icons/react/dist/csr/MonitorArrowUp';
import { PencilSimple } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { StoreLogo } from '@/components/StoreLogo';
import { MAIN_STORES } from '@/data/stores';
import { navigate, routes } from '@/lib/router';
import { canCaptureTab, captureTab, resetCapture, useCaptureStatus } from './captureTab';
import { NOT_A_PICTURE, addPicture, openFilePicker, setDraft, useDraft } from './draft';

function useErrorMessage() {
  const { notAPicture } = useDraft();
  const status = useCaptureStatus();
  if (notAPicture) return NOT_A_PICTURE;
  if (status === 'blocked')
    return 'Your computer blocked sharing. Allow screen recording for this browser, or upload a screenshot.';
  if (status === 'empty')
    return 'No picture came through. Open the tab with your cart once, then try again.';
  return null;
}

const Option = ({
  icon: Icon,
  waiting,
  onClick,
  children,
}: {
  icon: Icon;
  waiting?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    className="upload-option"
    aria-disabled={waiting || undefined}
    onClick={onClick}
  >
    <Icon size={22} weight="bold" aria-hidden="true" />
    {children}
  </button>
);

/** The store's own page, with its question already open. */
const enterByHandAt = (domain: string) => {
  resetCapture();
  setDraft({ store: domain });
  navigate(routes.store(domain));
};

export function UploadCart({
  store,
  open,
  onOpen,
  onClose,
  className,
  children,
}: {
  /** Left out on the homepage. */
  store?: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  className: string;
  children: ReactNode;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [choosingStore, setChoosingStore] = useState(false);
  const waiting = useCaptureStatus() === 'choosing';
  const error = useErrorMessage();
  const close = () => {
    setChoosingStore(false);
    resetCapture();
    onClose();
  };

  // Pasting a picture anywhere on the page does the same as uploading it.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = e.clipboardData?.files[0];
      if (file) addPicture(file, store);
    };
    addEventListener('paste', onPaste);
    return () => removeEventListener('paste', onPaste);
  }, [store]);

  useEffect(() => {
    if (open)
      box.current
        ?.querySelector<HTMLElement>('.upload-menu button')
        ?.focus({ preventScroll: true });
  }, [open, choosingStore]);

  useEffect(() => {
    if (!open || waiting) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    // Safari doesn't focus a pressed button, so Escape is heard anywhere on the page.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      close();
      setTimeout(() => box.current?.querySelector<HTMLElement>('.upload-button')?.focus());
    };
    addEventListener('pointerdown', onPointerDown);
    addEventListener('keydown', onKeyDown);
    return () => {
      removeEventListener('pointerdown', onPointerDown);
      removeEventListener('keydown', onKeyDown);
    };
  });

  return (
    <div className="upload" ref={box}>
      <button
        type="button"
        className={`${className} upload-button`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={open ? close : onOpen}
      >
        {children}
      </button>
      {open && (
        <div className="upload-menu" id={id} role="group" aria-label="Upload your cart">
          {choosingStore ? (
            <>
              <p className="upload-title">Which store?</p>
              <StoreChoice onChoose={enterByHandAt} />
            </>
          ) : (
            <>
              {error && (
                <p className="err" role="alert">
                  {error}
                </p>
              )}
              {canCaptureTab && (
                <Option
                  icon={MonitorArrowUp}
                  waiting={waiting}
                  onClick={() => void captureTab(store)}
                >
                  {waiting ? 'Waiting for your browser' : 'Screen share tab'}
                </Option>
              )}
              <Option icon={ImageSquare} onClick={() => openFilePicker(store)}>
                Upload a screenshot
              </Option>
              {!store && (!canCaptureTab || error) && (
                <Option icon={PencilSimple} onClick={() => setChoosingStore(true)}>
                  Enter it manually
                </Option>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

const StoreChoice = ({ onChoose }: { onChoose: (domain: string) => void }) => (
  <ul className="upload-stores">
    {MAIN_STORES.map(({ domain, name }) => (
      <li key={domain}>
        <button type="button" onClick={() => onChoose(domain)}>
          <StoreLogo name={name} domain={domain} scale={0.7} />
        </button>
      </li>
    ))}
  </ul>
);

/** For a page that doesn't know the store. */
export function UploadAnyCart({ className, children }: { className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <UploadCart
      className={className}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
    >
      {children}
    </UploadCart>
  );
}
