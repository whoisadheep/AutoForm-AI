/**
 * Pre-formatted prompt for extracting profile & memories from ChatGPT, Gemini, Claude, etc.
 * Specially formatted for neutral 3rd-person phrasing and direct AutoForm parsing.
 */
const MEMORY_EXPORT_PROMPT = `You are helping me export my profile and context to AutoForm AI, an intelligent form-filling assistant. Your job is to review our past conversations, stored memory, and user profile, and summarize everything you know about me into a structured format for forms, applications, and surveys.

Guidelines:
- In the output, avoid using first-person pronouns (I, my, me, mine) and second-person pronouns (you, your, yours). Refer to the subject neutrally as "the user" or use factual statements.
- Output ONLY the structured information below. Do not include any conversational filler, intro greetings, or sign-offs.
- If any contact detail or link is unknown or was never mentioned, leave it blank. Do not invent details.

Format your output exactly as follows:

--- IDENTITY & CONTACT ---
Full Name: 
Email: 
Phone: 
Location / Residence: 
GitHub: 
LinkedIn: 
Portfolio / Website: 
Twitter / X: 

--- EDUCATION & ACADEMICS ---
University / Institution: 
College / Campus: 
Degree: 
Major / Field of Study: 
Current Year of Study: 
Graduation Year: 
GPA: 
Roll / Register Number / USN: 

--- WORK EXPERIENCE & ROLES ---
(List each role or past position as a bullet point. Include company/organization, title, key responsibilities, and achievements.)
* Role at [Organization]: [Details of work, achievements, and impact]

--- PROJECTS & ACCOMPLISHMENTS ---
(List notable projects, open-source work, apps, or hackathons.)
* Project [Name]: [What was built, technologies used, and outcomes]

--- SKILLS & TOOLS ---
(List technical skills, programming languages, frameworks, domain expertise, and tools.)
* Technical Stack & Skills: [Languages, frameworks, tools, proficiencies]

--- PERSPECTIVES, PREFERENCES & VALUES ---
(Summarize core values, career goals, preferred work styles, problem-solving philosophies, and standard application viewpoints that help answer open-ended form questions like "Why you?", "Describe a challenge", etc.)
* Perspective: [Beliefs, work philosophy, career goals, or communication preferences]

--- ADDITIONAL BACKGROUND ---
(Any other sustained facts, hobbies, or unique context remembered about the user.)
* Background: [Additional relevant details]

Imported from: <ChatGPT / Gemini / Claude / etc.>`;

// Default schema
const defaultProfile = {
  identity: { fullName: "", email: "", phone: "", whatsapp: "", location: "" },
  links: { linkedin: "", github: "", portfolio: "", twitter: "" },
  education: { university: "", college: "", degree: "", major: "", currentYear: "", graduationYear: "", gpa: "", rollNumber: "" },
  snippets: [],
  customFields: [],
  rawImport: "",
  updatedAt: new Date().toISOString()
};

let memoryProfile = JSON.parse(JSON.stringify(defaultProfile));
let saveTimeout = null;

document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  setupEventListeners();
  renderSnippets();
  renderCustomFields();
  loadAccountStatus();
});

async function loadData() {
  const data = await chrome.storage.local.get('memoryProfile');
  if (data.memoryProfile) {
    memoryProfile = { ...defaultProfile, ...data.memoryProfile };
    // Deep merge to ensure all keys exist
    memoryProfile.identity = { ...defaultProfile.identity, ...(data.memoryProfile.identity || {}) };
    memoryProfile.links = { ...defaultProfile.links, ...(data.memoryProfile.links || {}) };
    memoryProfile.education = { ...defaultProfile.education, ...(data.memoryProfile.education || {}) };
    memoryProfile.snippets = data.memoryProfile.snippets || [];
    memoryProfile.customFields = Array.isArray(data.memoryProfile.customFields) ? data.memoryProfile.customFields : [];
  }
  
  // Populate form
  const inputs = document.querySelectorAll('input[data-group], textarea[data-group]');
  inputs.forEach(input => {
    const group = input.dataset.group;
    const field = input.dataset.field;
    if (memoryProfile[group] && memoryProfile[group][field] !== undefined) {
      input.value = memoryProfile[group][field];
    }
  });
  
    updateSnippetCount();
    loadStoredResume();
    loadStoredPhotoAndSig();
}

function setupEventListeners() {
  // Auto-save for all inputs
  const inputs = document.querySelectorAll('input[data-group], textarea[data-group]');
  inputs.forEach(input => {
    input.addEventListener('input', (e) => {
      const group = e.target.dataset.group;
      const field = e.target.dataset.field;
      memoryProfile[group][field] = e.target.value;
      debounceSave();
    });
  });

  // Resume Vault File Upload Listeners
  const dropzone = document.getElementById('resumeDropzone');
  const fileInput = document.getElementById('resumeFileInput');
  const btnBrowse = document.getElementById('btnBrowseResume');
  const btnReplace = document.getElementById('btnReplaceResume');
  const btnRemove = document.getElementById('btnRemoveResume');
  const btnDownload = document.getElementById('btnDownloadStoredResume');

  if (dropzone && fileInput) {
    if (btnBrowse) {
      btnBrowse.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
      });
    }

    dropzone.addEventListener('click', () => {
      fileInput.click();
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleResumeFileUpload(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleResumeFileUpload(e.target.files[0]);
      }
    });
  }

  if (btnReplace && fileInput) {
    btnReplace.addEventListener('click', () => {
      fileInput.click();
    });
  }

  if (btnRemove) {
    btnRemove.addEventListener('click', async () => {
      if (confirm('Are you sure you want to remove your stored resume from AutoForm AI?')) {
        await chrome.storage.local.remove(['storedResume']);
        renderStoredResumeUI(null);
        showSaveStatus('Stored resume removed');
      }
    });
  }

  if (btnDownload) {
    btnDownload.addEventListener('click', () => {
      chrome.storage.local.get(['storedResume'], (data) => {
        if (data.storedResume && data.storedResume.dataUrl) {
          const a = document.createElement('a');
          a.href = data.storedResume.dataUrl;
          a.download = data.storedResume.fileName || 'Resume.pdf';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } else {
          showSaveStatus('No resume file stored to download');
        }
      });
    });
  }

  document.getElementById('btnImport').addEventListener('click', handleImport);
  document.getElementById('btnClearAll').addEventListener('click', handleClearAll);

  // Segmented Tab Navigation
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  function switchTab(targetId) {
    const btn = document.querySelector(`.tab-btn[data-tab="${targetId}"]`);
    if (!btn) return;
    tabBtns.forEach(b => b.classList.remove('active'));
    tabPanels.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const targetPanel = document.getElementById(targetId);
    if (targetPanel) targetPanel.classList.add('active');
    btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + targetId);
    }
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Handle direct tab deep-linking via URL hash (e.g. options.html#tab-account)
  const initialHash = window.location.hash ? window.location.hash.replace('#', '') : null;
  if (initialHash && document.getElementById(initialHash)) {
    switchTab(initialHash);
  }

  // Snippet Category Filter Pills
  const filterPills = document.querySelectorAll('.filter-pill');
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentFilter = pill.dataset.category || 'all';
      renderSnippets();
    });
  });

  // Quick Prompt Export buttons
  const btnCopyPrompt = document.getElementById('btnCopyPrompt');
  if (btnCopyPrompt) btnCopyPrompt.addEventListener('click', copyPromptToClipboard);

  const btnTogglePreview = document.getElementById('btnTogglePromptPreview');
  if (btnTogglePreview) btnTogglePreview.addEventListener('click', togglePromptPreview);

  const btnCopyFromPreview = document.getElementById('btnCopyFromPreview');
  if (btnCopyFromPreview) btnCopyFromPreview.addEventListener('click', copyPromptToClipboard);
  
  document.getElementById('btnShowAddSnippet').addEventListener('click', () => {
    clearSnippetForm();
    document.getElementById('snippetFormContainer').classList.remove('hidden');
  });
  
  document.getElementById('btnCancelSnippet').addEventListener('click', () => {
    document.getElementById('snippetFormContainer').classList.add('hidden');
  });
  
  document.getElementById('btnSaveSnippet').addEventListener('click', handleSaveSnippet);

  // Photo & Signature Vault Listeners
  const btnUploadPhoto = document.getElementById('btnUploadPhoto');
  const photoFileInput = document.getElementById('photoFileInput');
  const btnRemovePhoto = document.getElementById('btnRemovePhoto');

  if (btnUploadPhoto && photoFileInput) {
    btnUploadPhoto.addEventListener('click', () => photoFileInput.click());
    photoFileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const storedPhoto = {
          name: file.name,
          type: file.type || 'image/jpeg',
          size: file.size,
          dataUrl: reader.result,
          uploadedAt: new Date().toISOString()
        };
        await chrome.storage.local.set({ storedPhoto });
        renderPhotoUI(storedPhoto);
        showSaveStatus('Passport photograph saved to vault');
      };
      reader.readAsDataURL(file);
    });
  }

  if (btnRemovePhoto) {
    btnRemovePhoto.addEventListener('click', async () => {
      await chrome.storage.local.remove(['storedPhoto']);
      renderPhotoUI(null);
      showSaveStatus('Photograph removed');
    });
  }

  const btnUploadSig = document.getElementById('btnUploadSig');
  const sigFileInput = document.getElementById('sigFileInput');
  const btnRemoveSig = document.getElementById('btnRemoveSig');

  if (btnUploadSig && sigFileInput) {
    btnUploadSig.addEventListener('click', () => sigFileInput.click());
    sigFileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const storedSignature = {
          name: file.name,
          type: file.type || 'image/jpeg',
          size: file.size,
          dataUrl: reader.result,
          uploadedAt: new Date().toISOString()
        };
        await chrome.storage.local.set({ storedSignature });
        renderSigUI(storedSignature);
        showSaveStatus('Signature saved to vault');
      };
      reader.readAsDataURL(file);
    });
  }

  if (btnRemoveSig) {
    btnRemoveSig.addEventListener('click', async () => {
      await chrome.storage.local.remove(['storedSignature']);
      renderSigUI(null);
      showSaveStatus('Signature removed');
    });
  }

  // Custom Fields Button Listener
  const btnAddCustomField = document.getElementById('btnAddCustomField');
  if (btnAddCustomField) {
    btnAddCustomField.addEventListener('click', () => {
      addCustomField();
    });
  }
}

