import { Camera, CircleHelp, Image, Keyboard } from 'lucide-react';
import PhotoButton from './PhotoButton';
import './Welcome.css';

const Welcome = ({ bill, onPhoto, onType, onResume, onStartFresh, onHowTo }) => {
  const hasBill = bill.items.length > 0;
  return (
    <main className="welcome-container">
      <div className="welcome-content">
        <img src="/logo.png" alt="Two hands breaking bread in half" className="welcome-illustration" />
        <h1 className="welcome-title">Split bills fairly.<br />No arguments.</h1>
        <p className="welcome-tagline">Snap the receipt, tap who had what, and send everyone their share.</p>

        {hasBill && (
          <div className="welcome-resume">
            <div>
              <strong>{bill.title || 'Unfinished bill'}</strong>
              <span>{bill.items.length} item{bill.items.length === 1 ? '' : 's'} saved</span>
            </div>
            <button type="button" className="btn-small" onClick={onResume}>Continue</button>
            <button type="button" className="btn-link" onClick={onStartFresh}>Clear</button>
          </div>
        )}

        <div className="welcome-actions">
          <PhotoButton camera className="btn-primary" onPhoto={onPhoto}><Camera size={20} /> Snap a receipt</PhotoButton>
          <div className="welcome-actions-row">
            <PhotoButton className="btn-outline" onPhoto={onPhoto}><Image size={18} /> Upload photo</PhotoButton>
            <button type="button" className="btn-outline" onClick={onType}><Keyboard size={18} /> Type it in</button>
          </div>
        </div>

        <button type="button" className="btn-link welcome-how" onClick={onHowTo}><CircleHelp size={18} /> How to use 50-50</button>
      </div>
      <a href="https://github.com/oldamilare" target="_blank" rel="noopener noreferrer" className="footer-link">Made by OL.</a>
    </main>
  );
};

export default Welcome;
