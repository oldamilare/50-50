import React from 'react';
import './StepIndicator.css';

const steps = [
  { id: 1, label: 'Setup' },
  { id: 2, label: 'Add Items' },
  { id: 3, label: 'Breakdown' }
];

const StepIndicator = ({ currentStep, onStepClick }) => {
  return (
    <div className="step-indicator-container">
      <div className="step-indicator">
        {steps.map((step, index) => {
          const isCompleted = step.id < currentStep;
          const isActive = step.id === currentStep;
          const isUpcoming = step.id > currentStep;
          const isClickable = isCompleted;

          return (
            <React.Fragment key={step.id}>
              <div 
                className={`step-item ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''} ${isUpcoming ? 'upcoming' : ''} ${isClickable ? 'clickable' : ''}`}
                onClick={() => isClickable && onStepClick(step.id)}
                onKeyDown={(e) => {
                  if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onStepClick(step.id);
                  }
                }}
                role={isClickable ? "button" : "presentation"}
                tabIndex={isClickable ? 0 : -1}
              >
                <div className="step-circle">
                  {isCompleted ? (
                    <svg width="14" height="10" viewBox="0 0 14 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1 5L4.5 8.5L13 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  ) : (
                    <span>{step.id}</span>
                  )}
                </div>
                <span className="step-label">{step.label}</span>
              </div>
              
              {index < steps.length - 1 && (
                <div className={`step-line ${step.id < currentStep ? 'filled' : ''}`}></div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default StepIndicator;
