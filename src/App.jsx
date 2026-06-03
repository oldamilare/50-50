import React, { useState, useEffect } from 'react';
import Welcome from './components/Welcome';
import StepIndicator from './components/StepIndicator';
import Setup from './components/Setup';
import AddItems from './components/AddItems';
import Breakdown from './components/Breakdown';
import { safeParseJSON } from './utils/calculations';
import './App.css';

function App() {
  const [currentStep, setCurrentStep] = useState(0);
  const [showLogoConfirmModal, setShowLogoConfirmModal] = useState(false);
  
  const [billTitle, setBillTitle] = useState(() => {
    try {
      const saved = localStorage.getItem('ff_billTitle');
      if (saved && saved.length <= 100) return saved;
      if (saved) throw new Error();
      return '';
    } catch (e) {
      Object.keys(localStorage).filter(k => k.startsWith('ff_')).forEach(k => localStorage.removeItem(k));
      return '';
    }
  });
  
  const [people, setPeople] = useState(() => {
    return safeParseJSON(
      'ff_people',
      ['Person 1', 'Person 2'],
      (val) => Array.isArray(val) && val.length >= 2 && val.every(p => typeof p === 'string' && p.length <= 30)
    );
  });
  
  const [items, setItems] = useState(() => {
    return safeParseJSON(
      'ff_items',
      [],
      (val) => Array.isArray(val) && val.every(i => i && typeof i === 'object' && typeof i.name === 'string' && i.name.length <= 60 && typeof i.price === 'number' && i.price <= 9999999 && Array.isArray(i.assignedTo))
    );
  });

  const updatePeopleAndCleanItems = (newPeople) => {
    if (newPeople.length < people.length) {
      const removedPerson = people[people.length - 1];
      setItems(prev => prev.map(item => ({
        ...item,
        assignedTo: item.assignedTo.filter(name => name !== removedPerson)
      })));
    } else if (newPeople.length === people.length) {
      let renamedFrom = null;
      let renamedTo = null;
      for (let i = 0; i < people.length; i++) {
        if (people[i] !== newPeople[i]) {
          renamedFrom = people[i];
          renamedTo = newPeople[i];
          break;
        }
      }
      if (renamedFrom && renamedTo) {
        setItems(prevItems => 
          prevItems.map(item => ({
            ...item,
            assignedTo: item.assignedTo.map(name => name === renamedFrom ? renamedTo : name)
          }))
        );
      }
    }
    setPeople(newPeople);
  };
  
  const [taxPercent, setTaxPercent] = useState(() => {
    try {
      const saved = localStorage.getItem('ff_taxPercent');
      if (saved && !isNaN(parseFloat(saved)) && parseFloat(saved) >= 0 && parseFloat(saved) <= 100) return saved;
      if (saved) throw new Error();
      return '0';
    } catch (e) {
      Object.keys(localStorage).filter(k => k.startsWith('ff_')).forEach(k => localStorage.removeItem(k));
      return '0';
    }
  });
  
  const [servicePercent, setServicePercent] = useState(() => {
    try {
      const saved = localStorage.getItem('ff_servicePercent');
      if (saved && !isNaN(parseFloat(saved)) && parseFloat(saved) >= 0 && parseFloat(saved) <= 100) return saved;
      if (saved) throw new Error();
      return '0';
    } catch (e) {
      Object.keys(localStorage).filter(k => k.startsWith('ff_')).forEach(k => localStorage.removeItem(k));
      return '0';
    }
  });
  
  const [tipPercent, setTipPercent] = useState(() => {
    try {
      const saved = localStorage.getItem('ff_tipPercent');
      if (saved && !isNaN(parseFloat(saved)) && parseFloat(saved) >= 0 && parseFloat(saved) <= 100) return saved;
      if (saved) throw new Error();
      return '0';
    } catch (e) {
      Object.keys(localStorage).filter(k => k.startsWith('ff_')).forEach(k => localStorage.removeItem(k));
      return '0';
    }
  });

  useEffect(() => {
    document.title = '50-50 | Receipt Splitter';
  }, []);

  useEffect(() => {
    if (currentStep > 0) {
      localStorage.setItem('ff_currentStep', currentStep);
    }
    localStorage.setItem('ff_billTitle', billTitle);
    localStorage.setItem('ff_people', JSON.stringify(people));
    localStorage.setItem('ff_items', JSON.stringify(items));
    localStorage.setItem('ff_taxPercent', taxPercent);
    localStorage.setItem('ff_servicePercent', servicePercent);
    localStorage.setItem('ff_tipPercent', tipPercent);
  }, [currentStep, billTitle, people, items, taxPercent, servicePercent, tipPercent]);

  const handleNext = () => {
    setCurrentStep(prev => Math.min(prev + 1, 3));
    window.scrollTo(0, 0);
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
    window.scrollTo(0, 0);
  };

  const handleStepClick = (step) => {
    setCurrentStep(step);
    window.scrollTo(0, 0);
  };

  const handleStartOver = () => {
    Object.keys(localStorage)
      .filter(key => key.startsWith('ff_'))
      .forEach(key => localStorage.removeItem(key));
    setCurrentStep(0);
    setBillTitle('');
    setPeople(['Person 1', 'Person 2']);
    setItems([]);
    setTaxPercent('0');
    setServicePercent('0');
    setTipPercent('0');
    window.scrollTo(0, 0);
  };

  const handleLogoClick = () => {
    if (currentStep === 0) return;
    setShowLogoConfirmModal(true);
  };

  const handleResume = () => {
    try {
      const savedStep = parseInt(localStorage.getItem('ff_currentStep'), 10);
      setCurrentStep(!isNaN(savedStep) && savedStep > 0 && savedStep <= 3 ? savedStep : 1);
    } catch (e) {
      setCurrentStep(1);
    }
    window.scrollTo(0, 0);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div 
          className="logo" 
          onClick={handleLogoClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleLogoClick();
            }
          }}
        >
          <img src="/Image2.png" alt="Logo" className="header-logo" />
          50-50
        </div>
      </header>

      <main className="main-content">
        {currentStep > 0 && <StepIndicator currentStep={currentStep} onStepClick={handleStepClick} />}

        <div className="step-content">
          {currentStep === 0 && (
            <Welcome 
              onStart={() => setCurrentStep(1)} 
              onResume={handleResume} 
              onStartFresh={handleStartOver}
            />
          )}

          {currentStep === 1 && (
            <Setup 
              billTitle={billTitle}
              setBillTitle={setBillTitle}
              people={people}
              setPeople={updatePeopleAndCleanItems}
              taxPercent={taxPercent}
              setTaxPercent={setTaxPercent}
              servicePercent={servicePercent}
              setServicePercent={setServicePercent}
              tipPercent={tipPercent}
              setTipPercent={setTipPercent}
              onNext={handleNext}
            />
          )}

          {currentStep === 2 && (
            <AddItems 
              people={people}
              items={items}
              setItems={setItems}
              billTitle={billTitle}
              taxPercent={parseFloat(taxPercent) || 0}
              servicePercent={parseFloat(servicePercent) || 0}
              tipPercent={parseFloat(tipPercent) || 0}
              onNext={handleNext}
              onBack={handleBack}
            />
          )}

          {currentStep === 3 && (
            <Breakdown 
              billTitle={billTitle}
              people={people}
              items={items}
              taxPercent={parseFloat(taxPercent) || 0}
              servicePercent={parseFloat(servicePercent) || 0}
              tipPercent={parseFloat(tipPercent) || 0}
              onStartOver={handleStartOver}
              onBack={() => setCurrentStep(2)}
            />
          )}
        </div>
      </main>

      {showLogoConfirmModal && (
        <div className="custom-modal-overlay">
          <div className="custom-modal">
            <h3 className="modal-title">Are you sure?</h3>
            <p className="modal-desc">All entered bill details and calculations will be permanently lost.</p>
            <div className="modal-actions">
              <button className="btn-outline modal-cancel" onClick={() => setShowLogoConfirmModal(false)}>Cancel</button>
              <button className="btn-primary modal-confirm" onClick={() => {
                setShowLogoConfirmModal(false);
                handleStartOver();
              }}>Start Over</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
