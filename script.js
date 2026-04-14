const urlInput = document.getElementById('request-url');
const methodInput = document.getElementById('request-method');
const headersInput = document.getElementById('request-headers');
const bodyInput = document.getElementById('request-body');
const timeoutInput = document.getElementById('request-timeout');
const sendButton = document.getElementById('send-request');
const responseOutput = document.getElementById('response-output');
const responseStatus = document.getElementById('response-status');

function parseJsonInput(value, fallback) {
  if (!value.trim()) return fallback;
  try {
    return JSON.parse(value);
  } catch (err) {
    throw new Error('Invalid JSON format. Please check headers/body.');
  }
}

function formatResponse(data) {
  if (typeof data === 'string') {
    try {
      return JSON.stringify(JSON.parse(data), null, 2);
    } catch {
      return data;
    }
  }
  return JSON.stringify(data, null, 2);
}

async function sendRequest() {
  const url = urlInput.value.trim();
  const method = methodInput.value;
  const rawHeaders = headersInput.value;
  const rawBody = bodyInput.value;
  const timeoutSeconds = Number(timeoutInput.value) || 30;

  if (!url) {
    alert('Please enter a valid request URL.');
    return;
  }

  let headers = {};
  try {
    headers = parseJsonInput(rawHeaders, {});
  } catch (error) {
    alert(error.message);
    return;
  }

  let body;
  if (rawBody.trim()) {
    try {
      body = parseJsonInput(rawBody, null);
    } catch (error) {
      alert(error.message);
      return;
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutSeconds * 1000);

  const options = {
    method,
    headers,
    signal: controller.signal,
  };

  if (body !== undefined && method !== 'GET' && method !== 'DELETE') {
    options.body = JSON.stringify(body);
    if (!Object.keys(headers).some((key) => key.toLowerCase() === 'content-type')) {
      options.headers = { ...headers, 'Content-Type': 'application/json' };
    }
  }

  responseStatus.textContent = 'Loading...';
  responseOutput.textContent = 'Waiting for response...';
  sendButton.disabled = true;

  try {
    const response = await fetch(url, options);
    const text = await response.text();
    let data = text;

    try {
      data = JSON.parse(text);
    } catch {
      // leave as text
    }

    responseStatus.textContent = `${response.status} ${response.statusText}`;
    responseOutput.textContent = formatResponse(data);
  } catch (error) {
    const message = error.name === 'AbortError' ? 'Request timed out.' : error.message;
    responseStatus.textContent = 'Error';
    responseOutput.textContent = message;
  } finally {
    clearTimeout(timeoutId);
    sendButton.disabled = false;
  }
}

sendButton.addEventListener('click', sendRequest);
