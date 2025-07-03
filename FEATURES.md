# Car Destroyer - New Features

## Version 1.0.0 - Released 2024-12-06

### 1. Frost Destroyer Enhancement
- **Frost destroyer now freezes ALL cars on the same road for 5 seconds**
- Visual freeze effect with ice crystals and frozen border
- Cars completely stop (0 speed) when frozen
- Updated description: "Friert alle Autos auf der Straße für 5 Sekunden ein"

### 2. Daily Life Reset System
- Lives are now reset to 5 at the start of each calendar day
- Reset is based on actual date change, not page reload
- System tracks `lastDailyReset` to ensure proper daily reset

### 3. Account Reset Protection
- Added double confirmation dialog when resetting account
- Shows current progress (points, coins, unlocked levels) before reset
- Second confirmation required with "LETZTE WARNUNG!" (FINAL WARNING)

### 4. Version Management System
- Automatic version checking on app startup
- Version stored in Firebase at `app_config/version`
- Players warned if using outdated version
- Version displayed at bottom of main menu
- Deployment script (`npm run deploy`) automatically increments version

### 5. PIN-Based Authentication System
- Players now create accounts with Name + 4-digit PIN
- PIN is hashed before storage for security
- Custom user ID generated from name + PIN combination
- Beautiful PIN entry interface with numerical buttons

### 6. Cross-Device Play
- Same account accessible from multiple devices
- Login with Name + PIN to access your account anywhere
- Progress synced across all devices in real-time

### 7. Improved Account Management
- **Account Switch**: Log out while preserving all data
- **Name Change**: Change display name (costs coins, limited to 3 times)
- **PIN Change**: Update PIN for security (requires current PIN verification)
- All data preserved when switching accounts

### 8. User Mapping System
- Firebase path: `user_mappings/{customUserId}`
- Maps custom user IDs (name_pin) to Firebase UIDs
- Enables PIN-based login across devices
- Secure PIN verification before account access

## Technical Implementation

### Database Structure
```
artifacts/{appId}/
├── users/{userId}/
│   └── game_progress/main (player data)
├── public/data/
│   ├── user_mappings/{customUserId} (PIN mappings)
│   ├── app_config/version (current version)
│   ├── leaderboard_weekly/{weekId}/entries
│   ├── player_trophies/{userId}
│   └── weekly_champions/{weekId}
```

### Deployment
To deploy a new version:
```bash
npm run deploy
```
This will:
1. Increment version number
2. Build the app
3. Deploy to Firebase

### Security Notes
- PINs are hashed before storage
- User mappings use custom IDs (not exposing Firebase UIDs)
- PIN required for all account operations
- Original Firebase auth maintained for backend security