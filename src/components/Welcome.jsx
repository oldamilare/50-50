import React, { useState, useEffect } from 'react';
import { Receipt, Users, CheckSquare } from 'lucide-react';
import './Welcome.css';

const Welcome = ({ onStart, onResume, onStartFresh }) => {
  const [hasSession, setHasSession] = useState(false);
  const [savedBillTitle, setSavedBillTitle] = useState('');

  useEffect(() => {
    try {
      const savedItems = localStorage.getItem('ff_items');
      const savedTitle = localStorage.getItem('ff_billTitle');
      const step = localStorage.getItem('ff_currentStep');
      let hasSavedItems = false;
      if (savedItems) {
        const parsed = JSON.parse(savedItems);
        if (Array.isArray(parsed) && parsed.length > 0) {
          hasSavedItems = true;
        }
      }
      if (hasSavedItems || (savedTitle && savedTitle.length <= 100) || (step && parseInt(step) > 1)) {
        setHasSession(true);
        if (savedTitle) setSavedBillTitle(savedTitle.slice(0, 100));
      }
    } catch (e) {
      Object.keys(localStorage)
        .filter(key => key.startsWith('ff_'))
        .forEach(key => localStorage.removeItem(key));
    }
  }, []);

  const handleStartFresh = () => {
    if (onStartFresh) {
      onStartFresh();
    } else {
      Object.keys(localStorage)
        .filter(key => key.startsWith('ff_'))
        .forEach(key => localStorage.removeItem(key));
    }
    setHasSession(false);
    setSavedBillTitle('');
  };

  return (
    <div className="welcome-container">
      <div className="welcome-bg-orbs" aria-hidden="true">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
      </div>
      <div className="welcome-content">
        
        <img src="/Image2.png" alt="Fifty-Fifty" className="welcome-illustration" />

        <h1 className="welcome-title">50-50</h1>
        <p className="welcome-tagline">Split bills fairly. No arguments.</p>

        <div className="feature-pills">
          <div className="feature-pill">
            <span className="feature-icon"><Receipt size={18} /></span>
            <span className="feature-label">Add your items</span>
          </div>
          <div className="feature-pill">
            <span className="feature-icon"><Users size={18} /></span>
            <span className="feature-label">Assign to people</span>
          </div>
          <div className="feature-pill">
            <span className="feature-icon"><CheckSquare size={18} /></span>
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
        </div>

      </div>

      <div className="welcome-footer">
        <a href="https://github.com/oldamilare" target="_blank" rel="noopener noreferrer" className="footer-link">Made by OL.</a>
      </div>
    </div>
  );
};

export default Welcome;
