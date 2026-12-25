import { useEffect, useState, type ReactNode } from 'react';

export const STAYS_HERE = 'Read on this device. It isn’t sent anywhere.';

/** Their own picture, shown to them and nobody else. */
export function OwnPicture({ file }: { file: File }) {
  const [url, setUrl] = useState<string>();
  const [unsupported, setUnsupported] = useState(false);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    setUnsupported(false);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return (
    <figure>
      {unsupported ? (
        <p>This browser can’t show that picture. You can still add the numbers.</p>
      ) : (
        url && <img src={url} alt="Your screenshot" onError={() => setUnsupported(true)} />
      )}
      <figcaption>{STAYS_HERE}</figcaption>
    </figure>
  );
}

/** A question, with their picture beside it if there is one. */
export const BesidePicture = ({ picture, children }: { picture?: File; children: ReactNode }) =>
  picture ? (
    <div className="check">
      <OwnPicture file={picture} />
      <div>{children}</div>
    </div>
  ) : (
    children
  );
