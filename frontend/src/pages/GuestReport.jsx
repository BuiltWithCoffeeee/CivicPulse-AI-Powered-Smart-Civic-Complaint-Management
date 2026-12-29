import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Copy, UserRoundPlus } from 'lucide-react';
import { Notice, SuccessMark } from '../components';
import { PageHero } from '../components/CivicUI';
import { ReportFormSkeleton } from '../components/Loading';
import { api } from '../services/api';
import ReportForm from './ReportForm';

function Receipt({ receipt, onTrack, onHome }) {
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function copy(value, label) {
    setError('');
    setNotice('');

    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied.`);
    } catch {
      setError(`Select and copy the ${label.toLowerCase()} shown below.`);
    }
  }

  return <section className="card form-card receipt-card">
    <span className="section-icon">
      <SuccessMark size={23} />
    </span>

    <h1>Complaint submitted successfully.</h1>

    {receipt.linked && (
      <p>
        This report was linked to an existing complaint.
        Use your tracking number to follow its progress.
      </p>
    )}

    <div className="receipt-field">
      <strong>Your tracking number</strong>
      <code>{receipt.tracking_code}</code>

      <button
        type="button"
        className="button secondary"
        onClick={() => copy(receipt.tracking_code, 'Tracking number')}
      >
        <Copy size={16} /> Copy tracking number
      </button>
    </div>

    <div className="receipt-field receipt-key">
      <strong>Your private confirmation key</strong>

      <p className="muted">
        Save this key now. You’ll need it to view repair photos
        and confirm or reopen the complaint. This is the only
        time it’s displayed.
      </p>

      <code>{receipt.confirmation_key}</code>

      <button
        type="button"
        className="button secondary"
        onClick={() => copy(receipt.confirmation_key, 'Confirmation key')}
      >
        <Copy size={16} /> Copy confirmation key
      </button>
    </div>

    <Notice>{error}</Notice>
    <Notice good>{notice}</Notice>

    <div className="public-actions">
      <button
        className="button primary"
        type="button"
        onClick={onTrack}
      >
        Track complaint <ArrowRight size={17} />
      </button>

      <button
        className="button secondary"
        type="button"
        onClick={onHome}
      >
        Return to home
      </button>
    </div>
  </section>;
}

export default function GuestReport({
  receipt,
  onCreated,
  onTrack,
  onHome
}) {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (receipt) return undefined;

    const controller = new AbortController();

    api('/guest/catalog', {
      signal: controller.signal
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setCatalog(result);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError') {
          setError(
            err.message ||
            'Unable to load complaint categories. Please try again.'
          );
        }
      });

    return () => controller.abort();
  }, [receipt, retryCount]);

  function retryCatalog() {
    setError('');
    setCatalog(null);
    setRetryCount((count) => count + 1);
  }

  if (receipt) {
    return (
      <div className="public-page">
        <Receipt
          receipt={receipt}
          onTrack={onTrack}
          onHome={onHome}
        />
      </div>
    );
  }

  return <div className="public-page guest-page">
    <PageHero
      title="Report as Guest"
      subtitle="Report an issue without creating an account."
      Icon={UserRoundPlus}
      back={
        <a
          href="/"
          className="icon-button page-back"
          aria-label="Back to home"
        >
          <ArrowLeft size={21} />
        </a>
      }
    />

    {error ? (
      <section className="card form-card">
        <Notice>{error}</Notice>

        <button
          type="button"
          className="button primary"
          onClick={retryCatalog}
        >
          Try again
        </button>
      </section>
    ) : catalog ? (
      <ReportForm
        guest
        catalog={catalog}
        onCreated={onCreated}
      />
    ) : (
      <ReportFormSkeleton />
    )}
  </div>;
}
