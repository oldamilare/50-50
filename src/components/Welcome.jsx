import React, { useState, useEffect } from 'react';
import './Welcome.css';

const Welcome = ({ onStart, onResume }) => {
  const [hasSession, setHasSession] = useState(false);
  const [savedBillTitle, setSavedBillTitle] = useState('');

  useEffect(() => {
    const savedItems = localStorage.getItem('ff_items');
    const savedTitle = localStorage.getItem('ff_billTitle');
    const step = localStorage.getItem('ff_currentStep');
    
    if ((savedItems && JSON.parse(savedItems).length > 0) || savedTitle || (step && parseInt(step) > 1)) {
      setHasSession(true);
      if (savedTitle) setSavedBillTitle(savedTitle);
    }
  }, []);

  const handleStartFresh = () => {
    Object.keys(localStorage)
      .filter(key => key.startsWith('ff_'))
      .forEach(key => localStorage.removeItem(key));
    setHasSession(false);
    setSavedBillTitle('');
  };

  return (
    <div className="welcome-container">
      <div className="welcome-content">
        
        <div className="welcome-logo-wrapper">
          <img src="/image1.png" alt="50-50 Logo" className="welcome-logo-img" />
        </div>

        <h1 className="welcome-title">50-50</h1>
        <p className="welcome-tagline">Split bills fairly. No arguments.</p>

        <div className="feature-pills">
          <div className="feature-pill">
            <span className="feature-icon">🧾</span>
            <span className="feature-label">Add your items</span>
          </div>
          <div className="feature-pill">
            <span className="feature-icon">👥</span>
            <span className="feature-label">Assign to people</span>
          </div>
          <div className="feature-pill">
            <span className="feature-icon">✅</span>
            <span className="feature-label">See who pays what</span>
          </div>
        </div>

        {hasSession && (
          <div className="welcome-resume-banner">
            <div>
              <div className="welcome-resume-text">You have an unfinished session</div>
              {savedBillTitle && <div className="welcome-resume-title">{savedBillTitle}</div>}
            </div>
            <div className="welcome-resume-actions">
              <button className="welcome-resume-btn" onClick={onResume}>Resume</button>
              <button className="welcome-start-fresh-btn" onClick={handleStartFresh}>Start Fresh</button>
            </div>
          </div>
        )}

        <div className="welcome-cta-container">
          <button className="btn-primary welcome-cta-btn" onClick={onStart}>
            Split a Bill
          </button>
          <span className="welcome-cta-hint">Free · No sign up needed</span>
        </div>

      </div>

      <div className="welcome-footer">
        Made by OL.
      </div>
    </div>
  );
};

export default Welcome;
