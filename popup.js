const STORAGE_KEY = 'formFillerData';
const QA_STORAGE_KEY = 'formFillerQA';

const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const fillFormBtn = document.getElementById('fill-form-btn');
const saveDataBtn = document.getElementById('save-data-btn');
const fillStatus = document.getElementById('fill-status');
const dataStatus = document.getElementById('data-status');
const extractBtn = document.getElementById('extract-btn');
const dataDump = document.getElementById('data-dump');
const extractStatus = document.getElementById('extract-status');
const qaSection = document.getElementById('qa-section');
const addQaBtn = document.getElementById('add-qa-btn');
const newQuestionInput = document.getElementById('new-question');
const newAnswerInput = document.getElementById('new-answer');
const customQaList = document.getElementById('custom-qa-list');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const targetTab = tab.dataset.tab;
    
    tabs.forEach(t => t.classList.remove('active'));
    tabContents.forEach(tc => tc.classList.remove('active'));
    
    tab.classList.add('active');
    document.getElementById(`${targetTab}-tab`).classList.add('active');
  });
});

async function loadStoredData() {
  const result = await chrome.storage.local.get([STORAGE_KEY]);
  const data = result[STORAGE_KEY] || {};
  
  document.getElementById('full-name').value = data.fullName || '';
  document.getElementById('email').value = data.email || '';
  document.getElementById('phone').value = data.phone || '';
  document.getElementById('address').value = data.address || '';
  document.getElementById('city').value = data.city || '';
  document.getElementById('state').value = data.state || '';
  document.getElementById('zip').value = data.zip || '';
  document.getElementById('country').value = data.country || '';
  document.getElementById('company').value = data.company || '';
  document.getElementById('job-title').value = data.jobTitle || '';
}

async function saveData() {
  const data = {
    fullName: document.getElementById('full-name').value,
    email: document.getElementById('email').value,
    phone: document.getElementById('phone').value,
    address: document.getElementById('address').value,
    city: document.getElementById('city').value,
    state: document.getElementById('state').value,
    zip: document.getElementById('zip').value,
    country: document.getElementById('country').value,
    company: document.getElementById('company').value,
    jobTitle: document.getElementById('job-title').value
  };
  
  await chrome.storage.local.set({ [STORAGE_KEY]: data });
  showDataStatus('Data saved successfully!', 'success');
}

function showStatus(message, type) {
  fillStatus.textContent = message;
  fillStatus.className = `status-message ${type}`;
  fillStatus.style.display = 'block';
  setTimeout(() => {
    fillStatus.style.display = 'none';
    fillStatus.className = 'status-message';
  }, 3000);
}

async function fillCurrentForm() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const result = await chrome.storage.local.get([STORAGE_KEY]);
    const data = result[STORAGE_KEY];
    
    if (!data || Object.keys(data).length === 0) {
      showStatus('No data stored. Please add your information first.', 'error');
      return;
    }
    
    await chrome.tabs.sendMessage(tab.id, {
      action: 'fillForm',
      data: data
    });
    
    showStatus('Form filled successfully!', 'success');
  } catch (error) {
    console.error('Error filling form:', error);
    showStatus('Error filling form. Make sure you are on a webpage with a form.', 'error');
  }
}

async function extractDataFromText() {
  const textData = dataDump.value.trim();
  
  if (!textData) {
    showExtractStatus('Please paste some text to extract data from.', 'error');
    return;
  }
  
  extractBtn.disabled = true;
  extractBtn.textContent = 'Extracting...';
  showExtractStatus('Processing your text with AI...', 'success');
  qaSection.innerHTML = '';
  
  try {
    const response = await fetch('http://localhost:3000/extract', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ textData: textData })
    });
    
    if (!response.ok) {
      throw new Error('Failed to extract data');
    }
    
    const result = await response.json();
    
    if (result.extractedData) {
      const existingResult = await chrome.storage.local.get([STORAGE_KEY]);
      const existingData = existingResult[STORAGE_KEY] || {};
      
      const mergedData = { ...existingData };
      const updatedFields = [];
      
      for (const [key, value] of Object.entries(result.extractedData)) {
        if (value && value.toString().trim() !== '') {
          const existingValue = existingData[key];
          if (existingValue !== value) {
            mergedData[key] = value;
            updatedFields.push(key);
          }
        }
      }
      
      await chrome.storage.local.set({ [STORAGE_KEY]: mergedData });
      await loadStoredData();
      
      const previewDiv = document.createElement('div');
      previewDiv.className = 'extracted-data-preview';
      if (updatedFields.length > 0) {
        previewDiv.innerHTML = `
          <h4>Data Extracted & Saved!</h4>
          <p>Updated ${updatedFields.length} field(s): ${updatedFields.join(', ')}</p>
          <p>Your existing data has been preserved.</p>
        `;
      } else {
        previewDiv.innerHTML = `
          <h4>Extraction Complete!</h4>
          <p>No new data found or all fields already match.</p>
          <p>Your existing data remains unchanged.</p>
        `;
      }
      qaSection.appendChild(previewDiv);
    }
    
    if (result.questions && result.questions.length > 0) {
      const qaResult = await chrome.storage.local.get([QA_STORAGE_KEY]);
      const existingQA = qaResult[QA_STORAGE_KEY] || [];
      
      result.questions.forEach(qa => {
        const qaItem = document.createElement('div');
        qaItem.className = 'qa-item';
        qaItem.innerHTML = `
          <div class="qa-question">Q: ${qa.question}</div>
          <div class="qa-answer">A: ${qa.answer}</div>
          <button class="save-qa-btn" data-question="${encodeURIComponent(qa.question)}" data-answer="${encodeURIComponent(qa.answer)}">Save to My Q&A</button>
        `;
        qaSection.appendChild(qaItem);
      });
      
      document.querySelectorAll('.save-qa-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const question = decodeURIComponent(e.target.dataset.question);
          const answer = decodeURIComponent(e.target.dataset.answer);
          await addCustomQA(question, answer, true);
          e.target.textContent = 'Saved!';
          e.target.disabled = true;
        });
      });
    }
    
    showExtractStatus('Data extracted successfully!', 'success');
  } catch (error) {
    console.error('Extract error:', error);
    showExtractStatus('Error extracting data. Make sure the backend server is running.', 'error');
  } finally {
    extractBtn.disabled = false;
    extractBtn.innerHTML = '<span class="btn-icon">🧠</span> Extract Data';
  }
}

