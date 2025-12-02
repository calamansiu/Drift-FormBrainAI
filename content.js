chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fillForm') {
    fillFormFields(request.data);
    sendResponse({ success: true });
  }
  return true;
});

function fillFormFields(data) {
  const fieldMappings = {
    fullName: ['name', 'full-name', 'fullname', 'full_name', 'username', 'user-name', 'contact-name', 'your-name', 'realname', 'displayname', 'nickname'],
    firstName: ['first-name', 'firstname', 'first_name', 'fname', 'given-name', 'givenname', 'first name'],
    lastName: ['last-name', 'lastname', 'last_name', 'lname', 'surname', 'family-name', 'familyname', 'last name'],
    email: ['email', 'e-mail', 'mail', 'email-address', 'user-email', 'emailaddress', 'work-email', 'workemail', 'contact-email'],
    phone: ['phone', 'telephone', 'tel', 'mobile', 'phone-number', 'contact-number', 'phonenumber', 'cell', 'cellphone', 'work-phone', 'workphone', 'mobilephone', 'mobile phone'],
    address: ['address', 'street', 'address-line-1', 'address1', 'street-address', 'addressline1', 'addr', 'location'],
    city: ['city', 'town', 'locality', 'suburb'],
    state: ['state', 'province', 'region', 'county', 'prefecture', 'district'],
    zip: ['zip', 'postal', 'postcode', 'postal-code', 'zipcode', 'zip-code', 'postalcode'],
    country: ['country', 'nation', 'country-name', 'countryname', 'region-country'],
    company: ['company', 'organization', 'organisation', 'employer', 'company-name', 'companyname', 'org', 'business', 'firm', 'workplace', 'employer-name'],
    jobTitle: ['job-title', 'jobtitle', 'job_title', 'position', 'role', 'occupation', 'designation', 'job-role', 'profession', 'job title'],
    websiteUrl: ['website', 'website-url', 'websiteurl', 'url', 'web', 'homepage', 'site', 'company-website', 'companywebsite', 'company website']
  };

  if (data.fullName && !data.firstName && !data.lastName) {
    const nameParts = data.fullName.trim().split(/\s+/);
    if (nameParts.length >= 2) {
      data.firstName = nameParts[0];
      data.lastName = nameParts.slice(1).join(' ');
    } else if (nameParts.length === 1) {
      data.firstName = nameParts[0];
      data.lastName = '';
    }
  }

  const allInputs = document.querySelectorAll('input, textarea, select');
  let filledCount = 0;

  allInputs.forEach(input => {
    if (input.type === 'submit' || input.type === 'button' || input.type === 'hidden' || input.disabled || input.readOnly) {
      return;
    }

    const labelText = getLabelText(input);
    
    const rawIdentifiers = [
      input.name,
      input.id,
      input.placeholder,
      input.getAttribute('aria-label'),
      input.autocomplete,
      input.getAttribute('data-field'),
      input.getAttribute('data-name'),
      input.className,
      labelText
    ].filter(Boolean);
    
    const normalizedIdentifiers = rawIdentifiers.map(id => normalizeForMatching(id));
    const lowerIdentifiers = rawIdentifiers.map(id => id.toLowerCase());

    for (const [dataKey, patterns] of Object.entries(fieldMappings)) {
      if (data[dataKey]) {
        const matched = patterns.some(pattern => {
          const normalizedPattern = normalizeForMatching(pattern);
          return normalizedIdentifiers.some(identifier => 
            identifier.includes(normalizedPattern) || normalizedPattern.includes(identifier)
          ) || lowerIdentifiers.some(identifier =>
            identifier.includes(pattern) || pattern.includes(identifier)
          );
        });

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
    for (let i = 0; i < 4 && parent; i++) {
      const label = parent.querySelector('label, .label, [class*="label"]');
      if (label) {
        labelText = label.textContent;
        break;
      }
      
      const spans = parent.querySelectorAll('span, div');
      for (const el of spans) {
        const text = el.textContent?.trim();
        if (text && text.length < 30 && text.length > 2) {
          labelText = text;
          break;
        }
      }
      if (labelText) break;
      parent = parent.parentElement;
    }
  }
  
  if (!labelText) {
    const prevSibling = input.previousElementSibling;
    if (prevSibling) {
      labelText = prevSibling.textContent;
    }
  }
  
  return labelText
    .toLowerCase()
    .replace(/\*/g, '')
    .replace(/[:\s]+/g, ' ')
    .trim();
}

function normalizeForMatching(text) {
  return text
    .toLowerCase()
    .replace(/[-_\s]+/g, '')
    .replace(/[^a-z0-9]/g, '');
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
