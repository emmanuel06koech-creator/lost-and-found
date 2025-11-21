# How to Disable Email Confirmation in Supabase

## Quick Steps

1. **Go to Supabase Dashboard**
   - Visit: https://supabase.com/dashboard
   - Select your project

2. **Navigate to Authentication Settings**
   - Click on **"Authentication"** in the left sidebar
   - Click on **"Settings"** (or go to Authentication → Settings)

3. **Disable Email Confirmation**
   - Scroll down to **"Email Auth"** section
   - Find **"Enable email confirmations"**
   - **Toggle it OFF** (should be gray/unchecked)
   - Click **"Save"** button

4. **Verify the Setting**
   - Make sure the toggle is OFF
   - The setting should be saved

## What This Does

✅ **With Email Confirmation DISABLED:**
- Users can sign up and immediately log in
- No email verification required
- Better for development and testing
- Users are automatically logged in after signup

❌ **With Email Confirmation ENABLED:**
- Users must verify email before logging in
- Confirmation email is sent after signup
- Users cannot log in until email is verified

## Important Notes

- This is a **server-side setting** in Supabase
- It cannot be changed through code
- Must be configured in the Supabase Dashboard
- Changes take effect immediately
- For production, you may want to re-enable email confirmation for security

## Troubleshooting

**If users still can't log in after disabling:**
1. Make sure you clicked "Save" after toggling
2. Try signing up a new user (old users may still need verification)
3. Check browser console for any errors
4. Verify the setting is actually OFF in the dashboard

---

**After disabling email confirmation, your TraceBack app will:**
- Automatically log users in after signup
- Allow immediate login without email verification
- Work seamlessly for development and testing