// ---------------------------------------------------------------------------
// Photo & Signature Vault Renderers
// ---------------------------------------------------------------------------

function loadStoredPhotoAndSig() {
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(['storedPhoto', 'storedSignature'], (data) => {
      renderPhotoUI(data.storedPhoto);
      renderSigUI(data.storedSignature);
    });
  }
}

function renderPhotoUI(photo) {
  const previewContainer = document.getElementById('photoPreviewContainer');
  const previewImg = document.getElementById('photoPreviewImg');
  const btnRemove = document.getElementById('btnRemovePhoto');
  const btnUpload = document.getElementById('btnUploadPhoto');
  if (!previewContainer || !previewImg) return;

  if (photo && photo.dataUrl) {
    previewImg.src = photo.dataUrl;
    previewContainer.style.display = 'block';
    if (btnRemove) btnRemove.style.display = 'inline-block';
    if (btnUpload) btnUpload.textContent = 'Replace Photo';
  } else {
    previewContainer.style.display = 'none';
    if (btnRemove) btnRemove.style.display = 'none';
    if (btnUpload) btnUpload.textContent = 'Choose Photo';
  }
}

function renderSigUI(sig) {
  const previewContainer = document.getElementById('sigPreviewContainer');
  const previewImg = document.getElementById('sigPreviewImg');
  const btnRemove = document.getElementById('btnRemoveSig');
  const btnUpload = document.getElementById('btnUploadSig');
  if (!previewContainer || !previewImg) return;

  if (sig && sig.dataUrl) {
    previewImg.src = sig.dataUrl;
    previewContainer.style.display = 'block';
    if (btnRemove) btnRemove.style.display = 'inline-block';
    if (btnUpload) btnUpload.textContent = 'Replace Signature';
  } else {
    previewContainer.style.display = 'none';
    if (btnRemove) btnRemove.style.display = 'none';
    if (btnUpload) btnUpload.textContent = 'Choose Signature';
  }
}

// ---------------------------------------------------------------------------
// Custom User-Defined Fields & Key-Value Vault
// ---------------------------------------------------------------------------

