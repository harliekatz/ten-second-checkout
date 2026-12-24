import { useEffect, useState } from 'react';

/** Their own picture, shown to them and nobody else. */
export function OwnScreenshot({ file }: { file: File }) {
  const [url, setUrl] = useState<string>();
  const [unreadable, setUnreadable] = useState(false);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    setUnreadable(false);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return (
    <figure>
      {unreadable ? (
        <p>This browser can’t show that picture. You can still add the numbers.</p>
      ) : (
        url && <img src={url} alt="Your screenshot" onError={() => setUnreadable(true)} />
      )}
      <figcaption>This stays in your browser. It isn’t read automatically yet.</figcaption>
    </figure>
  );
}
