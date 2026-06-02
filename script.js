// ============================================================================
// 1. STAGE & TAB SWITCHING LOGIC (With Dynamic Display Management)
// ============================================================================
const selectionScreen = document.getElementById('selectionScreen');
const appWorkspace = document.getElementById('appWorkspace');

const modeHideBtn = document.getElementById('modeHideBtn');
const modeExtractBtn = document.getElementById('modeExtractBtn');
const backMenuBtn = document.getElementById('backMenuBtn');

const tabHide = document.getElementById('tabHide');
const tabExtract = document.getElementById('tabExtract');
const panelHide = document.getElementById('panelHide');
const panelExtract = document.getElementById('panelExtract');

// Initial setup
tabExtract.style.display = 'none'; 

modeHideBtn.addEventListener('click', () => {
  selectionScreen.style.display = 'none';
  appWorkspace.style.display = 'block';
  switchToHideTab();
});

modeExtractBtn.addEventListener('click', () => {
  selectionScreen.style.display = 'none';
  appWorkspace.style.display = 'block';
  switchToExtractTab();
});

backMenuBtn.addEventListener('click', () => {
  appWorkspace.style.display = 'none';
  selectionScreen.style.display = 'block';
  tabExtract.style.display = 'none';
});

function switchToHideTab() {
  tabHide.classList.add('active'); 
  tabExtract.classList.remove('active');
  panelHide.classList.add('active'); 
  panelExtract.classList.remove('active');
}

function switchToExtractTab() {
  tabExtract.style.display = 'inline-block'; 
  tabExtract.classList.add('active'); 
  tabHide.classList.remove('active');
  panelExtract.classList.add('active'); 
  panelHide.classList.remove('active');
}

tabHide.addEventListener('click', switchToHideTab);
tabExtract.addEventListener('click', switchToExtractTab);

// ============================================================================
// 2. FILE UPLOAD & BINARY BUFFER LOGIC
// ============================================================================
let hideFileBuffer = null;
let extractFileBuffer = null;
let generatedBlobUrl = null;
let stegoImageBuffer = null;

function setupFileUpload(dropZoneId, fileInputId, infoId, callback) {
  const dropZone = document.getElementById(dropZoneId);
  const fileInput = document.getElementById(fileInputId);
  const infoText = document.getElementById(infoId);

  dropZone.addEventListener('click', () => fileInput.click());
  
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-active'); });
  dropZone.addEventListener('dragleave', () => { dropZone.classList.remove('drag-active'); });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-active');
    if (e.dataTransfer.files.length) {
      fileInput.files = e.dataTransfer.files;
      handleFile(e.dataTransfer.files[0], infoText, callback);
    }
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    handleFile(file, infoText, callback);
  });
}

function handleFile(file, infoText, callback) {
  if (file) {
    if (!file.name.toLowerCase().endsWith('.bmp')) {
      alert('Security Alert: System accepts .bmp structure formats only.');
      return;
    }
    infoText.innerText = `LOADED // ${file.name}`;
    const reader = new FileReader();
    reader.onload = (event) => {
      callback(new Uint8Array(event.target.result));
    };
    reader.readAsArrayBuffer(file);
  }
}

setupFileUpload('dropZoneHide', 'fileInputHide', 'infoHide', (buffer) => { hideFileBuffer = buffer; });
setupFileUpload('dropZoneExtract', 'fileInputExtract', 'infoExtract', (buffer) => { extractFileBuffer = buffer; });

// ============================================================================
// 3. NEW CRYPTO LAYER: EXACT MATCH WITH C++ NO-XOR SUBSTITUTION MATRIX
// ============================================================================

// Encryption JavaScript (Exact copy of C++ Math)
function encryptSubstitution(dataBytes, password) {
  let passLen = password.length;
  let shiftValue = 0;
  
  for (let i = 0; i < passLen; i++) {
    shiftValue += password.charCodeAt(i);
  }

  for (let i = 0; i < dataBytes.length; i++) {
    dataBytes[i] = (dataBytes[i] + shiftValue + i) % 256;
  }
  return dataBytes;
}

// Decryption JavaScript (Exact copy of C++ Math)
function decryptSubstitution(dataBytes, password) {
  let passLen = password.length;
  let shiftValue = 0;
  
  for (let i = 0; i < passLen; i++) {
    shiftValue += password.charCodeAt(i);
  }

  for (let i = 0; i < dataBytes.length; i++) {
    dataBytes[i] = (dataBytes[i] - shiftValue - i + (256 * 10)) % 256;
  }
  return dataBytes;
}

