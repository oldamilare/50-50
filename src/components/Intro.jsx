import { useState } from 'react';
import { Camera, Check, CircleCheck, MessageCircle, X } from 'lucide-react';
import Avatar from './Avatar';
import Modal from './Modal';
import './Intro.css';

const TOLU = { name: 'Tolu', color: 0 };
const ADA = { name: 'Ada', color: 1 };

const SLIDES = [
  {
    title: 'Welcome to 50-50',
    text: 'Split any bill in about a minute. Everyone pays for what they had, plus their fair part of the VAT and service charge.',
    picture: <img src="/logo.png" alt="" className="intro-logo" />,
  },
  {
    title: '1. Snap the receipt',
    text: 'Lay it flat in good light and fill the screen with it. The app lists the items and prices, then checks them against the total.',
    note: 'No receipt? Paste a list from WhatsApp, or type the items in.',
    picture: (
      <div className="intro-receipt">
        <p><span>Jollof rice</span><span>₦5,000</span></p>
        <p><span>Grilled fish</span><span>₦9,000</span></p>
        <p><span>2 × Coke</span><span>₦1,400</span></p>
        <b><CircleCheck size={16} /> Matches the receipt</b>
        <i><Camera size={20} /></i>
      </div>
    ),
  },
  {
    title: '2. Tap who had what',
    text: 'Add everyone’s name. Choose a person, then tap each thing they had. For something you shared, tap it for each person who had some.',
    note: 'Someone had more than the others? Use the sliders button to give them more shares.',
    picture: (
      <div className="intro-tap">
        <div><span className="chip active"><Avatar person={TOLU} /><strong>Tolu</strong></span><span className="chip"><Avatar person={ADA} /><strong>Ada</strong></span></div>
        <p className="mine"><span>Jollof rice</span><Avatar person={TOLU} /></p>
        <p className="mine"><span>2 × Coke</span><span className="pair"><Avatar person={TOLU} /><Avatar person={ADA} /></span></p>
        <p><span>Grilled fish</span><Avatar person={ADA} /></p>
      </div>
    ),
  },
  {
    title: '3. Send each share',
    text: 'Choose who paid and add their account number. Then send everyone their amount on WhatsApp with one tap.',
    note: 'Your photo and your bill stay on this phone. No account needed.',
    picture: (
      <div className="intro-message">
        <p>Hi Ada, your share of the bill is <b>₦9,700</b>.<br />Please pay to: GTBank 0123456789</p>
        <span><MessageCircle size={18} /> Send to Ada</span>
      </div>
    ),
  },
];

const Intro = ({ onClose }) => {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  return (
    <Modal title={slide.title} onClose={onClose} className="intro" hideTitle>
      <button type="button" className="icon-button intro-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
      <div className="intro-picture" aria-hidden="true">{slide.picture}</div>
      <div className="intro-words" aria-live="polite">
        <h3>{slide.title}</h3>
        <p>{slide.text}</p>
        {slide.note && <p className="intro-note">{slide.note}</p>}
      </div>
      <div className="intro-dots" role="img" aria-label={`Page ${index + 1} of ${SLIDES.length}`}>
        {SLIDES.map((s, i) => <span key={s.title} className={i === index ? 'on' : ''} />)}
      </div>
      <div className="modal-actions">
        {index === 0
          ? <button type="button" className="btn-outline" onClick={onClose}>Skip</button>
          : <button type="button" className="btn-outline" onClick={() => setIndex(index - 1)}>Back</button>}
        {last
          ? <button type="button" className="btn-primary" onClick={onClose}><Check size={18} /> Got it</button>
          : <button type="button" className="btn-primary" onClick={() => setIndex(index + 1)}>{index === 0 ? 'Show me how' : 'Next'}</button>}
      </div>
    </Modal>
  );
};

export default Intro;
