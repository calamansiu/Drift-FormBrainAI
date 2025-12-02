chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fillForm') {
    fillFormFields(request.data);
    sendResponse({ success: true });
  }
  return true;
});

function fillFormFields(qaPairs) {
  if (!qaPairs || qaPairs.length === 0) {
    showNotification('No data available to fill the form');
    return;
  }

  const allInputs = document.querySelectorAll('input, textarea, select');
  let filledCount = 0;
  const filledFields = new Set();

  allInputs.forEach(input => {
    if (input.type === 'submit' || input.type === 'button' || input.type === 'hidden' || input.disabled || input.readOnly) {
      return;
    }
    if (filledFields.has(input)) return;

    const fieldInfo = getFieldInfo(input);
    const matchedQA = findBestMatch(fieldInfo, qaPairs);
    
    if (matchedQA) {
      const value = matchedQA.answer;
      
      if (input.tagName === 'SELECT') {
        if (fillSelectField(input, value)) {
          filledCount++;
          filledFields.add(input);
          highlightField(input);
        }
      } else if (input.type === 'radio') {
        if (fillRadioField(input, value)) {
          filledCount++;
        }
      } else if (input.type === 'checkbox') {
        if (fillCheckboxField(input, value)) {
          filledCount++;
          filledFields.add(input);
        }
      } else {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        filledCount++;
        filledFields.add(input);
        highlightField(input);
      }
    }
  });

  if (filledCount > 0) {
    showNotification(`Successfully filled ${filledCount} field(s)`);
  } else {
    showNotification('No matching fields found on this page');
  }
}

function getFieldInfo(input) {
  const info = {
    name: input.name || '',
    id: input.id || '',
    placeholder: input.placeholder || '',
    ariaLabel: input.getAttribute('aria-label') || '',
    autocomplete: input.autocomplete || '',
    type: input.type || '',
    label: getLabelText(input),
    dataAttributes: getDataAttributes(input)
  };
  
  info.allText = Object.values(info)
    .filter(v => typeof v === 'string')
    .join(' ')
    .toLowerCase();
    
  return info;
}

function getDataAttributes(input) {
  const dataAttrs = [];
  for (const attr of input.attributes) {
    if (attr.name.startsWith('data-')) {
      dataAttrs.push(attr.value);
    }
  }
  return dataAttrs.join(' ');
}

function getLabelText(input) {
  let labelText = '';
  
  if (input.labels && input.labels.length > 0) {
    labelText = input.labels[0].textContent;
  } else if (input.id) {
    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) {
      labelText = label.textContent;
    }
  }
  
  if (!labelText) {
    let parent = input.parentElement;
    for (let i = 0; i < 5 && parent; i++) {
      const label = parent.querySelector('label, .label, [class*="label"]');
      if (label && !label.querySelector('input, select, textarea')) {
        labelText = label.textContent;
        break;
      }
      
      const textElements = parent.querySelectorAll('span, div, p');
      for (const el of textElements) {
        if (!el.querySelector('input, select, textarea')) {
          const text = el.textContent?.trim();
          if (text && text.length > 2 && text.length < 50) {
            labelText = text;
            break;
          }
        }
      }
      if (labelText) break;
      parent = parent.parentElement;
    }
  }
  
  if (!labelText) {
    const prevSibling = input.previousElementSibling;
    if (prevSibling && !prevSibling.querySelector('input')) {
      labelText = prevSibling.textContent;
    }
  }
  
  return labelText
    .replace(/\*/g, '')
    .replace(/[:\s]+/g, ' ')
    .trim()
    .toLowerCase();
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function findBestMatch(fieldInfo, qaPairs) {
  const fieldKeywords = extractKeywords(fieldInfo.allText);
  let bestMatch = null;
  let bestScore = 0;
  
  for (const qa of qaPairs) {
    const questionKeywords = extractKeywords(qa.question.toLowerCase());
    const score = calculateMatchScore(fieldKeywords, questionKeywords, fieldInfo);
    
    if (score > bestScore && score >= 2) {
      bestScore = score;
      bestMatch = qa;
    }
  }
  
  return bestMatch;
}

function extractKeywords(text) {
  const stopWords = ['what', 'is', 'your', 'the', 'a', 'an', 'do', 'you', 'have', 'are', 'my', 'for', 'to', 'of', 'and', 'or'];
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
  return words.filter(w => w.length > 1 && !stopWords.includes(w));
}

