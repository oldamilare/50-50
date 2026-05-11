export const CURRENCY = "₦";

/**
 * Formats a number as a Nigerian Naira string with thousands separator.
 * e.g. 261395 → "₦261,395"
 */
export const formatNGN = (amount) => {
  return CURRENCY + amount.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

/**
 * Calculates the subtotal of all items.
 * @param {Array} items - Array of item objects { id, name, price, assignedTo: [] }
 * @returns {number} Subtotal
 */
export const calculateSubtotal = (items) => {
  return items.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0);
};

/**
 * Calculates the total of tax, service, and tip based on subtotal.
 * @param {number} subtotal 
 * @param {number} taxPercent 
 * @param {number} servicePercent 
 * @param {number} tipPercent 
 * @returns {object} { tax, serviceCharge, tip, totalExtras }
 */
export const calculateExtras = (subtotal, taxPercent, servicePercent, tipPercent) => {
  const tax = Math.round(subtotal * (parseFloat(taxPercent) || 0) * 100 / 100) / 100;
  const serviceCharge = Math.round(subtotal * (parseFloat(servicePercent) || 0) * 100 / 100) / 100;
  const tip = Math.round(subtotal * (parseFloat(tipPercent) || 0) * 100 / 100) / 100;
  const totalExtras = Math.round((tax + serviceCharge + tip) * 100) / 100;

  return { tax, serviceCharge, tip, totalExtras };
};

/**
 * Calculates the total amount a specific person owes.
 * @param {string} personName 
 * @param {Array} items 
 * @param {number} subtotal 
 * @param {number} taxPercent 
 * @param {number} servicePercent 
 * @param {number} tipPercent 
 * @returns {object} breakdown for person
 */
export const calculatePersonTotal = (personName, items, subtotal, taxPercent, servicePercent, tipPercent) => {
  let personSubtotal = 0;
  const personItems = [];

  items.forEach(item => {
    if (item.assignedTo.includes(personName)) {
      const sharePrice = Math.round((parseFloat(item.price) || 0) / item.assignedTo.length * 100) / 100;
      personSubtotal += sharePrice;
      personItems.push({
        ...item,
        sharePrice,
        isShared: item.assignedTo.length > 1
      });
    }
  });

  // Calculate proportional extras based on their share of the subtotal
  const proportion = subtotal > 0 ? personSubtotal / subtotal : 0;
  
  const { tax, serviceCharge, tip } = calculateExtras(subtotal, taxPercent, servicePercent, tipPercent);
  
  const personTax = Math.round(tax * proportion * 100) / 100;
  const personService = Math.round(serviceCharge * proportion * 100) / 100;
  const personTip = Math.round(tip * proportion * 100) / 100;
  const personExtras = Math.round((personTax + personService + personTip) * 100) / 100;
  
  const totalOwed = Math.round((personSubtotal + personExtras) * 100) / 100;

  return {
    items: personItems,
    subtotal: Math.round(personSubtotal * 100) / 100,
    tax: personTax,
    serviceCharge: personService,
    tip: personTip,
    totalExtras: personExtras,
    totalOwed
  };
};

/**
 * Generates a plain text summary for clipboard copying.
 * @param {string} billTitle 
 * @param {Array} people 
 * @param {Array} items 
 * @param {number} taxPercent 
 * @param {number} servicePercent 
 * @param {number} tipPercent 
 * @param {string} currency 
 * @returns {string} Plain text summary
 */
export const generateCopySummary = (billTitle, people, items, taxPercent, servicePercent, tipPercent, currency) => {
  const subtotal = calculateSubtotal(items);
  const { tax, serviceCharge, tip, totalExtras } = calculateExtras(subtotal, taxPercent, servicePercent, tipPercent);
  const grandTotal = Math.round((subtotal + totalExtras) * 100) / 100;

  let summary = "";
  
  if (billTitle) {
    summary += `=== ${billTitle} ===\n\n`;
  } else {
    summary += `=== Bill Breakdown ===\n\n`;
  }

  people.forEach(person => {
    const { totalOwed, items: personItems, totalExtras } = calculatePersonTotal(
      person, items, subtotal, taxPercent, servicePercent, tipPercent
    );

    if (personItems.length > 0) {
      summary += `${person}:\n`;
      personItems.forEach(item => {
        if (item.isShared) {
          summary += `  - ${item.name} (${currency}${item.price} shared by ${item.assignedTo.length}) -> ${currency}${item.sharePrice}\n`;
        } else {
          summary += `  - ${item.name} -> ${currency}${item.price}\n`;
        }
      });
      if (totalExtras > 0) {
        summary += `  - Tax/Tip/Service share -> ${currency}${totalExtras}\n`;
      }
      summary += `  Total Owed: ${currency}${totalOwed}\n\n`;
    }
  });

  summary += `----------------------\n`;
  summary += `Subtotal: ${currency}${subtotal}\n`;
  if (tax > 0) summary += `Tax (${taxPercent}%): ${currency}${tax}\n`;
  if (serviceCharge > 0) summary += `Service (${servicePercent}%): ${currency}${serviceCharge}\n`;
  if (tip > 0) summary += `Tip (${tipPercent}%): ${currency}${tip}\n`;
  summary += `Grand Total: ${currency}${grandTotal}\n`;

  return summary;
};
