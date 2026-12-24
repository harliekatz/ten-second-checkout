/** One small way in for a cart screenshot, the same everywhere. It opens the file chooser and nothing else, so changing your mind leaves the page as it was. */
import { UploadSimple } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { useEffect, useState } from 'react';
import { openFilePicker, addPicture, useDraft } from '@/cart/draft';

/** `store`: the page already knows whose cart it is. `quiet`: a line of text, under the search. */
export function ScreenshotUpload({ store, quiet }: { store?: string; quiet?: boolean }) {
  const { notAPicture } = useDraft();
  /** Two of these can be on the page, so only the one that was used shows the error. */
  const [used, setUsed] = useState(false);
  // Pasting a picture anywhere on a store's page does the same thing.
  useEffect(() => {
    if (!store) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = e.clipboardData?.files[0];
      if (!file) return;
      setUsed(true);
      addPicture(file, store);
    };
    addEventListener('paste', onPaste);
    return () => removeEventListener('paste', onPaste);
  }, [store]);
  const icon = <UploadSimple size={quiet ? 18 : 19} weight="bold" aria-hidden="true" />;
  const press = () => {
    setUsed(true);
    openFilePicker(store);
  };
  return (
    <div className="up" data-quiet={quiet || undefined}>
      <button type="button" className={quiet ? 'up-t' : 'btn line'} onClick={press}>
        {icon}
        <span>
          {quiet ? (
            <>
              <u>Upload a screenshot</u> for personalized codes
            </>
          ) : (
            'Upload screenshot for personalized codes'
          )}
        </span>
      </button>
      {used && notAPicture && (
        <p className="err" role="alert">
          That file isn’t a picture. Try a PNG or JPG.
        </p>
      )}
    </div>
  );
}
