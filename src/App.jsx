import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import Welcome from './components/Welcome';
import StepIndicator from './components/StepIndicator';
import BillStep from './components/BillStep';
import SplitStep from './components/SplitStep';
import ResultStep from './components/ResultStep';
import Intro from './components/Intro';
import Modal from './components/Modal';
import { useScan } from './hooks/useScan';
import { useScreen } from './hooks/useScreen';
import { emptyBill, furthestStep, introSeen, loadAccounts, loadBill, markIntroSeen, newItem, saveAccounts, saveBill } from './utils/bill';
import { emptyExtras, EXTRA_KEYS } from './utils/calculations';
import './App.css';

const priceText = (n) => n.toLocaleString('en-NG', { maximumFractionDigits: 2 });

const addReceipt = (bill, receipt, replace) => {
  const scanned = receipt.items.map((item) => newItem({ ...item, price: item.price > 0 ? priceText(item.price) : '' }));
  const extras = replace ? emptyExtras() : { ...bill.extras };
  EXTRA_KEYS.forEach((key) => {
    if (receipt.extras[key] && !extras[key].value) extras[key] = receipt.extras[key];
  });
  return {
    ...bill,
    title: (replace ? '' : bill.title) || receipt.title,
    items: replace ? scanned : [...bill.items, ...scanned],
    extras,
    printedTotal: receipt.total ?? (replace ? null : bill.printedTotal),
    payerId: replace ? null : bill.payerId,
  };
};

function App() {
  const [bill, setBill] = useState(loadBill);
  const [accounts, setAccounts] = useState(loadAccounts);
  const [step, showStep] = useScreen(furthestStep(bill));
  const [showIntro, setShowIntro] = useState(() => !introSeen());
  const [confirmReset, setConfirmReset] = useState(false);
  const [incoming, setIncoming] = useState(null);

  useEffect(() => saveBill(bill), [bill]);
  useEffect(() => saveAccounts(accounts), [accounts]);

  const update = (patch) => setBill((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }));

  // The bill remembers the last step, so "Continue" can return to it.
  const goTo = (next) => {
    if (next > 0) update({ step: next });
    showStep(next);
  };

  const closeIntro = () => {
    markIntroSeen();
    setShowIntro(false);
  };

  const receive = (receipt) => {
    if (bill.items.length > 0) setIncoming(receipt);
    else setBill((prev) => addReceipt(prev, receipt, true));
  };

  const scan = useScan(receive);

  const startScan = (file) => {
    goTo(1);
    scan.start(file);
  };

  const reset = () => {
    scan.clear();
    setBill(emptyBill());
    setConfirmReset(false);
    showStep(0);
  };

  const finishIncoming = (replace) => {
    setBill((prev) => addReceipt(prev, incoming, replace));
    setIncoming(null);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-left">
          {step > 0 && (
            <button type="button" className="icon-button" onClick={() => goTo(step - 1)} aria-label="Go back"><ArrowLeft size={22} /></button>
          )}
          <button type="button" className="logo" onClick={() => goTo(0)} aria-label="50-50 home">
            <img src="/logo.png" alt="" className="header-logo" />
            50-50
          </button>
        </div>
        {step === 0 && <button type="button" className="header-reset" onClick={() => setShowIntro(true)}>How it works</button>}
        {step > 0 && bill.items.length > 0 && (
          <button type="button" className="header-reset" onClick={() => setConfirmReset(true)}>New bill</button>
        )}
      </header>

      {step === 0 ? (
        <Welcome
          bill={bill}
          onPhoto={startScan}
          onType={() => goTo(1)}
          onResume={() => goTo(Math.min(bill.step, furthestStep(bill)))}
          onHowTo={() => setShowIntro(true)}
          onStartFresh={() => setConfirmReset(true)}
        />
      ) : (
        <main className="main-content">
          <StepIndicator currentStep={step} onStepClick={goTo} />
          {step === 1 && <BillStep bill={bill} update={update} scan={scan} onReceipt={receive} onBack={() => goTo(0)} onNext={() => goTo(2)} />}
          {step === 2 && <SplitStep bill={bill} update={update} onBack={() => goTo(1)} onNext={() => goTo(3)} />}
          {step === 3 && (
            <ResultStep
              bill={bill}
              update={update}
              accounts={accounts}
              setAccounts={setAccounts}
              onBack={() => goTo(2)}
              onReset={() => setConfirmReset(true)}
            />
          )}
        </main>
      )}

      {showIntro && <Intro onClose={closeIntro} />}

      {confirmReset && (
        <Modal title="Start a new bill?" onClose={() => setConfirmReset(false)}>
          <p className="modal-desc">This clears the current items, people and amounts. Saved bank details are kept.</p>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={() => setConfirmReset(false)}>Keep this bill</button>
            <button type="button" className="btn-danger" onClick={reset}>Start new bill</button>
          </div>
        </Modal>
      )}

      {incoming && (
        <Modal title={`Found ${incoming.items.length} item${incoming.items.length === 1 ? '' : 's'}`} onClose={() => setIncoming(null)}>
          <p className="modal-desc">You already have {bill.items.length} on this bill. Add these to them, or replace them?</p>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={() => finishIncoming(true)}>Replace</button>
            <button type="button" className="btn-primary" onClick={() => finishIncoming(false)}>Add to bill</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default App;