// --- EMBED/HIDE PROCESS ---
document.getElementById('btnHideProcess').addEventListener('click', () => {
  const secretText = document.getElementById('secretText').value;
  const password = document.getElementById('hidePassword').value;
  const status = document.getElementById('hideStatus');
  const progressBar = document.getElementById('hideProgress');

  if (!hideFileBuffer || !secretText || !password) {
    alert('Matrix Error: Please load BMP source image, input string payload, and authorization key.');
    return;
  }

  status.className = "status-text text-process";
  status.innerText = "Encrypting message via Substitution Matrix logic...";
  progressBar.style.width = "30%";

  setTimeout(() => {
    let encoder = new TextEncoder();
    let textBytes = encoder.encode(secretText);
    
    // Changing to No-XOR Dynamic Shift Encryption
    textBytes = encryptSubstitution(textBytes, password);

    let imageBuffer = new Uint8Array(hideFileBuffer);
    let startOffset = 54; 
    let textLength = textBytes.length;

    if ((startOffset + (textLength + 1) * 8) > imageBuffer.length) {
      status.className = "status-text text-error";
      status.innerHTML = "[-] Overflow: Image volume insufficient for payload!";
      progressBar.style.width = "0%";
      return;
    }

    status.innerText = "Embedding bits into BMP pixels (LSB Offset 54)...";
    progressBar.style.width = "70%";

    // Write Length (8 bits)
    for (let bit = 0; bit < 8; bit++) {
      let currentBit = (textLength >> bit) & 1;
      imageBuffer[startOffset] = (imageBuffer[startOffset] & 0xFE) | currentBit;
      startOffset++;
    }

    // Write Payload Bytes
    for (let i = 0; i < textLength; i++) {
      let currentByte = textBytes[i];
      for (let bit = 0; bit < 8; bit++) {
        let currentBit = (currentByte >> bit) & 1;
        imageBuffer[startOffset] = (imageBuffer[startOffset] & 0xFE) | currentBit;
        startOffset++;
      }
    }

    stegoImageBuffer = new Uint8Array(imageBuffer);
    
    const blob = new Blob([imageBuffer], { type: 'image/bmp' });
    generatedBlobUrl = URL.createObjectURL(blob);

    progressBar.style.width = "100%";
    status.className = "status-text text-success";
    status.innerHTML = "[+] Stego Matrix Compiled Successfully!";
    document.getElementById('btnHideDownload').disabled = false;

    // Fixed Automatic Migration: Loading buffer but STAYING on screen to let user download
    extractFileBuffer = stegoImageBuffer;
    document.getElementById('infoExtract').innerText = "AUTO-LOADED // secure_stego_output.bmp";

  }, 1000);
});

// Download Action
document.getElementById('btnHideDownload').addEventListener('click', () => {
  if (generatedBlobUrl) {
    const a = document.createElement('a');
    a.href = generatedBlobUrl;
    a.download = "secure_stego_output.bmp";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    // Automatically shift to extraction screen ONLY AFTER user actually downloads the file!
    setTimeout(() => {
      switchToExtractTab();
    }, 1000);
  }
});

// ============================================================================
// 4. EXTRACT PROCESS
// ============================================================================
document.getElementById('btnExtractProcess').addEventListener('click', () => {
  const password = document.getElementById('extractPassword').value;
  const status = document.getElementById('extractStatus');
  const output = document.getElementById('extractOutput');
  const progressBar = document.getElementById('extractProgress');
  const btnCopy = document.getElementById('btnCopy');

  if (!extractFileBuffer || !password) {
    alert('Access Denied: Missing stego source file or authorization passcode.');
    return;
  }

  status.className = "status-text text-process";
  status.innerText = "Reading structural LSB bit configuration (Offset 54)...";
  progressBar.style.width = "50%";

  setTimeout(() => {
    let imageBuffer = new Uint8Array(extractFileBuffer);
    let startOffset = 54;

    let textLength = 0;
    for (let bit = 0; bit < 8; bit++) {
      let extractedBit = imageBuffer[startOffset] & 1;
      textLength |= (extractedBit << bit);
      startOffset++;
    }

    if (textLength <= 0 || textLength > 2000) {
      status.className = "status-text text-error";
      status.innerHTML = "[-] Core Breach: Invalid data signature or incorrect key.";
      output.innerText = "—";
      progressBar.style.width = "0%";
      return;
    }

    let extractedBytes = new Uint8Array(textLength);
    for (let i = 0; i < textLength; i++) {
      let currentByte = 0;
      for (let bit = 0; bit < 8; bit++) {
        let extractedBit = imageBuffer[startOffset] & 1;
        currentByte |= (extractedBit << bit);
        startOffset++;
      }
      extractedBytes[i] = currentByte;
    }

    // Changing to No-XOR Dynamic Shift Decryption
    extractedBytes = decryptSubstitution(extractedBytes, password);

    let originalText = new TextDecoder().decode(extractedBytes);

    progressBar.style.width = "100%";
    status.className = "status-text text-success";
    status.innerHTML = "[+] Payload Decoupled & Extracted!";
    output.innerText = originalText;
    
    if (btnCopy) btnCopy.disabled = false;
  }, 1000);
});

// ============================================================================
// 5. SECURE COPY TO CLIPBOARD LAYER
// ============================================================================
document.getElementById('btnCopy').addEventListener('click', () => {
  const outputText = document.getElementById('extractOutput').innerText;
  
  if (!outputText || outputText === "—") {
    alert("Matrix Error: No payload available to copy.");
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(outputText)
      .then(() => {
        alert("Payload successfully copied to terminal system clipboard!");
      })
      .catch(err => {
        executeFallbackCopy(outputText);
      });
  } else {
    executeFallbackCopy(outputText);
  }
});

function executeFallbackCopy(text) {
  try {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.top = "-9999px";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    if (successful) {
      alert("Payload copied to clipboard via system layer fallback!");
    } else {
      throw new Error("System command execute rejection.");
    }
  } catch (err) {
    alert("Copy failed. Please manually select the text from the console output area.");
  }
}