function renderCustomFields() {
  const container = document.getElementById('customFieldsList');
  const emptyState = document.getElementById('customFieldsEmpty');
  if (!container) return;

  const fields = memoryProfile.customFields || [];
  container.innerHTML = '';

  if (fields.length === 0) {
    if (emptyState) emptyState.style.display = 'block';
    return;
  }
  if (emptyState) emptyState.style.display = 'none';

  fields.forEach((cf) => {
    const row = document.createElement('div');
    row.className = 'custom-field-row';
    row.dataset.id = cf.id;
    row.style.cssText = 'display: flex; gap: 10px; align-items: center; background: rgba(255,255,255,0.02); padding: 8px 12px; border-radius: 6px; border: 1px solid var(--border-color, #333);';

    const col1 = document.createElement('div');
    col1.style.flex = '1';
    const labelTitle = document.createElement('label');
    labelTitle.style.cssText = 'font-size: 11px; color: var(--text-muted, #888); display: block; margin-bottom: 2px;';
    labelTitle.textContent = 'Field Label / Question';
    const labelInput = document.createElement('input');
    labelInput.type = 'text';
    labelInput.className = 'cf-label-input';
    labelInput.value = cf.label || '';
    labelInput.placeholder = 'e.g. Blood Group, Driving License';
    labelInput.style.width = '100%';
    col1.appendChild(labelTitle);
    col1.appendChild(labelInput);

    const col2 = document.createElement('div');
    col2.style.flex = '1.5';
    const valTitle = document.createElement('label');
    valTitle.style.cssText = 'font-size: 11px; color: var(--text-muted, #888); display: block; margin-bottom: 2px;';
    valTitle.textContent = 'Your Value / Answer';
    const valInput = document.createElement('input');
    valInput.type = 'text';
    valInput.className = 'cf-value-input';
    valInput.value = cf.value || '';
    valInput.placeholder = 'e.g. O+, DL-0420110012345';
    valInput.style.width = '100%';
    col2.appendChild(valTitle);
    col2.appendChild(valInput);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger-subtle btn-small cf-delete-btn';
    delBtn.title = 'Delete custom field';
    delBtn.style.marginTop = '14px';
    delBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      </svg>
    `;

    labelInput.addEventListener('input', (e) => {
      cf.label = e.target.value;
      debounceSave();
    });

    valInput.addEventListener('input', (e) => {
      cf.value = e.target.value;
      debounceSave();
    });

    delBtn.addEventListener('click', () => {
      removeCustomField(cf.id);
    });

    row.appendChild(col1);
    row.appendChild(col2);
    row.appendChild(delBtn);
    container.appendChild(row);
  });
}

function addCustomField(label = '', value = '') {
  if (!memoryProfile.customFields) memoryProfile.customFields = [];
  const newField = {
    id: 'cf_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    label: label,
    value: value
  };
  memoryProfile.customFields.push(newField);
  renderCustomFields();
  debounceSave();

  setTimeout(() => {
    const lastRow = document.querySelector(`.custom-field-row[data-id="${newField.id}"] .cf-label-input`);
    if (lastRow) lastRow.focus();
  }, 50);
}

function removeCustomField(id) {
  if (!memoryProfile.customFields) return;
  memoryProfile.customFields = memoryProfile.customFields.filter(cf => cf.id !== id);
  renderCustomFields();
  debounceSave();
  showSaveStatus('Custom field removed');
}

// ---------------------------------------------------------------------------
// Resume Vault & Smart Document Uploader
// ---------------------------------------------------------------------------

function loadStoredResume() {
  chrome.storage.local.get(['storedResume'], (data) => {
    renderStoredResumeUI(data.storedResume || null);
  });
}

function renderStoredResumeUI(storedResume) {
  const dropzone = document.getElementById('resumeDropzone');
  const card = document.getElementById('storedResumeCard');
  const nameEl = document.getElementById('storedResumeFileName');
  const sizeEl = document.getElementById('storedResumeFileSize');
  const dateEl = document.getElementById('storedResumeUploadedAt');
  const countEl = document.getElementById('storedResumeExtractedCount');

  if (!dropzone || !card) return;

  if (storedResume && storedResume.fileName) {
    dropzone.classList.add('hidden');
    card.classList.remove('hidden');

    if (nameEl) nameEl.textContent = storedResume.fileName;
    if (sizeEl) sizeEl.textContent = storedResume.fileSize ? `${Math.round(storedResume.fileSize / 1024)} KB` : '';
    if (dateEl && storedResume.uploadedAt) {
      const d = new Date(storedResume.uploadedAt);
      dateEl.textContent = d.toLocaleDateString();
    }
    if (countEl) {
      countEl.textContent = storedResume.fieldsExtracted ? `${storedResume.fieldsExtracted} fields extracted` : 'Profile synced';
    }
  } else {
    card.classList.add('hidden');
    dropzone.classList.remove('hidden');
  }
}

async function handleResumeFileUpload(file) {
  if (!file) return;

  const dropzoneContent = document.querySelector('.dropzone-content');
  const progressBox = document.getElementById('resumeUploadProgress');
  const statusText = document.getElementById('resumeUploadStatusText');

  if (dropzoneContent) dropzoneContent.classList.add('hidden');
  if (progressBox) progressBox.classList.remove('hidden');
  if (statusText) statusText.textContent = 'Extracting resume text...';

  try {
    // 1. Convert file to Base64 data URL for storage & auto-attaching
    const extractor = (typeof ResumeExtractor !== 'undefined' ? ResumeExtractor : (globalThis.ResumeExtractor || {}));
    let dataUrl = '';
    if (typeof extractor.fileToDataUrl === 'function') {
      dataUrl = await extractor.fileToDataUrl(file);
    } else {
      dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    // 2. Extract plain text from document
    let extractedText = '';
    if (typeof extractor.extractTextFromFile === 'function') {
      const res = await extractor.extractTextFromFile(file);
      extractedText = res.text || '';
    } else if (typeof file.text === 'function') {
      extractedText = await file.text();
    }

    if (statusText) statusText.textContent = 'Parsing profile with AI...';

    // 3. Parse resume with AI backend or local fallback
    let parsedProfile = null;
    let extractedCount = 0;

    const bgRes = await new Promise((resolve) => {
      chrome.runtime.sendMessage({
        action: "PARSE_RESUME",
        resumeText: extractedText,
        fileName: file.name
      }, res => {
        if (chrome.runtime.lastError || !res || !res.success) {
          resolve(null);
        } else {
          resolve(res.profile);
        }
      });
    });

    if (bgRes) {
      parsedProfile = bgRes;
    } else if (typeof extractor.parseResumeStructure === 'function') {
      parsedProfile = extractor.parseResumeStructure(extractedText, file.name);
    }

    // 4. Merge extracted data into user memoryProfile
    if (parsedProfile) {
      if (parsedProfile.identity) {
        Object.entries(parsedProfile.identity).forEach(([k, v]) => {
          if (v && (!memoryProfile.identity[k] || !memoryProfile.identity[k].trim())) {
            memoryProfile.identity[k] = v;
            extractedCount++;
          }
        });
      }
      if (parsedProfile.links) {
        Object.entries(parsedProfile.links).forEach(([k, v]) => {
          if (v && (!memoryProfile.links[k] || !memoryProfile.links[k].trim())) {
            memoryProfile.links[k] = v;
            extractedCount++;
          }
        });
      }
      if (parsedProfile.education) {
        Object.entries(parsedProfile.education).forEach(([k, v]) => {
          if (v && (!memoryProfile.education[k] || !memoryProfile.education[k].trim())) {
            memoryProfile.education[k] = v;
            extractedCount++;
          }
        });
      }
      if (Array.isArray(parsedProfile.snippets) && parsedProfile.snippets.length > 0) {
        parsedProfile.snippets.forEach(s => {
          if (s.content && !memoryProfile.snippets.some(exist => exist.title === s.title)) {
            memoryProfile.snippets.push({
              id: s.id || ('snippet-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6)),
              category: s.category || 'experience',
              title: s.title || 'Resume Milestone',
              content: s.content,
              tags: s.tags || [],
              createdAt: new Date().toISOString()
            });
            extractedCount++;
          }
        });
      }
    }

    // 5. Store resume file object in chrome.storage.local
    const storedResume = {
      id: 'resume-' + Date.now(),
      fileName: file.name,
      fileType: file.type || 'application/pdf',
      fileSize: file.size,
      lastModified: file.lastModified,
      dataUrl,
      rawText: extractedText.slice(0, 10000),
      fieldsExtracted: extractedCount,
      uploadedAt: new Date().toISOString()
    };

    await chrome.storage.local.set({ storedResume, memoryProfile });

    // 6. Refresh UI
    renderStoredResumeUI(storedResume);
    renderSnippets();
    updateSnippetCount();

    // Reload input values in Profile Details tab
    const inputs = document.querySelectorAll('input[data-group], textarea[data-group]');
    inputs.forEach(input => {
      const group = input.dataset.group;
      const field = input.dataset.field;
      if (memoryProfile[group] && memoryProfile[group][field] !== undefined) {
        input.value = memoryProfile[group][field];
      }
    });

    showSaveStatus(`Resume saved! ${extractedCount} profile fields extracted ✓`);

  } catch (err) {
    console.error('[AutoForm Resume Upload Error]:', err);
    showSaveStatus('Failed to parse resume: ' + err.message);
  } finally {
    if (dropzoneContent) dropzoneContent.classList.remove('hidden');
    if (progressBox) progressBox.classList.add('hidden');
  }
}

/**
 * Copies the AutoForm AI export prompt to clipboard with visual feedback.
 */
function copyPromptToClipboard() {
  const textEl = document.getElementById('copyPromptText');
  const origText = textEl ? textEl.textContent : 'Copy Export Prompt';

  const onCopied = () => {
    if (textEl) textEl.textContent = 'Copied! ✓';
    showSaveStatus('Prompt copied to clipboard! ✓');
    setTimeout(() => {
      if (textEl) textEl.textContent = origText;
    }, 2500);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(MEMORY_EXPORT_PROMPT).then(onCopied).catch(() => {
      fallbackCopyPrompt(onCopied);
    });
  } else {
    fallbackCopyPrompt(onCopied);
  }
}

function fallbackCopyPrompt(callback) {
  const ta = document.createElement('textarea');
  ta.value = MEMORY_EXPORT_PROMPT;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    if (callback) callback();
  } catch (_) {
    showSaveStatus('Could not copy automatically');
  }
  document.body.removeChild(ta);
}

/**
 * Toggles the export prompt preview box visibility.
 */
function togglePromptPreview() {
  const box = document.getElementById('promptPreviewBox');
  const toggleBtn = document.getElementById('togglePromptText');
  const preview = document.getElementById('promptPreviewContent');
  if (!box) return;

  if (box.classList.contains('hidden')) {
    if (preview) preview.textContent = MEMORY_EXPORT_PROMPT;
    box.classList.remove('hidden');
    if (toggleBtn) toggleBtn.textContent = 'Hide Prompt';
  } else {
    box.classList.add('hidden');
    if (toggleBtn) toggleBtn.textContent = 'View Prompt';
  }
}

function debounceSave() {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(saveData, 500);
}

async function saveData() {
  memoryProfile.updatedAt = new Date().toISOString();
  await chrome.storage.local.set({ memoryProfile });
  showSaveStatus();
}

function showSaveStatus(customMsg = 'Saved ✓') {
  const status = document.getElementById('saveStatus');
  if (!status) return;
  status.textContent = customMsg;
  status.classList.add('visible');
  setTimeout(() => {
    status.classList.remove('visible');
    setTimeout(() => { status.textContent = 'Saved ✓'; }, 300);
  }, 2500);
}

function handleImport() {
  const rawText = document.getElementById('importText').value;
  if (!rawText.trim()) return;

  const previousCount = memoryProfile.snippets.length;
  parseImportedText(rawText);
  document.getElementById('importText').value = '';

  // Reload form UI
  const inputs = document.querySelectorAll('input[data-group], textarea[data-group]');
  inputs.forEach(input => {
    const group = input.dataset.group;
    const field = input.dataset.field;
    if (memoryProfile[group] && memoryProfile[group][field] !== undefined) {
      input.value = memoryProfile[group][field] || '';
    }
  });

  renderSnippets();
  saveData();

  const newSnippets = memoryProfile.snippets.length - previousCount;
  const msg = newSnippets > 0 
    ? `Imported ${newSnippets} snippet${newSnippets === 1 ? '' : 's'} ✓` 
    : 'Profile updated ✓';
  showSaveStatus(msg);
}

function parseImportedText(text) {
  memoryProfile.rawImport = text;
  const capturedLines = new Set();
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  // Helper to normalize and assign URLs
  function assignUrl(rawUrl) {
    let url = rawUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    const lower = url.toLowerCase();
    if (lower.includes('github.com') && !memoryProfile.links.github) {
      memoryProfile.links.github = url;
    } else if (lower.includes('linkedin.com') && !memoryProfile.links.linkedin) {
      memoryProfile.links.linkedin = url;
    } else if ((lower.includes('twitter.com') || lower.includes('x.com')) && !memoryProfile.links.twitter) {
      memoryProfile.links.twitter = url;
    } else if (!memoryProfile.links.portfolio) {
      memoryProfile.links.portfolio = url;
    }
  }

  // 1. Explicit Key: Value headers matching (Resumes, bio templates)
  lines.forEach(line => {
    const kvMatch = line.match(/^([\w\s/]+)[:=–—]\s*(.+)$/);
    if (!kvMatch) return;

    const key = kvMatch[1].trim().toLowerCase();
    const val = kvMatch[2].trim().replace(/^["']|["']$/g, '');
    if (!val) return;

    if ((key.includes('name') && !key.includes('project') && !key.includes('company') && !key.includes('role')) && !memoryProfile.identity.fullName) {
      memoryProfile.identity.fullName = val;
      capturedLines.add(line);
    } else if ((key.includes('whatsapp') || key.includes('wa number') || key === 'wa') && !memoryProfile.identity.whatsapp) {
      memoryProfile.identity.whatsapp = val;
      capturedLines.add(line);
    } else if ((key.includes('email') || key.includes('gmail') || key.includes('mail')) && !memoryProfile.identity.email) {
      memoryProfile.identity.email = val;
      capturedLines.add(line);
    } else if ((key.includes('phone') || key.includes('tel') || key.includes('mobile') || key.includes('cell') || key.includes('contact')) && !key.includes('whatsapp') && !memoryProfile.identity.phone) {
      memoryProfile.identity.phone = val;
      capturedLines.add(line);
    } else if ((key.includes('location') || key.includes('residence') || key.includes('address') || key.includes('city') || key.includes('country') || key.includes('based in') || key.includes('lives in')) && !memoryProfile.identity.location) {
      memoryProfile.identity.location = val;
      capturedLines.add(line);
    } else if ((key.includes('college') || key.includes('campus')) && !key.includes('university') && !memoryProfile.education.college) {
      memoryProfile.education.college = val;
      capturedLines.add(line);
    } else if ((key.includes('university') || key.includes('institution') || key.includes('college') || key.includes('school')) && !memoryProfile.education.university) {
      memoryProfile.education.university = val;
      capturedLines.add(line);
    } else if ((key.includes('degree') || key.includes('qualification')) && !memoryProfile.education.degree) {
      memoryProfile.education.degree = val;
      capturedLines.add(line);
    } else if ((key.includes('major') || key.includes('department') || key.includes('dept') || key.includes('branch') || key.includes('field of study') || key.includes('specialization')) && !memoryProfile.education.major) {
      memoryProfile.education.major = val;
      capturedLines.add(line);
    } else if ((key.includes('current year') || key.includes('year of study') || key.includes('academic year') || key.includes('studying year') || key === 'year') && !memoryProfile.education.currentYear) {
      memoryProfile.education.currentYear = val;
      capturedLines.add(line);
    } else if ((key.includes('graduation') || key.includes('grad year') || key.includes('class of')) && !memoryProfile.education.graduationYear) {
      memoryProfile.education.graduationYear = val;
      capturedLines.add(line);
    } else if (key.trim() === 'gpa' && !memoryProfile.education.gpa) {
      memoryProfile.education.gpa = val;
      capturedLines.add(line);
    } else if ((key.includes('roll') || key.includes('register number') || key.includes('registration number') || key.includes('reg no') || key.includes('usn') || key.includes('student id')) && !memoryProfile.education.rollNumber) {
      memoryProfile.education.rollNumber = val;
      capturedLines.add(line);
    } else if (key.includes('github')) {
      assignUrl(val);
      capturedLines.add(line);
    } else if (key.includes('linkedin')) {
      assignUrl(val);
      capturedLines.add(line);
    } else if (key.includes('portfolio') || key.includes('website') || key.includes('site')) {
      assignUrl(val);
      capturedLines.add(line);
    } else if (key.includes('twitter') || key === 'x') {
      assignUrl(val);
      capturedLines.add(line);
    }
  });

  // 2. Email extraction via regex fallback
  if (!memoryProfile.identity.email) {
    const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
    if (emailMatch) memoryProfile.identity.email = emailMatch[0];
  }

  // 3. Phone extraction via regex fallback
  if (!memoryProfile.identity.phone) {
    const phoneMatches = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,9}/g) || [];
    const validPhones = phoneMatches.filter(p => {
      const digits = p.replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15;
    });
    if (validPhones.length > 0) {
      memoryProfile.identity.phone = validPhones[0].trim();
    }
  }

  // 4. URL extraction (both full URLs and bare domains)
  const urlRegex = /(?:https?:\/\/|www\.)[^\s<>"{}|\\^`\[\]]+|(?:github\.com|linkedin\.com\/(?:in|company))\S+/gi;
  const urls = text.match(urlRegex) || [];
  urls.forEach(u => assignUrl(u));

  // 5. ChatGPT Memory phrasing & bio phrases
  lines.forEach(line => {
    // "Lives in X" or "Based in X" or "Located in X"
    if (!memoryProfile.identity.location) {
      const locMatch = line.match(/(?:lives in|based in|located in|living in)\s+([^.,;\n]+)/i);
      if (locMatch && locMatch[1].trim().length < 50) {
        memoryProfile.identity.location = locMatch[1].trim();
      }
    }

    // "Name is X" or "I am X"
    if (!memoryProfile.identity.fullName) {
      const nameMatch = line.match(/(?:my name is|name is|user's name is)\s+([A-Za-z\s'-]{2,35})/i);
      if (nameMatch && nameMatch[1].trim().split(/\s+/).length <= 4) {
        memoryProfile.identity.fullName = nameMatch[1].trim();
      }
    }

    // "Studied at X" or "Attending X" or "Student at X"
    if (!memoryProfile.education.university) {
      const uniMatch = line.match(/(?:student at|studies at|studied at|attending|graduated from)\s+([^.,;\n]+(?:university|college|institute|polytechnic|academy))/i);
      if (uniMatch) {
        memoryProfile.education.university = uniMatch[1].trim();
      }
    }

    // "Current year" / "Fourth year student"
    if (!memoryProfile.education.currentYear) {
      const yrMatch = line.match(/\b(1st|2nd|3rd|4th|first|second|third|fourth|final)\s+year(?:\s+student)?\b/i);
      if (yrMatch) {
        memoryProfile.education.currentYear = yrMatch[0].trim();
      }
    }

    // "Majoring in X" or "Major in X" or "Degree in X" or "Department of X"
    if (!memoryProfile.education.major) {
      const majorMatch = line.match(/(?:majoring in|major in|degree in|department of|studying in)\s+([^.,;\n]+)/i);
      if (majorMatch && majorMatch[1].trim().length < 40) {
        memoryProfile.education.major = majorMatch[1].trim();
      }
    }
  });

  // 6. Name extraction heuristic from top lines if still empty
  if (!memoryProfile.identity.fullName) {
    for (const line of lines.slice(0, 5)) {
      if (capturedLines.has(line)) continue;
      const cleanLine = line.replace(/^[#*\-•\s]+/, '').trim();
      const words = cleanLine.split(/\s+/);
      if (words.length >= 2 && words.length <= 4 &&
          !cleanLine.match(/https?:\/\/|@|\.com|\.org|\b(?:resume|curriculum|cv|summary|profile|developer|engineer|designer)\b/i) &&
          words.every(w => /^[A-Z][a-z'-]+$/.test(w))) {
        memoryProfile.identity.fullName = cleanLine;
        capturedLines.add(line);
        break;
      }
    }
  }

  // 7. Education keywords fallback for general lines
  if (!memoryProfile.education.university || !memoryProfile.education.degree) {
    const eduKeywords = ["university", "college", "bachelor", "master", "b.tech", "b.sc", "m.sc", "phd", "degree"];
    for (const line of lines) {
      if (capturedLines.has(line)) continue;
      const lowerLine = line.toLowerCase();
      if (eduKeywords.some(kw => lowerLine.includes(kw))) {
        if (!memoryProfile.education.university && (lowerLine.includes('university') || lowerLine.includes('college'))) {
          memoryProfile.education.university = line.replace(/^[#*\-•\s]+/, '').trim();
          capturedLines.add(line);
        } else if (!memoryProfile.education.degree) {
          memoryProfile.education.degree = line.replace(/^[#*\-•\s]+/, '').trim();
          capturedLines.add(line);
        }
      }
    }
  }

  // 8. Snippet generation: split into discrete memory chunks
  // Matches paragraphs, bullet points (- or • or *), or numbered lists
  const rawChunks = text
    .split(/\n\s*\n|\n\s*[-*•]\s+|\n\s*\d+\.\s+/)
    .map(c => c.replace(/^[#*\-•\s]+/, '').trim())
    .filter(c => c.length > 18);

  const techKeywords = [
    'python', 'javascript', 'typescript', 'react', 'node', 'vue', 'angular',
    'next.js', 'html', 'css', 'tailwind', 'sql', 'postgres', 'mongodb',
    'docker', 'kubernetes', 'aws', 'gcp', 'git', 'linux', 'c++', 'java',
    'rust', 'go', 'graphql', 'machine learning', 'ai', 'llm', 'figma'
  ];

  rawChunks.forEach(chunk => {
    // Skip divider headers, prompt instructions, and import metadata
    if (chunk.startsWith('---') || chunk.startsWith('===') || chunk.startsWith('###') ||
        chunk.startsWith('(') ||
        chunk.toLowerCase().startsWith('imported from:') ||
        chunk.length < 15) {
      return;
    }

    // Skip if identical to captured simple fields
    if (chunk === memoryProfile.identity.fullName ||
        chunk === memoryProfile.identity.email ||
        chunk === memoryProfile.identity.phone ||
        chunk === memoryProfile.identity.location ||
        capturedLines.has(chunk)) {
      return;
    }

    // Skip if already in snippets (avoid duplicate imports)
    const isDuplicate = memoryProfile.snippets.some(s => s.content.trim() === chunk.trim());
    if (isDuplicate) return;

    const lowerChunk = chunk.toLowerCase();
    let category = "other";
    if (lowerChunk.match(/\b(?:role|work|worked|job|experience|led|managed|responsibilities|company|intern|engineer|developer)\b/)) {
      category = "experience";
    } else if (lowerChunk.match(/\b(?:project|build|built|develop|developed|created|designed|implemented|hackathon|app|tool|repository)\b/)) {
      category = "project";
    } else if (lowerChunk.match(/\b(?:technical stack|skills|skill|proficient|expertise|framework|tools|languages|stack|fluent)\b/)) {
      category = "skill";
    } else if (lowerChunk.match(/\b(?:perspective|believe|think|approach|philosophy|prefer|interested|goal|passion|values)\b/)) {
      category = "perspective";
    } else if (lowerChunk.match(/\b(?:university|degree|gpa|graduated|coursework|academic|bachelor|master|phd)\b/)) {
      category = "other";
    }

    const tags = techKeywords.filter(kw => lowerChunk.includes(kw));

    // Extract a clean readable title: check if there's a label before a colon (e.g. "Role at Google: ...")
    let title = '';
    const colonIdx = chunk.indexOf(':');
    if (colonIdx > 2 && colonIdx <= 45 && !chunk.slice(0, colonIdx).includes('\n')) {
      title = chunk.slice(0, colonIdx).replace(/^[#*\-•\s]+/, '').trim();
    } else {
      const firstSentence = chunk.split(/[.?!]\s+/)[0];
      title = firstSentence.length <= 45
        ? firstSentence
        : chunk.substring(0, 42).trim() + "...";
    }

    const snippet = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'snip_' + Math.random().toString(36).substring(2, 11),
      category,
      title,
      content: chunk,
      tags,
      createdAt: new Date().toISOString()
    };

    memoryProfile.snippets.push(snippet);
  });
}

function handleSaveSnippet() {
  const id = document.getElementById('snippet-id').value || crypto.randomUUID();
  const category = document.getElementById('snippet-category').value;
  const title = document.getElementById('snippet-title').value;
  const content = document.getElementById('snippet-content').value;
  const tagsText = document.getElementById('snippet-tags').value;
  const tags = tagsText.split(',').map(t => t.trim()).filter(t => t.length > 0);
  
  if (!content.trim()) return;
  
  const snippet = {
    id,
    category,
    title: title || content.substring(0, 30) + "...",
    content,
    tags,
    createdAt: new Date().toISOString()
  };
  
  const index = memoryProfile.snippets.findIndex(s => s.id === id);
  if (index >= 0) {
    memoryProfile.snippets[index] = snippet;
  } else {
    memoryProfile.snippets.unshift(snippet);
  }
  
  document.getElementById('snippetFormContainer').classList.add('hidden');
  renderSnippets();
  saveData();
}

function clearSnippetForm() {
  document.getElementById('snippet-id').value = '';
  document.getElementById('snippet-category').value = 'other';
  document.getElementById('snippet-title').value = '';
  document.getElementById('snippet-content').value = '';
  document.getElementById('snippet-tags').value = '';
}

let currentFilter = 'all';

function renderSnippets() {
  const container = document.getElementById('snippetsList');
  if (!container) return;
  container.innerHTML = '';
  
  const allSnippets = memoryProfile.snippets || [];
  const filtered = currentFilter === 'all'
    ? allSnippets
    : allSnippets.filter(s => (s.category || 'other').toLowerCase() === currentFilter);

  const emptyState = document.getElementById('snippetsEmptyState');
  if (emptyState) {
    if (filtered.length === 0) emptyState.classList.remove('hidden');
    else emptyState.classList.add('hidden');
  }

  filtered.forEach(snippet => {
    const card = document.createElement('div');
    card.className = 'snippet-card';
    
    const header = document.createElement('div');
    header.className = 'snippet-header';
    
    const title = document.createElement('h3');
    title.className = 'snippet-title';
    title.textContent = snippet.title;
    
    const catName = (snippet.category || 'other').toLowerCase();
    const category = document.createElement('span');
    category.className = `snippet-category cat-${catName}`;
    category.textContent = snippet.category || 'other';
    
    header.appendChild(title);
    header.appendChild(category);
    
    const content = document.createElement('div');
    content.className = 'snippet-content';
    content.textContent = snippet.content;
    
    const tagsContainer = document.createElement('div');
    tagsContainer.className = 'snippet-tags';
    (snippet.tags || []).forEach(tagText => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = tagText;
      tagsContainer.appendChild(tag);
    });
    
    const actions = document.createElement('div');
    actions.className = 'snippet-actions';
    
    const btnEdit = document.createElement('button');
    btnEdit.className = 'btn btn-secondary btn-small';
    btnEdit.textContent = 'Edit';
    btnEdit.onclick = () => editSnippet(snippet.id);
    
    const btnDelete = document.createElement('button');
    btnDelete.className = 'btn btn-danger btn-small';
    btnDelete.textContent = 'Delete';
    btnDelete.onclick = () => deleteSnippet(snippet.id);
    
    actions.appendChild(btnEdit);
    actions.appendChild(btnDelete);
    
    card.appendChild(header);
    card.appendChild(content);
    if (snippet.tags && snippet.tags.length > 0) {
      card.appendChild(tagsContainer);
    }
    card.appendChild(actions);
    
    container.appendChild(card);
  });
  
  updateSnippetCount();
}

function editSnippet(id) {
  const snippet = memoryProfile.snippets.find(s => s.id === id);
  if (!snippet) return;
  
  document.getElementById('snippet-id').value = snippet.id;
  document.getElementById('snippet-category').value = snippet.category;
  document.getElementById('snippet-title').value = snippet.title;
  document.getElementById('snippet-content').value = snippet.content;
  document.getElementById('snippet-tags').value = (snippet.tags || []).join(', ');
  
  document.getElementById('snippetFormContainer').classList.remove('hidden');
}

function deleteSnippet(id) {
  if (confirm('Are you sure you want to delete this snippet?')) {
    memoryProfile.snippets = memoryProfile.snippets.filter(s => s.id !== id);
    renderSnippets();
    saveData();
  }
}

function updateSnippetCount() {
  const count = (memoryProfile.snippets || []).length;
  const badge = document.getElementById('snippetCount');
  const tabBadge = document.getElementById('tabSnippetCount');
  if (badge) badge.textContent = String(count);
  if (tabBadge) tabBadge.textContent = String(count);
}

async function handleClearAll() {
  if (confirm('Are you sure you want to clear ALL memory and profile data? This cannot be undone.')) {
    memoryProfile = JSON.parse(JSON.stringify(defaultProfile));
    
    const inputs = document.querySelectorAll('input[data-group], textarea[data-group]');
    inputs.forEach(input => input.value = '');
    
    renderSnippets();
    await chrome.storage.local.set({ memoryProfile });
    showSaveStatus('Cleared all data');
  }
}

// ---------------------------------------------------------------------------
// Tab 4: Server & Connection Settings
// ---------------------------------------------------------------------------

/**
 * Loads current server connection status and displays it in the Server tab.
 */
function loadServerStatus() {
    const urlEl = document.getElementById('serverStatusUrl');
    const healthEl = document.getElementById('serverStatusHealth');
    const latencyEl = document.getElementById('serverStatusLatency');
    const providersEl = document.getElementById('serverStatusProviders');
    const configSourceEl = document.getElementById('serverConfigSource');
    const lastSyncEl = document.getElementById('serverLastSync');

    if (!urlEl) return; // Tab not in DOM

    // Get remote config status
    chrome.runtime.sendMessage({ action: "GET_REMOTE_CONFIG" }, (res) => {
        if (chrome.runtime.lastError || !res) return;

        if (res.serverUrl) {
            urlEl.textContent = res.serverUrl;
        }

        if (res.config) {
            const config = res.config;
            configSourceEl.textContent = config.activeServerUrl ? 'GitHub Remote Config' : 'Hardcoded Default';
            if (config.fetchedAt) {
                const ago = Math.round((Date.now() - config.fetchedAt) / 60000);
                lastSyncEl.textContent = ago < 1 ? 'Just now' : `${ago}m ago`;
            }
        } else {
            configSourceEl.textContent = 'Hardcoded Default';
            lastSyncEl.textContent = 'Never';
        }
    });

    // Test connection
    const startTime = Date.now();
    chrome.runtime.sendMessage({ action: "TEST_SERVER_CONNECTION" }, (res) => {
        if (chrome.runtime.lastError || !res) {
            healthEl.innerHTML = '<span class="status-dot status-dot-offline"></span> Unreachable';
            latencyEl.textContent = '—';
            providersEl.textContent = '—';
            return;
        }

        if (res.success) {
            healthEl.innerHTML = '<span class="status-dot status-dot-online"></span> Online';
            latencyEl.textContent = `${res.latencyMs}ms`;
            const providers = res.data?.activeProviders || [];
            providersEl.textContent = providers.length > 0
                ? providers.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')
                : 'None configured';
        } else {
            healthEl.innerHTML = '<span class="status-dot status-dot-offline"></span> Offline';
            latencyEl.textContent = res.latencyMs ? `${res.latencyMs}ms (timeout)` : '—';
            providersEl.textContent = '—';
        }
    });

    // Load custom server URL if set
    chrome.storage.local.get(['customServerUrl'], (stored) => {
        const input = document.getElementById('customServerUrl');
        if (input && stored.customServerUrl) {
            input.value = stored.customServerUrl;
        }
    });

    // Populate Browser Identity OAuth Redirect URI
    const redirectInput = document.getElementById('oauthRedirectUrlDisplay');
    if (redirectInput) {
        try {
            if (typeof chrome !== 'undefined' && chrome.identity && typeof chrome.identity.getRedirectURL === 'function') {
                redirectInput.value = chrome.identity.getRedirectURL();
            } else if (typeof browser !== 'undefined' && browser.identity && typeof browser.identity.getRedirectURL === 'function') {
                redirectInput.value = browser.identity.getRedirectURL();
            } else {
                redirectInput.value = 'Identity API not available in this browser context';
            }
        } catch (e) {
            redirectInput.value = 'Could not determine redirect URI: ' + e.message;
        }
    }
}

// Server Settings Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Load server status when Server tab exists
    loadServerStatus();

    // Copy OAuth Redirect URI button
    const btnCopyRedirect = document.getElementById('btnCopyRedirectUrl');
    if (btnCopyRedirect) {
        btnCopyRedirect.addEventListener('click', () => {
            const redirectInput = document.getElementById('oauthRedirectUrlDisplay');
            if (redirectInput && redirectInput.value && !redirectInput.value.startsWith('Could not') && !redirectInput.value.startsWith('Identity API')) {
                navigator.clipboard.writeText(redirectInput.value);
                showSaveStatus('Redirect URI copied to clipboard ✓');
            }
        });
    }

    // Test Connection button
    const btnTest = document.getElementById('btnTestConnection');
    if (btnTest) {
        btnTest.addEventListener('click', () => {
            const btnText = document.getElementById('btnTestText');
            if (btnText) btnText.textContent = 'Testing...';
            btnTest.disabled = true;

            const customUrl = document.getElementById('customServerUrl')?.value?.trim();
            const msg = customUrl
                ? { action: "TEST_SERVER_CONNECTION", url: customUrl }
                : { action: "TEST_SERVER_CONNECTION" };

            chrome.runtime.sendMessage(msg, (res) => {
                btnTest.disabled = false;
                if (btnText) btnText.textContent = 'Test Connection';

                if (res && res.success) {
                    showSaveStatus(`✓ Connected (${res.latencyMs}ms)`);
                    loadServerStatus();
                } else {
                    showSaveStatus(`✕ Failed: ${res?.error || 'Unreachable'}`);
                }
            });
        });
    }

    // Refresh Config button
    const btnRefresh = document.getElementById('btnRefreshConfig');
    if (btnRefresh) {
        btnRefresh.addEventListener('click', () => {
            btnRefresh.disabled = true;
            chrome.runtime.sendMessage({ action: "FORCE_REFRESH_CONFIG" }, (res) => {
                btnRefresh.disabled = false;
                if (res && res.success) {
                    showSaveStatus('Config refreshed ✓');
                    loadServerStatus();
                } else {
                    showSaveStatus('Could not refresh config');
                }
            });
        });
    }

    // Save Custom Server URL button
    const btnSave = document.getElementById('btnSaveServerUrl');
    if (btnSave) {
        btnSave.addEventListener('click', () => {
            const url = document.getElementById('customServerUrl')?.value?.trim() || '';
            chrome.runtime.sendMessage({ action: "SET_CUSTOM_SERVER_URL", url }, (res) => {
                if (res && res.success) {
                    showSaveStatus(url ? `Server URL saved: ${res.serverUrl}` : 'Using cloud default ✓');
                    loadServerStatus();
                } else {
                    showSaveStatus('Failed to save URL');
                }
            });
        });
    }

    // Reset to Cloud Default button
    const btnReset = document.getElementById('btnResetServerUrl');
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            const input = document.getElementById('customServerUrl');
            if (input) input.value = '';
            chrome.runtime.sendMessage({ action: "SET_CUSTOM_SERVER_URL", url: '' }, (res) => {
                if (res && res.success) {
                    showSaveStatus('Reset to cloud default ✓');
                    loadServerStatus();
                } else {
                    showSaveStatus('Failed to reset');
                }
            });
        });
    }

    // Form Detection & Excluded Domains Controls
    loadFormDetectionSettings();

    const visibilitySelect = document.getElementById('optionsFabVisibility');
    if (visibilitySelect) {
        visibilitySelect.addEventListener('change', () => {
            chrome.storage.local.set({ fabVisibility: visibilitySelect.value }, () => {
                showSaveStatus('Display mode updated ✓');
            });
        });
    }

    const btnAddDomain = document.getElementById('btnAddExcludedDomain');
    const inputDomain = document.getElementById('newExcludedDomain');
    if (btnAddDomain && inputDomain) {
        const handleAdd = () => {
            const raw = inputDomain.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
            if (!raw) return;
            chrome.storage.local.get(['excludedDomains'], (stored) => {
                const list = stored.excludedDomains || [];
                if (!list.includes(raw)) {
                    list.push(raw);
                    chrome.storage.local.set({ excludedDomains: list }, () => {
                        inputDomain.value = '';
                        renderExcludedDomains(list);
                        showSaveStatus(`Added ${raw} to excluded sites ✓`);
                    });
                } else {
                    showSaveStatus(`${raw} is already in the list`);
                }
            });
        };
        btnAddDomain.addEventListener('click', handleAdd);
        inputDomain.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
            }
        });
    }
});

// ---------------------------------------------------------------------------
// Form Detection & Excluded Domains Management
// ---------------------------------------------------------------------------

function loadFormDetectionSettings() {
    const visibilitySelect = document.getElementById('optionsFabVisibility');
    const domainsContainer = document.getElementById('excludedDomainsList');
    if (!visibilitySelect || !domainsContainer) return;

    chrome.storage.local.get(['fabVisibility', 'excludedDomains'], (data) => {
        if (data.fabVisibility) {
            visibilitySelect.value = data.fabVisibility;
        }
        renderExcludedDomains(data.excludedDomains || []);
    });
}

function renderExcludedDomains(domains) {
    const container = document.getElementById('excludedDomainsList');
    if (!container) return;
    container.innerHTML = '';

    if (!domains || domains.length === 0) {
        container.innerHTML = '<span style="font-size: 12px; color: var(--text-muted); font-style: italic;">No custom excluded domains (defaults like YouTube, ChatGPT, and Google Search are protected automatically).</span>';
        return;
    }

    domains.forEach(d => {
        const pill = document.createElement('span');
        pill.style.cssText = 'display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; background: var(--bg-surface); border: 1px solid var(--border-medium); border-radius: 6px; font-size: 12px; font-family: monospace; color: var(--text-primary);';
        
        const text = document.createElement('span');
        text.textContent = d;
        pill.appendChild(text);

        const removeBtn = document.createElement('span');
        removeBtn.textContent = '✕';
        removeBtn.style.cssText = 'cursor: pointer; opacity: 0.6; font-size: 11px; font-weight: bold; margin-left: 2px;';
        removeBtn.title = `Remove ${d} from excluded list`;
        removeBtn.onmouseover = () => removeBtn.style.opacity = '1';
        removeBtn.onmouseout = () => removeBtn.style.opacity = '0.6';
        removeBtn.onclick = () => {
            chrome.storage.local.get(['excludedDomains'], (stored) => {
                const updated = (stored.excludedDomains || []).filter(item => item !== d);
                chrome.storage.local.set({ excludedDomains: updated }, () => {
                    renderExcludedDomains(updated);
                    showSaveStatus(`Removed ${d}`);
                });
            });
        };
        pill.appendChild(removeBtn);
        container.appendChild(pill);
    });
}

// ---------------------------------------------------------------------------
// Tab 5: Account & Subscription Management
// ---------------------------------------------------------------------------

function loadAccountStatus() {
    const avatarEl = document.getElementById('optionsUserAvatar');
    const nameEl = document.getElementById('optionsUserName');
    const emailEl = document.getElementById('optionsUserEmail');
    const planBadgeEl = document.getElementById('optionsPlanBadge');
    const btnGoogle = document.getElementById('optionsBtnGoogleSignIn');
    const btnSignOut = document.getElementById('optionsBtnSignOut');
    const usageTextEl = document.getElementById('optionsQuotaUsageText');
    const progressBarEl = document.getElementById('optionsQuotaProgressBar');
    const resetDateEl = document.getElementById('optionsQuotaResetDate');
    const totalSolvedEl = document.getElementById('optionsTotalSolvedText');

    if (!avatarEl) return; // Tab not in DOM

    chrome.runtime.sendMessage({ action: "GET_AUTH_STATUS" }, (res) => {
        if (chrome.runtime.lastError || !res || !res.success) return;

        const user = res.user || {};
        const stats = res.stats || {};
        const quota = res.quota || {};
        const isPro = quota.isPro || (user.plan === 'pro');
        const isGuest = !user.id;

        // User profile
        if (isGuest) {
            nameEl.textContent = 'Guest User';
            emailEl.textContent = 'Not Signed In (Local Storage Only)';
            avatarEl.style.backgroundImage = 'none';
            avatarEl.textContent = 'G';
            if (btnGoogle) btnGoogle.style.display = 'inline-flex';
            if (btnSignOut) btnSignOut.style.display = 'none';
        } else {
            nameEl.textContent = user.name || user.email || 'User';
            emailEl.textContent = user.email || '';
            if (user.picture) {
                avatarEl.textContent = '';
                avatarEl.style.backgroundImage = `url("${user.picture}")`;
            } else {
                avatarEl.style.backgroundImage = 'none';
                avatarEl.textContent = (user.name || user.email || 'U').charAt(0).toUpperCase();
            }
            if (btnGoogle) btnGoogle.style.display = 'none';
            if (btnSignOut) btnSignOut.style.display = 'inline-flex';
        }

        const btnGen = document.getElementById('optionsBtnGenCode');
        if (btnGen) {
            btnGen.disabled = isGuest;
            btnGen.title = isGuest ? 'Sign in on laptop first to generate sync code' : 'Generate 6-digit sync code';
        }

        // Plan Badge
        if (planBadgeEl) {
            planBadgeEl.textContent = isPro ? 'PRO' : 'FREE';
            planBadgeEl.className = `plan-tag-badge ${isPro ? 'plan-badge-pro' : 'plan-badge-free'}`;
        }

        // Quota Progress Meter
        if (usageTextEl) {
            if (isPro) {
                usageTextEl.textContent = 'Unlimited (Pro Plan Active)';
            } else {
                const used = quota.used || 0;
                const limit = quota.limit !== undefined ? quota.limit : 10;
                usageTextEl.textContent = `${used} / ${limit} forms used this month`;
            }
        }

        if (progressBarEl) {
            if (isPro) {
                progressBarEl.style.width = '100%';
                progressBarEl.className = 'quota-meter-fill';
            } else {
                const used = quota.used || 0;
                const limit = quota.limit !== undefined ? quota.limit : 10;
                const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
                progressBarEl.style.width = `${pct}%`;
                progressBarEl.className = pct >= 100 ? 'quota-meter-fill quota-full' : 'quota-meter-fill';
            }
        }

        if (resetDateEl) {
            if (isPro) {
                resetDateEl.textContent = 'Pro plan active • Fair-use 300 forms/mo';
            } else {
                resetDateEl.textContent = quota.resetDate 
                    ? `Monthly rollover cycle: ${quota.resetDate}` 
                    : 'Resets on the 1st of next month';
            }
        }

        const razorpayBtn = document.getElementById('optionsBtnRazorpay');
        if (razorpayBtn) {
            if (quota.paymentsEnabled === false) {
                razorpayBtn.innerHTML = '<span>🔒 Payments Temporarily Paused</span>';
                razorpayBtn.style.opacity = '0.6';
                razorpayBtn.style.pointerEvents = 'none';
            } else if (isPro) {
                razorpayBtn.innerHTML = '<span>✓ AutoForm Pro Active</span>';
                razorpayBtn.style.opacity = '0.9';
            } else {
                razorpayBtn.innerHTML = '<span>⭐ Choose Pass &amp; Upgrade</span>';
                razorpayBtn.style.opacity = '1';
                razorpayBtn.style.pointerEvents = 'auto';
            }
        }

        if (totalSolvedEl) {
            const total = stats.questionsSolvedTotal || 0;
            const forms = stats.formsCompletedCount || 0;
            totalSolvedEl.textContent = `${total} question${total === 1 ? '' : 's'} filled (${forms} form${forms === 1 ? '' : 's'} completed)`;
        }

        // Privacy & daily summary toggle state
        const chkDaily = document.getElementById('chkShareDailySummary');
        if (chkDaily) {
            chrome.storage.local.get(['shareDailyInstantFillSummary'], (stored) => {
                chkDaily.checked = stored.shareDailyInstantFillSummary !== false;
            });
        }
    });
}

// Tab 5 Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    let selectedOptionsPlan = 'pass_30d';
    const passTierButtons = document.querySelectorAll('.btn-pass-tier');
    passTierButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            passTierButtons.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedOptionsPlan = btn.dataset.plan || 'pass_30d';
            const optionsUpgradeButton = document.getElementById('optionsBtnRazorpay');
            if (optionsUpgradeButton) {
                const planNames = {
                    'pass_14d': '14-Day Pass (₹99)',
                    'pass_30d': '30-Day Pass (₹149)',
                    'pass_90d': '90-Day Pass (₹349)'
                };
                optionsUpgradeButton.innerHTML = `<span>⭐ Get ${planNames[selectedOptionsPlan] || 'Pass'}</span>`;
            }
        });
    });

    const optionsUpgradeButton = document.getElementById('optionsBtnRazorpay');
    if (optionsUpgradeButton) {
        optionsUpgradeButton.addEventListener('click', () => {
            optionsUpgradeButton.disabled = true;
            chrome.runtime.sendMessage({ action: 'OPEN_CHECKOUT_PAGE', plan: selectedOptionsPlan }, (res) => {
                optionsUpgradeButton.disabled = false;
                if (chrome.runtime.lastError || !res?.success) {
                    showSaveStatus(res?.error || 'Could not open checkout. Please sign in and try again.');
                }
            });
        });
    }

    const btnGoogle = document.getElementById('optionsBtnGoogleSignIn');
    if (btnGoogle) {
        btnGoogle.addEventListener('click', () => {
            // Run permission request synchronously inside user click handler before any await or message
            const consentPromise = (typeof AutoFormAuth !== 'undefined' && typeof AutoFormAuth.requestOptionalDataConsent === 'function')
                ? AutoFormAuth.requestOptionalDataConsent('authenticationInfo')
                : Promise.resolve({ granted: true });

            btnGoogle.disabled = true;
            btnGoogle.style.opacity = '0.7';

            consentPromise.then((consent) => {
                if (!consent.granted) {
                    btnGoogle.disabled = false;
                    btnGoogle.style.opacity = '1';
                    showSaveStatus(`Sign-in cancelled: ${consent.error || 'Permission declined'}`);
                    return;
                }

                chrome.runtime.sendMessage({ action: "SIGN_IN_GOOGLE" }, (res) => {
                    btnGoogle.disabled = false;
                    btnGoogle.style.opacity = '1';
                    if (chrome.runtime.lastError) {
                        showSaveStatus(`Sign-in error: ${chrome.runtime.lastError.message}`);
                        return;
                    }
                    if (!res || !res.success) {
                        if (res?.code === 'IDENTITY_API_UNSUPPORTED') {
                            showSaveStatus(res.error);
                            const syncInput = document.getElementById('optionsSyncCodeInput');
                            if (syncInput) {
                                syncInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                syncInput.focus();
                            }
                            return;
                        }
                        showSaveStatus(`Sign-in failed: ${res?.error || 'Cancelled or window closed'}`);
                        return;
                    }
                    showSaveStatus(`Signed in as ${res.user?.name || res.user?.email} ✓`);
                    loadAccountStatus();
                });
            });
        });
    }

    const btnSignOut = document.getElementById('optionsBtnSignOut');
    if (btnSignOut) {
        btnSignOut.addEventListener('click', () => {
            chrome.runtime.sendMessage({ action: "SIGN_OUT" }, (res) => {
                if (chrome.runtime.lastError || !res || !res.success) return;
                showSaveStatus('Signed out successfully ✓');
                loadAccountStatus();
            });
        });
    }

    const optionsBtnVerify = document.getElementById('optionsBtnVerifyPayment');
    const optionsInput = document.getElementById('optionsPaymentIdInput');
    const optionsStatus = document.getElementById('optionsPaymentVerifyStatus');

    function handleOptionsPaymentVerification() {
        const paymentId = optionsInput?.value?.trim();
        if (!paymentId) {
            if (optionsStatus) {
                optionsStatus.textContent = 'Please enter your Razorpay Payment ID.';
                optionsStatus.className = 'payment-verify-status error';
                optionsStatus.style.display = 'block';
            }
            return;
        }

        if (!paymentId.startsWith('pay_')) {
            if (optionsStatus) {
                optionsStatus.textContent = 'Invalid ID. Razorpay Payment IDs start with "pay_".';
                optionsStatus.className = 'payment-verify-status error';
                optionsStatus.style.display = 'block';
            }
            return;
        }

        // Run permission request synchronously inside user click handler before any await or message
        const consentPromise = (typeof AutoFormAuth !== 'undefined' && typeof AutoFormAuth.requestOptionalDataConsent === 'function')
            ? AutoFormAuth.requestOptionalDataConsent('financialAndPaymentInfo')
            : Promise.resolve({ granted: true });

        if (optionsBtnVerify) {
            optionsBtnVerify.disabled = true;
            optionsBtnVerify.textContent = 'Verifying...';
        }
        if (optionsStatus) optionsStatus.style.display = 'none';

        consentPromise.then((consent) => {
            if (!consent.granted) {
                if (optionsBtnVerify) {
                    optionsBtnVerify.disabled = false;
                    optionsBtnVerify.textContent = 'Activate Pro';
                }
                if (optionsStatus) {
                    optionsStatus.textContent = consent.error || 'Permission to process payment info was declined.';
                    optionsStatus.className = 'payment-verify-status error';
                    optionsStatus.style.display = 'block';
                }
                return;
            }

            chrome.runtime.sendMessage({
                action: "VERIFY_PAYMENT",
                paymentId
            }, (res) => {
                if (optionsBtnVerify) {
                    optionsBtnVerify.disabled = false;
                    optionsBtnVerify.textContent = 'Activate Pro';
                }

                if (chrome.runtime.lastError || !res || !res.success) {
                    if (optionsStatus) {
                        optionsStatus.textContent = res?.error || 'Verification failed. Please check the ID.';
                        optionsStatus.className = 'payment-verify-status error';
                        optionsStatus.style.display = 'block';
                    }
                    return;
                }

                if (optionsStatus) {
                    optionsStatus.textContent = '✓ Payment verified! AutoForm Pro Activated!';
                    optionsStatus.className = 'payment-verify-status success';
                    optionsStatus.style.display = 'block';
                }
                showSaveStatus('AutoForm Pro activated! ⭐');
                loadAccountStatus();
            });
        });
    }

    if (optionsBtnVerify) {
        optionsBtnVerify.addEventListener('click', handleOptionsPaymentVerification);
    }

    if (optionsInput) {
        optionsInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleOptionsPaymentVerification();
            }
        });
    }

    // ---------------------------------------------------------------------------
    // Mobile Device Sync (Cross-Device Account Linking)
    // ---------------------------------------------------------------------------

    const btnGenCode = document.getElementById('optionsBtnGenCode');
    const pairCodeBox = document.getElementById('optionsPairCodeBox');
    const pairCodeDigits = document.getElementById('optionsPairCodeDigits');
    const btnCopyPairCode = document.getElementById('optionsBtnCopyPairCode');
    const btnCopyToken = document.getElementById('optionsBtnCopyToken');
    let activeOptionsPairCode = '';
    let activeOptionsPairToken = '';

    if (btnGenCode) {
        btnGenCode.addEventListener('click', () => {
            btnGenCode.disabled = true;
            btnGenCode.textContent = 'Generating...';

            chrome.runtime.sendMessage({ action: "CREATE_DEVICE_PAIR_CODE" }, (res) => {
                btnGenCode.disabled = false;
                btnGenCode.innerHTML = '<span>Generate 6-Digit Sync Code</span>';

                if (res && res.success) {
                    if (pairCodeBox) pairCodeBox.style.display = 'block';
                    if (res.code) {
                        activeOptionsPairCode = res.code;
                        activeOptionsPairToken = res.token || '';
                        const formatted = `${res.code.slice(0, 3)} ${res.code.slice(3)}`;
                        if (pairCodeDigits) pairCodeDigits.textContent = formatted;
                    } else if (res.token) {
                        activeOptionsPairCode = res.token;
                        activeOptionsPairToken = res.token;
                        if (pairCodeDigits) pairCodeDigits.textContent = 'TOKEN READY';
                    }
                    showSaveStatus('Sync code generated ✓');
                } else {
                    showSaveStatus(res?.error || 'Could not generate sync code');
                }
            });
        });
    }

    if (btnCopyPairCode) {
        btnCopyPairCode.addEventListener('click', () => {
            if (!activeOptionsPairCode) return;
            navigator.clipboard.writeText(activeOptionsPairCode).then(() => {
                btnCopyPairCode.textContent = 'Copied!';
                setTimeout(() => { btnCopyPairCode.textContent = 'Copy Code'; }, 2000);
            }).catch(() => {
                showSaveStatus('Failed to copy to clipboard');
            });
        });
    }

    if (btnCopyToken) {
        btnCopyToken.addEventListener('click', () => {
            if (!activeOptionsPairToken) return;
            navigator.clipboard.writeText(activeOptionsPairToken).then(() => {
                btnCopyToken.textContent = 'Copied!';
                setTimeout(() => { btnCopyToken.textContent = 'Copy Full Token'; }, 2000);
            }).catch(() => {
                showSaveStatus('Failed to copy to clipboard');
            });
        });
    }

    const btnLinkDevice = document.getElementById('optionsBtnLinkDevice');
    const syncInput = document.getElementById('optionsSyncCodeInput');
    const syncStatus = document.getElementById('optionsSyncStatus');

    if (btnLinkDevice) {
        btnLinkDevice.addEventListener('click', () => {
            const code = syncInput?.value?.trim();
            if (!code) {
                if (syncStatus) {
                    syncStatus.textContent = 'Please enter a 6-digit sync code or session token.';
                    syncStatus.className = 'payment-verify-status error';
                    syncStatus.style.display = 'block';
                }
                return;
            }

            btnLinkDevice.disabled = true;
            btnLinkDevice.textContent = 'Linking...';
            if (syncStatus) syncStatus.style.display = 'none';

            chrome.runtime.sendMessage({ action: "LINK_ACCOUNT_TOKEN", code }, (res) => {
                btnLinkDevice.disabled = false;
                btnLinkDevice.textContent = 'Link Device';

                if (chrome.runtime.lastError || !res || !res.success) {
                    if (syncStatus) {
                        syncStatus.textContent = res?.error || 'Failed to link account. Please check the code.';
                        syncStatus.className = 'payment-verify-status error';
                        syncStatus.style.display = 'block';
                    }
                    return;
                }

                if (syncStatus) {
                    syncStatus.textContent = `✓ Account linked! Welcome, ${res.user?.name || res.user?.email || 'User'}!`;
                    syncStatus.className = 'payment-verify-status success';
                    syncStatus.style.display = 'block';
                }
                showSaveStatus('Account linked successfully ✓');
                loadAccountStatus();
            });
        });
    }

    if (syncInput) {
        syncInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                btnLinkDevice?.click();
            }
        });
    }

    // Privacy & Daily Summary toggle
    const chkDaily = document.getElementById('chkShareDailySummary');
    if (chkDaily) {
        chkDaily.addEventListener('change', () => {
            chrome.storage.local.set({ shareDailyInstantFillSummary: chkDaily.checked }, () => {
                showSaveStatus(chkDaily.checked ? 'Daily summary sharing enabled ✓' : 'Daily summary sharing disabled ✓');
            });
        });
    }

    // Delete Account & Cloud Records
    const btnDelete = document.getElementById('btnDeleteAccount');
    if (btnDelete) {
        btnDelete.addEventListener('click', () => {
            const confirmed = confirm('Are you sure you want to permanently delete your account and all associated server usage records? This cannot be undone.');
            if (!confirmed) return;

            btnDelete.disabled = true;
            btnDelete.textContent = 'Deleting...';

            chrome.runtime.sendMessage({ action: "DELETE_ACCOUNT" }, (res) => {
                btnDelete.disabled = false;
                btnDelete.textContent = 'Delete Account';

                if (chrome.runtime.lastError || !res || !res.success) {
                    showSaveStatus(`Deletion failed: ${res?.error || 'Unknown error'}`);
                    return;
                }

                showSaveStatus('Account and cloud data deleted successfully ✓');
                loadAccountStatus();
            });
        });
    }

    // Store Review Link Initialization
    const btnRev = document.getElementById('btnOptionsReview');
    const textRev = document.getElementById('btnOptionsReviewText');
    if (btnRev) {
        const ua = navigator.userAgent;
        if (ua.includes('Edg/')) {
            btnRev.href = 'https://microsoftedge.microsoft.com/addons/detail/autoform-ai/bdhkaifhmenacpjfjjfofcplamfjoope';
            if (textRev) textRev.textContent = '⭐ Rate 5 Stars on Edge Add-ons';
        } else if (ua.includes('Firefox/')) {
            btnRev.href = 'https://addons.mozilla.org/en-US/firefox/addon/autoform-ai/reviews/';
            if (textRev) textRev.textContent = '⭐ Rate 5 Stars on Firefox Add-ons';
        } else {
            btnRev.href = 'https://chromewebstore.google.com/detail/autoform-ai/gokfekdcnlgihkimglpfilnahbpambfn/reviews';
            if (textRev) textRev.textContent = '⭐ Rate 5 Stars on Chrome Web Store';
        }
    }

    // Auto-refresh account status when options page gains focus or storage changes
    window.addEventListener('focus', () => {
        loadAccountStatus();
    });

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener((changes, area) => {
            if (area === 'local' && (changes.authUser || changes.quota)) {
                loadAccountStatus();
            }
        });
    }
});
