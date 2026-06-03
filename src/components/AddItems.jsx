import React, { useState } from 'react';
import SummaryPanel from './SummaryPanel';
import { CURRENCY, formatNGN, sanitizeInput } from '../utils/calculations';
import './AddItems.css';

const AddItems = ({ 
  people, 
  items, 
  setItems, 
  billTitle, 
  taxPercent,
  servicePercent,
  tipPercent,
  onNext, 
  onBack 
}) => {
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [splitEqually, setSplitEqually] = useState(false);
  const [selectedPeople, setSelectedPeople] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [editingItemId, setEditingItemId] = useState(null);

  const handleTogglePerson = (person) => {
    if (splitEqually) {
      setSplitEqually(false);
      setSelectedPeople([person]);
      return;
    }
    if (selectedPeople.includes(person)) {
      setSelectedPeople(selectedPeople.filter(p => p !== person));
    } else {
      setSelectedPeople([...selectedPeople, person]);
    }
  };

  const handleSplitEquallyToggle = () => {
    const newVal = !splitEqually;
    setSplitEqually(newVal);
    if (newVal) {
      setSelectedPeople([...people]);
    } else {
      setSelectedPeople([]);
    }
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!itemName.trim() || !itemPrice || selectedPeople.length === 0) return;
    const finalPrice = Math.min(parseFloat(itemPrice), 9999999);

    if (editingItemId) {
      setItems(items.map(item => 
        item.id === editingItemId 
          ? { ...item, name: itemName.trim(), price: finalPrice, assignedTo: [...selectedPeople] }
          : item
      ));
      setEditingItemId(null);
    } else {
      const newItem = {
        id: Date.now().toString(),
        name: itemName.trim(),
        price: finalPrice,
        assignedTo: [...selectedPeople]
      };
      setItems([...items, newItem]);
    }
    setItemName('');
    setItemPrice('');
    setSplitEqually(false);
    setSelectedPeople([]);
  };

  const handleEditItem = (item) => {
    setItemName(item.name);
    setItemPrice(item.price.toString());
    setSelectedPeople([...item.assignedTo]);
    setSplitEqually(item.assignedTo.length === people.length);
    setEditingItemId(item.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setItemName('');
    setItemPrice('');
    setSplitEqually(false);
    setSelectedPeople([]);
    setEditingItemId(null);
  };

  const handleDeleteItem = (id) => {
    setDeletingId(id);
    setTimeout(() => {
      setItems(items.filter(item => item.id !== id));
      setDeletingId(null);
    }, 150);
  };

  const formatPriceInput = (e) => {
    const val = parseFloat(e.target.value);
    if (!isNaN(val)) {
      const capped = Math.min(val, 9999999);
      setItemPrice(capped.toFixed(2));
    }
  };

  const getInitials = (name) => {
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div className="step-container">
      {billTitle && <h2 className="page-title">{billTitle}</h2>}
      {!billTitle && <h2 className="page-title">Add Items</h2>}

      <div className="add-items-layout">
        <div className="items-main-col">
          <form className="item-entry-form" onSubmit={handleAddItem}>
            <div className="input-row">
              <div className="form-group name-col">
                <label className="label-text">Item Name</label>
                <input 
                  type="text" 
                  value={itemName}
                  onChange={(e) => setItemName(sanitizeInput(e.target.value).slice(0, 60))}
                  placeholder="e.g. Jollof Rice"
                  autoComplete="off"
                />
              </div>
              
              <div className="form-group price-col">
                <label className="label-text">Price</label>
                <div className="price-input-wrapper">
                  <span className="currency-prefix">{CURRENCY}</span>
                  <input 
                    type="number" 
                    min="0" 
                    step="0.01"
                    value={itemPrice}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (val > 9999999) {
                        setItemPrice('9999999');
                      } else {
                        setItemPrice(e.target.value);
                      }
                    }}
                    onFocus={(e) => e.target.select()}
                    onBlur={formatPriceInput}
                    placeholder="0.00"
                    className="price-input"
                  />
                </div>
              </div>
            </div>

            <div className="split-controls">
              <div className="split-toggle-row">
                <span className="label-text">Who's paying for this?</span>
                <label className="toggle-switch" htmlFor="split-equally-toggle">
                  <input 
                    id="split-equally-toggle"
                    type="checkbox" 
                    checked={splitEqually}
                    onChange={handleSplitEquallyToggle}
                    aria-checked={splitEqually}
                    aria-label="Split equally between all people"
                  />
                  <span className="toggle-slider"></span>
                  <span className="toggle-label">Split equally</span>
                </label>
              </div>

              <div className="person-pills">
                {people.map(person => {
                  const isSelected = selectedPeople.includes(person);
                  return (
                    <button
                      key={person}
                      type="button"
                      className={`person-pill ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleTogglePerson(person)}
                    >
                      {person}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-action-row">
              <button 
                type="submit" 
                className="btn-primary add-item-btn"
                disabled={!itemName.trim() || !itemPrice || selectedPeople.length === 0}
              >
                {editingItemId ? 'Update Item' : 'Add Item'}
              </button>
              {editingItemId && (
                <button
                  type="button"
                  className="btn-outline cancel-edit-btn"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="items-list-container">
            <h3 className="card-title list-header">Added Items</h3>
            
            {items.length === 0 ? (
              <div className="empty-state">
                <div className="empty-illustration">
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" stroke="var(--border)" strokeWidth="2"/>
                  </svg>
                </div>
                <p className="body-text">No items yet</p>
                <p className="tag-text text-muted">Add your first item above</p>
                <div className="subtle-arrow">↑</div>
              </div>
            ) : (
              <div className="items-list">
                {items.map(item => (
                  <div 
                    key={item.id} 
                    className={`item-card ${deletingId === item.id ? 'deleting' : 'adding'}`}
                  >
                    <div className="item-card-left">
                      <span className="item-card-name">{item.name}</span>
                      <div className="item-card-avatars">
                        {item.assignedTo.map(person => (
                          <span key={person} className="avatar-pill" title={person}>
                            {getInitials(person)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="item-card-right">
                      <span className="item-card-price tabular-nums">{formatNGN(item.price)}</span>
                      <div className="item-card-actions">
                        <button 
                          type="button"
                          className="edit-item-btn" 
                          onClick={() => handleEditItem(item)}
                          aria-label="Edit item"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                          </svg>
                        </button>
                        <button 
                          type="button"
                          className="delete-item-btn" 
                          onClick={() => handleDeleteItem(item.id)}
                          aria-label="Delete item"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="action-row items-action-row">
            <button className="btn-outline back-btn" onClick={onBack}>
              Back
            </button>
            <button 
              className="btn-primary next-btn"
              onClick={onNext}
              disabled={items.length === 0}
            >
              Next: See Breakdown
            </button>
          </div>
        </div>

        <div className="summary-col desktop-only">
          <SummaryPanel 
            items={items} 
            taxPercent={taxPercent} 
            servicePercent={servicePercent} 
            tipPercent={tipPercent} 
          />
        </div>
      </div>
      
      <div className="mobile-only summary-mobile-wrapper">
        <SummaryPanel 
          items={items} 
          taxPercent={taxPercent} 
          servicePercent={servicePercent} 
          tipPercent={tipPercent} 
        />
      </div>
    </div>
  );
};

export default AddItems;
