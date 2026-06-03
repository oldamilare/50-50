export const CURRENCY = "₦";

export const formatNGN = (amount) => {
  return CURRENCY + amount.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

export const calculateSubtotal = (items) => {
  return items.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0);
};

export const calculateExtras = (subtotal, taxPercent, servicePercent, tipPercent) => {
  const tax = Math.round(subtotal * (taxPercent / 100) * 100) / 100;
  const serviceCharge = Math.round(subtotal * (servicePercent / 100) * 100) / 100;
  const tip = Math.round(subtotal * (tipPercent / 100) * 100) / 100;
  const totalExtras = Math.round((tax + serviceCharge + tip) * 100) / 100;
  return { tax, serviceCharge, tip, totalExtras };
};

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

export const sanitizeInput = (text) => {
  if (typeof text !== 'string') return '';
  return text.replace(/<[^>]*>/g, '');
};

export const safeParseJSON = (key, defaultValue, validator) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return defaultValue;
    const parsed = JSON.parse(saved);
    if (validator && !validator(parsed)) {
      throw new Error();
    }
    return parsed;
  } catch (e) {
    Object.keys(localStorage)
      .filter(k => k.startsWith('ff_'))
      .forEach(k => localStorage.removeItem(k));
    return defaultValue;
  }
};