function showExtractStatus(message, type) {
  extractStatus.textContent = message;
  extractStatus.className = `status-message ${type}`;
  extractStatus.style.display = 'block';
  setTimeout(() => {
    extractStatus.style.display = 'none';
    extractStatus.className = 'status-message';
  }, 5000);
}

function showDataStatus(message, type) {
  dataStatus.textContent = message;
  dataStatus.className = `status-message ${type}`;
  dataStatus.style.display = 'block';
  setTimeout(() => {
    dataStatus.style.display = 'none';
    dataStatus.className = 'status-message';
  }, 3000);
}

async function loadCustomQA() {
  const result = await chrome.storage.local.get([QA_STORAGE_KEY]);
  const qaList = result[QA_STORAGE_KEY] || [];
  renderCustomQAList(qaList);
}

function renderCustomQAList(qaList) {
  customQaList.innerHTML = '';
  
  if (qaList.length === 0) {
    customQaList.innerHTML = '<p class="empty-qa-message">No custom Q&A pairs yet. Add one above or extract from text!</p>';
    return;
  }
  
  qaList.forEach((qa, index) => {
    const qaItem = document.createElement('div');
    qaItem.className = 'custom-qa-item';
    qaItem.innerHTML = `
      <div class="qa-content">
        <div class="qa-question">Q: ${qa.question}</div>
        <div class="qa-answer">A: ${qa.answer}</div>
      </div>
      <button class="delete-qa-btn" data-index="${index}" title="Delete this Q&A">×</button>
    `;
    customQaList.appendChild(qaItem);
  });
  
  document.querySelectorAll('.delete-qa-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const index = parseInt(e.target.dataset.index);
      await deleteCustomQA(index);
    });
  });
}

async function addCustomQA(question, answer, fromExtract = false) {
  if (!question || !answer) {
    if (fromExtract) {
      showExtractStatus('Please enter both a question and answer.', 'error');
    } else {
      showDataStatus('Please enter both a question and answer.', 'error');
    }
    return;
  }
  
  const result = await chrome.storage.local.get([QA_STORAGE_KEY]);
  const qaList = result[QA_STORAGE_KEY] || [];
  
  qaList.push({ question, answer, createdAt: Date.now() });
  
  await chrome.storage.local.set({ [QA_STORAGE_KEY]: qaList });
  await loadCustomQA();
  
  if (!fromExtract) {
    newQuestionInput.value = '';
    newAnswerInput.value = '';
    showDataStatus('Q&A pair added!', 'success');
  }
}

async function deleteCustomQA(index) {
  const result = await chrome.storage.local.get([QA_STORAGE_KEY]);
  const qaList = result[QA_STORAGE_KEY] || [];
  
  qaList.splice(index, 1);
  
  await chrome.storage.local.set({ [QA_STORAGE_KEY]: qaList });
  await loadCustomQA();
  
  showDataStatus('Q&A pair deleted.', 'success');
}

function handleAddQA() {
  const question = newQuestionInput.value.trim();
  const answer = newAnswerInput.value.trim();
  addCustomQA(question, answer);
}

fillFormBtn.addEventListener('click', fillCurrentForm);
saveDataBtn.addEventListener('click', saveData);
extractBtn.addEventListener('click', extractDataFromText);
addQaBtn.addEventListener('click', handleAddQA);

newAnswerInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleAddQA();
  }
});

loadStoredData();
loadCustomQA();
