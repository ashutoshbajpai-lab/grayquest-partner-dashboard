document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements — match IDs in index.html
  const loginForm = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const emailGroup = document.getElementById('email-group');
  const passwordGroup = document.getElementById('password-group');
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');

  const passwordToggle = document.getElementById('password-toggle');
  const eyeIcon = document.getElementById('eye-icon');
  const eyeOffIcon = document.getElementById('eye-off-icon');

  const submitBtn = document.getElementById('submit-btn');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnLoader = submitBtn.querySelector('.btn-loader');

  const forgotPasswordBtn = document.getElementById('forgot-password-btn');
  const signupLink = document.getElementById('signup-link');

  // 1. Password Visibility Toggle
  passwordToggle.addEventListener('click', () => {
    const isPassword = passwordInput.getAttribute('type') === 'password';
    passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
    if (isPassword) {
      eyeIcon.classList.add('hidden');
      eyeOffIcon.classList.remove('hidden');
      passwordToggle.setAttribute('aria-label', 'Hide password');
    } else {
      eyeIcon.classList.remove('hidden');
      eyeOffIcon.classList.add('hidden');
      passwordToggle.setAttribute('aria-label', 'Show password');
    }
  });

  // 2. Clear errors on input
  const clearError = (group, errorEl) => {
    group.classList.remove('error');
    errorEl.style.display = 'none';
  };

  emailInput.addEventListener('input', () => clearError(emailGroup, emailError));
  passwordInput.addEventListener('input', () => clearError(passwordGroup, passwordError));

  // 3. Validation
  const validateForm = () => {
    let isValid = true;
    const emailVal = emailInput.value.trim();
    const passwordVal = passwordInput.value;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailVal || !emailRegex.test(emailVal)) {
      emailError.textContent = 'Please enter a valid email address';
      emailGroup.classList.add('error');
      emailError.style.display = 'block';
      isValid = false;
    }

    if (!passwordVal || passwordVal.length < 4) {
      passwordError.textContent = 'Password is required';
      passwordGroup.classList.add('error');
      passwordError.style.display = 'block';
      isValid = false;
    }

    return isValid;
  };

  // 4. Registered partner accounts (approved users from localStorage)
  const getApprovedUsers = () => {
    const all = JSON.parse(localStorage.getItem('gq_pending_users') || '[]');
    return all.filter(u => u.status === 'Approved');
  };

  // 5. Form Submit Handler
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);

    const emailVal = emailInput.value.trim();
    const passwordVal = passwordInput.value;

    setTimeout(() => {
      setLoading(false);

      // --- Admin credentials ---
      if (emailVal === 'ashutosh.bajpai@grayquest.com' && passwordVal === 'ashutosh.bajpai@') {
        localStorage.setItem('gq_partner_session', JSON.stringify({
          role: 'admin',
          email: emailVal,
          name: 'Ashutosh Bajpai'
        }));
        showToast('Login Successful', 'Welcome back, Ashutosh! Redirecting...', 'success');
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 1400);
        return;
      }

      // --- Approved partner accounts ---
      const approvedUsers = getApprovedUsers();
      const matchedUser = approvedUsers.find(u => u.email === emailVal && u.password === passwordVal);
      if (matchedUser) {
        localStorage.setItem('gq_partner_session', JSON.stringify({
          role: 'partner',
          email: matchedUser.email,
          name: matchedUser.name
        }));
        showToast('Login Successful', `Welcome, ${matchedUser.name}! Redirecting...`, 'success');
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 1400);
        return;
      }

      // --- Failed ---
      showToast(
        'Authentication Failed',
        'Invalid credentials, or your account is pending admin approval.',
        'error'
      );
    }, 1400);
  });

  // Helper: loading state
  const setLoading = (on) => {
    submitBtn.disabled = on;
    btnText.classList.toggle('hidden', on);
    btnLoader.classList.toggle('hidden', !on);
  };

  // 6. Toast system
  const showToast = (title, message, type = 'info') => {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
      success: `<svg class="toast-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
      error:   `<svg class="toast-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
      info:    `<svg class="toast-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
    };

    toast.innerHTML = `
      ${icons[type] || icons.info}
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" aria-label="Close">×</button>
    `;

    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);

    toast.querySelector('.toast-close').addEventListener('click', () => dismissToast(toast));
    setTimeout(() => dismissToast(toast), 5000);
  };

  const dismissToast = (toast) => {
    toast.classList.remove('show');
    setTimeout(() => toast.parentNode && toast.parentNode.removeChild(toast), 400);
  };

  // 7. Forgot Password
  forgotPasswordBtn.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('Password Reset', 'Contact ashutosh.bajpai@grayquest.com to reset your password.', 'info');
  });

  // 8. Sign up link
  signupLink.addEventListener('click', (e) => {
    e.preventDefault();
    window.location.href = 'signup.html';
  });
});
