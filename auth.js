// TraceBack - Authentication Module
// Handles login, registration, and authentication logic

/**
 * Initialize login page
 */
function initLoginPage() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) {
        console.error('Login form not found');
        return;
    }

    // Remove any existing event listeners by cloning the form
    const newForm = loginForm.cloneNode(true);
    loginForm.parentNode.replaceChild(newForm, loginForm);
    
    newForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!supabase) {
            showNotification('Supabase is not initialized. Please refresh the page.', 'error');
            return;
        }

        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const submitBtn = newForm.querySelector('button[type="submit"]');
        
        if (!emailInput || !passwordInput) {
            showNotification('Email or password field not found', 'error');
            return;
        }

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        
        if (!email || !password) {
            showNotification('Please fill in all fields', 'error');
            return;
        }
        
        submitBtn.disabled = true;
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Logging in...';

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                // Provide more helpful error messages
                let errorMessage = error.message;
                
                if (error.message.includes('Invalid login credentials') || error.message.includes('Invalid')) {
                    errorMessage = 'Invalid email or password. Please check your credentials and try again.';
                } else if (error.message.includes('Email not confirmed')) {
                    errorMessage = 'Please verify your email address. Check your inbox for the confirmation link.';
                } else if (error.message.includes('Too many requests')) {
                    errorMessage = 'Too many login attempts. Please wait a moment and try again.';
                }
                
                showNotification(errorMessage, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            } else {
                showNotification('Login successful!', 'success');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1000);
            }
        } catch (err) {
            console.error('Login error:', err);
            showNotification('An error occurred during login. Please try again.', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    });
}

/**
 * Initialize register page
 */
function initRegisterPage() {
    const registerForm = document.getElementById('registerForm');
    if (!registerForm) {
        console.error('Register form not found');
        return;
    }

    // Remove any existing event listeners by cloning the form
    const newForm = registerForm.cloneNode(true);
    registerForm.parentNode.replaceChild(newForm, registerForm);
    
    newForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!supabase) {
            showNotification('Supabase is not initialized. Please refresh the page.', 'error');
            return;
        }

        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const nameInput = document.getElementById('name');
        const phoneInput = document.getElementById('phone');
        const submitBtn = newForm.querySelector('button[type="submit"]');
        
        if (!emailInput || !passwordInput || !nameInput || !phoneInput) {
            showNotification('One or more form fields not found', 'error');
            return;
        }

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        
        if (!email || !password || !name || !phone) {
            showNotification('Please fill in all fields', 'error');
            return;
        }

        if (password.length < 6) {
            showNotification('Password must be at least 6 characters long', 'error');
            return;
        }
        
        submitBtn.disabled = true;
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Creating account...';

        try {
            // Create auth user with metadata (will be used by database trigger)
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        name: name,
                        phone: phone
                    },
                    emailRedirectTo: window.location.origin
                }
            });

            if (authError) {
                showNotification(authError.message, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }

            // Profile should be created automatically by database trigger
            // But we'll try to update it with the correct info if needed
            if (authData && authData.user) {
                // Wait a moment for trigger to execute
                await new Promise(resolve => setTimeout(resolve, 500));
                
                // Try to update profile with name and phone (trigger might have created it with defaults)
                const { error: profileError } = await supabase
                    .from('profiles')
                    .upsert({
                        id: authData.user.id,
                        name: name,
                        phone: phone
                    }, {
                        onConflict: 'id'
                    });

                if (profileError) {
                    console.error('Profile update error:', profileError);
                    // Don't show error if it's just a permission issue - trigger should have created it
                    if (profileError.code !== '42501' && profileError.code !== 'PGRST116') {
                        console.warn('Profile might have been created by trigger. Error:', profileError.message);
                    }
                }
                
                // Auto-login after signup (email confirmation should be disabled)
                if (authData.session) {
                    // User is automatically logged in
                    showNotification('Account created successfully! You are now logged in.', 'success');
                    setTimeout(() => {
                        window.location.href = 'index.html';
                    }, 1500);
                } else {
                    // No session - try to sign in immediately (should work if email confirmation is disabled)
                    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
                        email,
                        password
                    });
                    
                    if (signInError) {
                        // If sign in fails, it might be a timing issue - wait and try once more
                        console.warn('Auto-login failed, retrying...', signInError);
                        await new Promise(resolve => setTimeout(resolve, 1000));
                        
                        const { data: retryData, error: retryError } = await supabase.auth.signInWithPassword({
                            email,
                            password
                        });
                        
                        if (retryError) {
                            console.error('Retry login failed:', retryError);
                            showNotification('Account created! Please log in with your credentials.', 'success');
                            setTimeout(() => {
                                window.location.href = 'login.html';
                            }, 2000);
                        } else {
                            showNotification('Account created and logged in successfully!', 'success');
                            setTimeout(() => {
                                window.location.href = 'index.html';
                            }, 1500);
                        }
                    } else {
                        // Successfully signed in after signup
                        showNotification('Account created and logged in successfully!', 'success');
                        setTimeout(() => {
                            window.location.href = 'index.html';
                        }, 1500);
                    }
                }
            } else {
                showNotification('Account creation failed. Please try again.', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        } catch (err) {
            console.error('Registration error:', err);
            showNotification('An error occurred during registration. Please try again.', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    });
}

/**
 * Logout user
 */
async function logout() {
    if (!supabase) {
        showNotification('Supabase is not initialized.', 'error');
        return;
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
        showNotification(error.message, 'error');
    } else {
        showNotification('Logged out successfully', 'success');
        window.location.href = 'index.html';
    }
}

// Make functions available globally
window.initLoginPage = initLoginPage;
window.initRegisterPage = initRegisterPage;
window.logout = logout;

