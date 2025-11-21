# 🔍 TraceBack - Lost & Found Platform

A modern, full-featured Lost & Found website built with vanilla HTML/CSS/JavaScript and Supabase.

## ✨ Features

- 🔐 **User Authentication** - Email/password signup and login
- 📝 **Post Items** - Report lost or found items with photos
- 🔍 **Search & Filter** - Search by title/description, filter by category, type, and location
- 📸 **Image Upload** - Upload photos for items
- 💬 **Claim System** - Users can claim items they believe are theirs
- 📊 **Dashboard** - Manage your posted items, view statistics
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile

## 🚀 Quick Start

### 1. Setup Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your **Project URL** and **anon/public key** from Settings > API

### 2. Configure Supabase

Update `supabase.js` with your credentials:

```javascript
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
```

### 3. Create Database Tables

Run the following SQL in your Supabase SQL Editor:

```sql
-- Create profiles table
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create items table
CREATE TABLE items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('lost', 'found')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    photo_url TEXT,
    location TEXT NOT NULL,
    date_event DATE NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'returned')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create claims table
CREATE TABLE claims (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    item_id UUID REFERENCES items(id) ON DELETE CASCADE NOT NULL,
    claimant_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles"
    ON profiles FOR SELECT
    USING (true);

CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- Items policies
CREATE POLICY "Anyone can view active items"
    ON items FOR SELECT
    USING (status = 'active' OR auth.uid() = user_id);

CREATE POLICY "Users can insert own items"
    ON items FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own items"
    ON items FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own items"
    ON items FOR DELETE
    USING (auth.uid() = user_id);

-- Claims policies
CREATE POLICY "Users can view claims on their items"
    ON claims FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM items
            WHERE items.id = claims.item_id
            AND items.user_id = auth.uid()
        )
        OR claimant_id = auth.uid()
    );

CREATE POLICY "Users can insert claims"
    ON claims FOR INSERT
    WITH CHECK (auth.uid() = claimant_id);

CREATE POLICY "Item owners can update claims"
    ON claims FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM items
            WHERE items.id = claims.item_id
            AND items.user_id = auth.uid()
        )
    );
```

### 4. Setup Storage Bucket

1. Go to **Storage** in your Supabase dashboard
2. Create a new bucket named `item-images`
3. Set it to **Public**
4. Add the following policy:

```sql
-- Storage policy for item-images bucket
CREATE POLICY "Anyone can view images"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'item-images');

CREATE POLICY "Authenticated users can upload images"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'item-images'
        AND auth.role() = 'authenticated'
    );

CREATE POLICY "Users can update own images"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'item-images'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can delete own images"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'item-images'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );
```

### 5. Run the Website

### Option 1: Using VS Code Live Server (Recommended)

1. Install the **Live Server** extension in VS Code
2. Right-click on `index.html`
3. Select **"Open with Live Server"**
4. The site will open automatically in your browser (usually on `http://localhost:5000` or `http://127.0.0.1:5000`)

### Option 2: Using Node.js http-server

```bash
# Install http-server globally (one time)
npm install -g http-server

# Or use npx (no installation needed)
npx http-server -p 5000
```

Then visit `http://localhost:5000`

### Option 3: Direct File Opening

Simply open `index.html` directly in your browser (note: some features may not work due to CORS restrictions)

## 📁 Project Structure

```
traceback/
│── index.html          # Homepage with search and item listings
│── login.html          # Login page
│── register.html       # Registration page
│── report.html         # Form to post lost/found items
│── item.html           # Item detail page
│── dashboard.html      # User dashboard
│── styles.css          # All styles
│── app.js              # Main application logic
│── supabase.js         # Supabase client configuration
│── utils.js            # Utility functions
│── assets/             # Images and assets
│   └── logo.png        # Logo placeholder
│── README.md           # This file
```

## 🎨 Customization

### Colors

Edit the CSS variables in `styles.css`:

```css
:root {
  --primary-color: #2e52ff;
  --primary-dark: #1e3dd9;
  --secondary-color: #f5f5f5;
  /* ... */
}
```

### Categories

Update the category options in:

- `index.html` (filter dropdown)
- `report.html` (form dropdown)

## 🔒 Security Notes

- Row Level Security (RLS) is enabled on all tables
- Users can only modify their own items
- Storage policies restrict uploads to authenticated users
- All user input is escaped to prevent XSS attacks

## 🐛 Troubleshooting

### Images not uploading

- Check that the `item-images` bucket exists and is public
- Verify storage policies are set correctly
- Check browser console for errors

### Authentication not working

- Verify Supabase URL and anon key in `supabase.js`
- **IMPORTANT:** Disable email confirmation in Supabase Dashboard → Authentication → Settings
- Ensure RLS policies allow the operations you need
- Check browser console for detailed error messages

### Items not showing

- Check RLS policies allow SELECT operations
- Verify items have `status = 'active'`
- Check browser console for errors

## 📝 License

This project is open source and available for personal and commercial use.

## 🤝 Contributing

Feel free to fork, modify, and use this project for your own Lost & Found platform!

---

**Built with ❤️ using Supabase and vanilla JavaScript**
