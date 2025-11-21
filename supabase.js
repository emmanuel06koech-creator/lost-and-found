// Supabase configuration
// Replace these values with your Supabase project credentials
const SUPABASE_URL = 'https://wgteqiglyggthctpiqkc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndndGVxaWdseWdndGhjdHBpcWtjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2NTE5ODIsImV4cCI6MjA3OTIyNzk4Mn0.35KTrDSGCeD5kVrzuGk5Z6nYXm_DuC8mpTXRNyQEK8Q';

// Initialize Supabase client
// Wait for the Supabase library to load
let supabase = null;

function initSupabase() {
    if (supabase) return supabase;
    
    // Check if Supabase library is loaded
    if (typeof window.supabase !== 'undefined' && window.supabase && window.supabase.createClient) {
        try {
            supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            console.log('Supabase client initialized successfully');
            return supabase;
        } catch (error) {
            console.error('Error initializing Supabase client:', error);
            return null;
        }
    } else {
        console.warn('Supabase library not loaded yet. Make sure to include: <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>');
        return null;
    }
}

// Try to initialize immediately
supabase = initSupabase();

// Also try to initialize when window loads (in case script loads before Supabase CDN)
if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
        if (!supabase) {
            supabase = initSupabase();
        }
    });
}