function calculateMatchScore(fieldKeywords, questionKeywords, fieldInfo) {
  let score = 0;
  
  const keywordMappings = {
    'name': ['name', 'fullname', 'full'],
    'firstname': ['first', 'firstname', 'fname', 'given'],
    'lastname': ['last', 'lastname', 'lname', 'surname', 'family'],
    'email': ['email', 'mail', 'e-mail'],
    'phone': ['phone', 'telephone', 'tel', 'mobile', 'cell', 'contact'],
    'address': ['address', 'street', 'addr', 'location'],
    'city': ['city', 'town', 'locality'],
    'state': ['state', 'province', 'region'],
    'zip': ['zip', 'postal', 'postcode'],
    'country': ['country', 'nation'],
    'company': ['company', 'organization', 'organisation', 'employer', 'business', 'firm', 'work'],
    'job': ['job', 'title', 'position', 'role', 'occupation'],
    'linkedin': ['linkedin', 'profile'],
    'website': ['website', 'url', 'web', 'site', 'homepage'],
    'twitter': ['twitter', 'x'],
    'github': ['github']
  };
  
  for (const fk of fieldKeywords) {
    for (const qk of questionKeywords) {
      if (fk === qk) {
        score += 3;
      } else if (fk.includes(qk) || qk.includes(fk)) {
        score += 2;
      }
    }
  }
  
  for (const [category, synonyms] of Object.entries(keywordMappings)) {
    const fieldHasCategory = fieldKeywords.some(k => synonyms.some(s => k.includes(s) || s.includes(k)));
    const questionHasCategory = questionKeywords.some(k => synonyms.some(s => k.includes(s) || s.includes(k)));
    
    if (fieldHasCategory && questionHasCategory) {
      score += 5;
    }
  }
  
  const normalizedLabel = normalizeText(fieldInfo.label);
  const normalizedName = normalizeText(fieldInfo.name);
  const normalizedId = normalizeText(fieldInfo.id);
  
  for (const qk of questionKeywords) {
    if (normalizedLabel.includes(qk) || normalizedName.includes(qk) || normalizedId.includes(qk)) {
      score += 2;
    }
  }
  
  return score;
}

function fillSelectField(select, value) {
  const options = Array.from(select.options);
  const userValue = value.toLowerCase().trim();
  
  let matchingOption = options.find(opt => 
    opt.value.toLowerCase() === userValue || 
    opt.text.toLowerCase().trim() === userValue
  );
  
  if (!matchingOption) {
    matchingOption = options.find(opt => 
      opt.value.toLowerCase().includes(userValue) || 
      userValue.includes(opt.value.toLowerCase()) ||
      opt.text.toLowerCase().includes(userValue) || 
      userValue.includes(opt.text.toLowerCase().trim())
    );
  }
  
  if (!matchingOption) {
    const stateAbbreviations = {
      'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR', 'california': 'CA',
      'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE', 'florida': 'FL', 'georgia': 'GA',
      'hawaii': 'HI', 'idaho': 'ID', 'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA',
      'kansas': 'KS', 'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
      'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS', 'missouri': 'MO',
      'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
      'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', 'ohio': 'OH',
      'oklahoma': 'OK', 'oregon': 'OR', 'pennsylvania': 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
      'south dakota': 'SD', 'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT', 'vermont': 'VT',
      'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV', 'wisconsin': 'WI', 'wyoming': 'WY',
      'singapore': 'SG', 'united states': 'US', 'united kingdom': 'UK', 'canada': 'CA'
    };
    const abbrev = stateAbbreviations[userValue] || value.toUpperCase();
    matchingOption = options.find(opt => 
      opt.value.toUpperCase() === abbrev || 
      opt.text.toUpperCase().trim() === abbrev
    );
  }
  
  if (matchingOption) {
    select.value = matchingOption.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}

function fillRadioField(input, value) {
  const radioGroup = document.querySelectorAll(`input[name="${input.name}"][type="radio"]`);
  let matched = false;
  
  radioGroup.forEach(radio => {
    const radioValue = (radio.value || '').toLowerCase();
    const radioLabel = radio.labels?.[0]?.textContent?.toLowerCase() || '';
    const userValue = value.toLowerCase();
    
    if (radioValue === userValue || 
        radioLabel.includes(userValue) || 
        userValue.includes(radioLabel.trim())) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
      highlightField(radio);
      matched = true;
    }
  });
  
  return matched;
}

function fillCheckboxField(input, value) {
  const lowerValue = value.toLowerCase();
  const shouldCheck = ['yes', 'true', '1', 'on', 'checked'].includes(lowerValue);
  
  if (shouldCheck && !input.checked) {
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}

function highlightField(element) {
  const originalBorder = element.style.border;
  const originalBackground = element.style.background;
  
  element.style.border = '2px solid #667eea';
  element.style.background = '#f0f4ff';
  
  setTimeout(() => {
    element.style.border = originalBorder;
    element.style.background = originalBackground;
  }, 2000);
}

function showNotification(message) {
  const existing = document.querySelector('.ai-form-filler-notification');
  if (existing) existing.remove();
  
  const notification = document.createElement('div');
  notification.className = 'ai-form-filler-notification';
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 16px 24px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 2147483647;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 500;
    animation: slideIn 0.3s ease-out;
  `;
  
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);
