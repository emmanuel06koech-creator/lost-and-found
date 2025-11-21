# 🚀 TraceBack Setup Guide

Follow these steps to get your TraceBack Lost & Found website up and running:

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in
3. Click "New Project"
4. Fill in:
   - **Name**: TraceBack (or any name)
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to you
5. Wait for project to be created (2-3 minutes)

## Step 2: Get Your Credentials

1. In your Supabase project, go to **Settings** → **API**
2. Copy:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

## Step 3: Configure the Website

1. Open `supabase.js` in your project
2. Replace:
   ```javascript
   const SUPABASE_URL = "YOUR_SUPABASE_URL";
   const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
   ```
3. With your actual values:
   ```javascript
   const SUPABASE_URL = "https://xxxxx.supabase.co";
   const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";
   ```

## Step 4: Setup Database

1. In Supabase, go to **SQL Editor**
2. Click **New Query**
3. Copy and paste the entire contents of `setup.sql`
4. Click **Run** (or press Ctrl+Enter)
5. You should see "Success. No rows returned"

## Step 5: Setup Storage

1. In Supabase, go to **Storage**
2. Click **New bucket**
3. Name it: `item-images`
4. Make it **Public** (toggle the switch)
5. Click **Create bucket**
6. Go to **SQL Editor** again
7. Copy and paste the contents of `storage-policies.sql`
8. Click **Run**

## Step 6: Disable Email Confirmation (REQUIRED)

**⚠️ IMPORTANT:** You MUST disable email confirmation for the app to work properly:

1. Go to **Supabase Dashboard** → **Authentication** → **Settings**
2. Scroll to **"Email Auth"** section
3. Find **"Enable email confirmations"**
4. **Toggle it OFF** (make sure it's unchecked/gray)
5. Click **"Save"** button

**Why this is required:**

- Users will be automatically logged in after signup
- No email verification required
- Immediate access to the platform
- Better user experience

**Note:** This setting is in Supabase Dashboard, not in code. You cannot change it programmatically.

## Step 7: Run the Website

### Option A: VS Code Live Server (Easiest - Recommended)

1. Install the **Live Server** extension in VS Code:

   - Open VS Code Extensions (Ctrl+Shift+X)
   - Search for "Live Server" by Ritwick Dey
   - Click Install

2. Open the project in VS Code

3. Right-click on `index.html` in the file explorer

4. Select **"Open with Live Server"**

5. Your browser will open automatically at `http://localhost:5000` (or similar port)

### Option B: Node.js http-server

**Using Node.js:**

```bash
npx http-server -p 5000
```

Then visit: `http://localhost:5000`

**Note:** Make sure you're in the project directory when running this command.

### Option C: Simple File Opening

- Just open `index.html` directly in your browser
- Note: Some features may not work due to CORS restrictions

## Step 8: Test It Out!

1. **Register** a new account
2. **Login** with your credentials
3. **Report** a lost or found item
4. **Upload** a photo
5. **Search** for items on the homepage
6. **View** your dashboard

## ✅ Verification Checklist

- [ ] Supabase project created
- [ ] Credentials added to `supabase.js`
- [ ] Database tables created (run `setup.sql`)
- [ ] Storage bucket `item-images` created and set to public
- [ ] Storage policies applied (run `storage-policies.sql`)
- [ ] Website opens in browser
- [ ] Can register new user
- [ ] Can login
- [ ] Can post items
- [ ] Can upload images
- [ ] Can search items

## 🐛 Common Issues

### "Supabase library not loaded"

- Make sure `index.html` includes the Supabase CDN script before other scripts
- Check browser console for errors

### "Error uploading image"

- Verify `item-images` bucket exists and is public
- Check storage policies are applied
- Ensure you're logged in

### "Items not showing"

- Check RLS policies in Supabase
- Verify items have `status = 'active'`
- Check browser console for errors

### "Can't login/register"

- Check Supabase URL and key are correct
- Verify email confirmation is disabled (or check email)
- Check browser console for detailed errors

## 📚 Next Steps

- Customize colors in `styles.css`
- Add more categories
- Deploy to hosting (Netlify, Vercel, GitHub Pages)
- Add email notifications
- Add more features!

---

**Need help?** Check the main `README.md` for more details.
