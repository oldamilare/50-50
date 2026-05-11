import React from 'react';
import { calculateSubtotal, calculateExtras, formatNGN } from '../utils/calculations';
import './SummaryPanel.css';

const SummaryPanel = ({ items, taxPercent, servicePercent, tipPercent }) => {
  const subtotal = calculateSubtotal(items);
  const { tax, serviceCharge, tip, totalExtras } = calculateExtras(
    subtotal, 
    taxPercent, 
    servicePercent, 
    tipPercent
  );
  const total = Math.round((subtotal + totalExtras) * 100) / 100;


  return (
    <div className="summary-panel">
      <h3 className="card-title summary-title">Live Summary</h3>
      
      <div className="summary-content">
        <div className="summary-row">
          <span className="summary-label">Subtotal ({items.length} items)</span>
          <span className="summary-value tabular-nums">{formatNGN(subtotal)}</span>
        </div>
        
        {taxPercent > 0 && (
          <div className="summary-row text-muted">
            <span className="summary-label">Tax ({taxPercent}%)</span>
            <span className="summary-value tabular-nums">{formatNGN(tax)}</span>
          </div>
        )}
        
        {servicePercent > 0 && (
          <div className="summary-row text-muted">
            <span className="summary-label">Service Charge ({servicePercent}%)</span>
            <span className="summary-value tabular-nums">{formatNGN(serviceCharge)}</span>
          </div>
        )}
        
        {tipPercent > 0 && (
          <div className="summary-row text-muted">
            <span className="summary-label">Tip ({tipPercent}%)</span>
            <span className="summary-value tabular-nums">{formatNGN(tip)}</span>
          </div>
        )}
        
        <div className="summary-divider"></div>
        
        <div className="summary-row total-row">
          <span className="summary-label">Total</span>
          <span className="summary-value total-value tabular-nums">{formatNGN(total)}</span>
        </div>
      </div>
    </div>
  );
};

export default SummaryPanel;
