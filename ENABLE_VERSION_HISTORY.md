# Enable Version History

Version history is now available! This feature automatically saves a snapshot of your essay every time you make changes, allowing you to view and restore previous versions.

## How to Enable

If you already have a Supabase database set up, follow these steps:

### 1. Go to Your Supabase Dashboard

1. Visit [supabase.com](https://supabase.com)
2. Open your project
3. Go to the **SQL Editor** (in the left sidebar)

### 2. Run This SQL Command

Copy and paste this command into the SQL Editor and click "Run":

```sql
-- Enable automatic version history for essays
CREATE TRIGGER create_essay_version_trigger
    AFTER UPDATE ON public.essays
    FOR EACH ROW
    EXECUTE FUNCTION public.create_essay_version();
```

### 3. Verify It Works

You should see a success message: "Success. No rows returned"

That's it! Now every time you save changes to an essay, a version will be automatically created.

## Features

- **Automatic Capture**: Versions are created automatically when essay content changes
- **Efficient Storage**: Only stores versions when content actually changes (not metadata like title)
- **Unlimited History**: Keep as many versions as you want (within your Supabase storage limits)
- **Easy Restore**: View and restore any previous version with one click

## What's Next

The version history UI is now available in the app:
- Click the "History" button when editing an essay
- See all previous versions with timestamps
- Click any version to preview it
- Click "Restore" to revert to that version

## Technical Details

- Version numbering starts at 1 and increments automatically
- Versions are stored in the `essay_versions` table
- Row Level Security ensures you can only see your own versions
- Versions are automatically deleted when you delete the essay
