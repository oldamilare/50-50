import React, { useState, useEffect } from 'react';
import Welcome from './components/Welcome';
import StepIndicator from './components/StepIndicator';
import Setup from './components/Setup';
import AddItems from './components/AddItems';
import Breakdown from './components/Breakdown';
import './App.css';

function App() {
  // State Initialization with localStorage
  // Changed initial step to 0 for Welcome screen
  const [currentStep, setCurrentStep] = useState(0);
  
  const [billTitle, setBillTitle] = useState(
    () => localStorage.getItem('ff_billTitle') || ''
  );
  
  const [people, setPeople] = useState(() => {
    const saved = localStorage.getItem('ff_people');
    return saved ? JSON.parse(saved) : ['Person 1', 'Person 2'];
  });
  
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('ff_items');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [taxPercent, setTaxPercent] = useState(
    () => localStorage.getItem('ff_taxPercent') || '0'
  );
  
  const [servicePercent, setServicePercent] = useState(
    () => localStorage.getItem('ff_servicePercent') || '0'
  );
  
  const [tipPercent, setTipPercent] = useState(
    () => localStorage.getItem('ff_tipPercent') || '0'
  );

  // Update document title
  useEffect(() => {
    document.title = '50-50 | Receipt Splitter';
  }, []);

  // Persist state to localStorage on every change
  useEffect(() => {
    // Only save currentStep if we're past the welcome screen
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
    // Clear localStorage when starting over
    localStorage.clear();
    
    // Reset all state to defaults
    setCurrentStep(0);
    setBillTitle('');
    setPeople(['Person 1', 'Person 2']);
    setItems([]);
    setTaxPercent('0');
    setServicePercent('0');
    setTipPercent('0');
    window.scrollTo(0, 0);
  };

  const handleResume = () => {
    const savedStep = parseInt(localStorage.getItem('ff_currentStep'));
    setCurrentStep(savedStep > 0 ? savedStep : 1);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo">
          <img src="/image1.png" alt="Logo" style={{ width: '28px', height: '28px', borderRadius: '6px', objectFit: 'cover' }} />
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
            />
          )}

          {currentStep === 1 && (
            <Setup 
              billTitle={billTitle}
              setBillTitle={setBillTitle}
              people={people}
              setPeople={setPeople}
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
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
