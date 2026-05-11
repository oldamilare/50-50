import React, { useState, useEffect } from 'react';
import './Setup.css';

const Setup = ({
  billTitle,
  setBillTitle,
  people,
  setPeople,
  taxPercent,
  setTaxPercent,
  servicePercent,
  setServicePercent,
  tipPercent,
  setTipPercent,
  onNext
}) => {
  const numPeople = people.length;
  const [showResumeBanner, setShowResumeBanner] = useState(false);

  // Check if we have resumed data to show the banner
  useEffect(() => {
    // Only show if there's actual data (items added or bill title changed)
    const savedItems = localStorage.getItem('ff_items');
    const savedTitle = localStorage.getItem('ff_billTitle');
    
    if ((savedItems && JSON.parse(savedItems).length > 0) || savedTitle) {
      setShowResumeBanner(true);
    }
  }, []);

  const handleStartFresh = () => {
    localStorage.clear();
    window.location.reload();
  };

  const handleIncrement = () => {
    if (numPeople < 20) {
      setPeople([...people, `Person ${numPeople + 1}`]);
    }
  };

  const handleDecrement = () => {
    if (numPeople > 2) {
      setPeople(people.slice(0, -1));
    }
  };

  const handleNameChange = (index, newName) => {
    const updatedPeople = [...people];
    // Auto-capitalize first letter
    const capitalized = newName.charAt(0).toUpperCase() + newName.slice(1);
    updatedPeople[index] = capitalized;
    setPeople(updatedPeople);
  };

  const handleFocus = (e) => {
    if (e.target.value.startsWith('Person ')) {
      e.target.select();
    }
  };

  return (
    <div className="step-container setup-container">
      {showResumeBanner && (
        <div className="resume-banner">
          <span>Resume previous session?</span>
          <div className="resume-actions">
            <button className="resume-btn" onClick={() => setShowResumeBanner(false)}>Resume</button>
            <button className="start-fresh-btn" onClick={handleStartFresh}>Start Fresh</button>
          </div>
        </div>
      )}

      <div className="setup-header">
        <h2 className="page-title">Let's set up your session</h2>
        <p className="setup-subtitle">
          Who are we splitting with today?
        </p>
      </div>

      <div className="form-group">
        <label className="label-text" htmlFor="billTitle">Bill Title (Optional)</label>
        <input
          type="text"
          id="billTitle"
          value={billTitle}
          onChange={(e) => setBillTitle(e.target.value)}
          placeholder="e.g. Dinner at Chicken Republic"
          autoComplete="off"
        />
      </div>

      <div className="people-section">
        <div className="stepper-header">
          <label className="label-text">Number of People</label>
          <div className="stepper-control">
            <button 
              type="button" 
              className={`stepper-btn ${numPeople <= 2 ? 'disabled' : ''}`}
              onClick={handleDecrement}
              disabled={numPeople <= 2}
              aria-label="Decrease people"
            >
              −
            </button>
            <span className="stepper-value tabular-nums">{numPeople}</span>
            <button 
              type="button" 
              className={`stepper-btn ${numPeople >= 20 ? 'disabled' : ''}`}
              onClick={handleIncrement}
              disabled={numPeople >= 20}
              aria-label="Increase people"
            >
              +
            </button>
          </div>
        </div>

        <div className="names-grid">
          {people.map((name, index) => (
            <div key={index} className="name-input-wrapper">
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(index, e.target.value)}
                onFocus={handleFocus}
                placeholder={`Person ${index + 1}`}
                className="name-input"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="extras-card">
        <h3 className="card-title extras-title">Extras</h3>
        <p className="body-text extras-desc">Add tax or tip as a percentage of the subtotal.</p>
        
        <div className="extras-grid">
          <div className="form-group">
            <label className="label-text">Tax (%)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={taxPercent}
              onChange={(e) => setTaxPercent(e.target.value)}
              onFocus={(e) => e.target.value === '0' && e.target.select()}
            />
          </div>
          <div className="form-group">
            <label className="label-text">Service (%)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={servicePercent}
              onChange={(e) => setServicePercent(e.target.value)}
              onFocus={(e) => e.target.value === '0' && e.target.select()}
            />
          </div>
          <div className="form-group">
            <label className="label-text">Tip (%)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={tipPercent}
              onChange={(e) => setTipPercent(e.target.value)}
              onFocus={(e) => e.target.value === '0' && e.target.select()}
            />
          </div>
        </div>
      </div>

      <div className="action-row">
        <button 
          className="btn-primary next-btn"
          onClick={onNext}
          disabled={people.length < 2 || people.some(p => p.trim() === '')}
        >
          Next: Add Items
        </button>
      </div>
    </div>
  );
};

export default Setup;
