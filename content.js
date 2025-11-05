chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fillForm') {
    fillFormFields(request.data);
    sendResponse({ success: true });
  }
  return true;
});

function fillFormFields(data) {
  const fieldMappings = {
    fullName: ['name', 'full-name', 'fullname', 'full_name', 'username', 'user-name', 'contact-name'],
    email: ['email', 'e-mail', 'mail', 'email-address', 'user-email'],
    phone: ['phone', 'telephone', 'tel', 'mobile', 'phone-number', 'contact-number'],
    address: ['address', 'street', 'address-line-1', 'address1', 'street-address'],
    city: ['city', 'town', 'locality'],
    state: ['state', 'province', 'region', 'county'],
    zip: ['zip', 'postal', 'postcode', 'postal-code', 'zipcode', 'zip-code'],
    country: ['country', 'nation'],
    company: ['company', 'organization', 'organisation', 'employer', 'company-name'],
    jobTitle: ['job-title', 'title', 'position', 'role', 'occupation']
  };

  const allInputs = document.querySelectorAll('input, textarea, select');
  let filledCount = 0;

  allInputs.forEach(input => {
    if (input.type === 'submit' || input.type === 'button' || input.type === 'hidden' || input.disabled || input.readOnly) {
      return;
    }

    const fieldIdentifiers = [
      input.name?.toLowerCase(),
      input.id?.toLowerCase(),
      input.placeholder?.toLowerCase(),
      input.getAttribute('aria-label')?.toLowerCase(),
      input.autocomplete?.toLowerCase()
    ].filter(Boolean);

    for (const [dataKey, patterns] of Object.entries(fieldMappings)) {
      if (data[dataKey]) {
        const matched = patterns.some(pattern => 
          fieldIdentifiers.some(identifier => 
            identifier.includes(pattern) || pattern.includes(identifier)
          )
        );

        if (matched) {
          const value = data[dataKey];
          
          if (input.tagName === 'SELECT') {
            const options = Array.from(input.options);
            const userValue = value.toLowerCase();
            
            let matchingOption = options.find(opt => 
              opt.value.toLowerCase() === userValue || 
              opt.text.toLowerCase() === userValue
            );
            
            if (!matchingOption) {
              matchingOption = options.find(opt => 
                opt.value.toLowerCase().includes(userValue) || 
                userValue.includes(opt.value.toLowerCase()) ||
                opt.text.toLowerCase().includes(userValue) || 
                userValue.includes(opt.text.toLowerCase())
              );
            }
            
            if (!matchingOption && dataKey === 'state') {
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
                'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV', 'wisconsin': 'WI', 'wyoming': 'WY'
              };
              const abbrev = stateAbbreviations[userValue] || value.toUpperCase();
              matchingOption = options.find(opt => 
                opt.value.toUpperCase() === abbrev || 
                opt.text.toUpperCase() === abbrev
              );
            }
            
            if (matchingOption) {
              input.value = matchingOption.value;
              filledCount++;
            }
          } else if (input.type === 'radio') {
            const radioGroup = document.querySelectorAll(`input[name="${input.name}"][type="radio"]`);
            let matchedRadio = null;
            
            radioGroup.forEach(radio => {
              const radioValue = (radio.value || '').toLowerCase();
              const radioLabel = radio.labels?.[0]?.textContent?.toLowerCase() || '';
              const userValue = value.toLowerCase();
              
              if (radioValue === userValue || radioLabel.includes(userValue) || userValue.includes(radioLabel)) {
                matchedRadio = radio;
              }
            });
            
            if (matchedRadio) {
              matchedRadio.checked = true;
              matchedRadio.dispatchEvent(new Event('change', { bubbles: true }));
              highlightField(matchedRadio);
              filledCount++;
              return;
            }
          } else {
            input.value = value;
            filledCount++;
          }
          
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          
          highlightField(input);
          break;
        }
      }
    }
  });

  if (filledCount > 0) {
    showNotification(`Successfully filled ${filledCount} field(s)`);
  } else {
    showNotification('No matching fields found on this page');
  }
}

function highlightField(element) {
  const originalBorder = element.style.border;
  const originalBackground = element.style.background;
  
  element.style.border = '2px solid #667eea';
  element.style.background = '#f0f4ff';
  
  setTimeout(() => {
    element.style.border = originalBorder;
    element.style.background = originalBackground;
  }, 1500);
}

function showNotification(message) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 16px 24px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 10000;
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
      transform: translateX(400px);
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
      transform: translateX(400px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);
