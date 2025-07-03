# Translation Audit Report - Authentication and Account Management

## Summary
This report documents all translation keys used in authentication and account management flows, identifies missing translations, and lists hardcoded strings that should be translated.

## Translation Keys Used

### System Messages (`system.*`)
- `system.accountLoadError` - "Could not create/load account."
- `system.accountOptions` - "Account Options"
- `system.accountSecureTitle` - "Secure Account"
- `system.alreadyOwned` - "Already Owned"
- `system.alreadyOwnedMessage` - "{destroyer} is already yours."
- `system.changeName` - "Change Name"
- `system.changeNameDesc` - "Your progress, points and coins will be kept..."
- `system.changePinDesc` - "Change your PIN for additional security..."
- `system.changePlayerName` - "Change Player Name"
- `system.chooseOption` - "Choose an option:"
- `system.confirmChange` - "Confirm & Change"
- `system.confirmPin` - "Confirm PIN"
- `system.confirmSwitchAccount` - "Confirm: Switch Account?"
- `system.confirmSwitchMessage` - "Do you want to log out and switch..."
- `system.connectionError` - "Connection Error"
- `system.costForChange` - "Cost for this change:"
- `system.currentName` - "Your current name:"
- `system.error` - "Error"
- `system.invalidCredentials` - "Please enter a name and a 4-digit PIN..."
- `system.invalidLoginCredentials` - "Please enter your name and PIN..."
- `system.invalidPinFormat` - "PIN may only contain numbers."
- `system.invalidPinLength` - "PIN must be 4 digits. Entered: {length} digits."
- `system.loading` - "Loading..."
- `system.loggedOut` - "Logged Out"
- `system.loggedOutMessage` - "You have been successfully logged out..."
- `system.login` - "Login"
- `system.logoutError` - "Logout failed."
- `system.migrationComplete` - "Data successfully migrated!"
- `system.missing` - "missing"
- `system.nameChanged` - "Your player name has been changed to..."
- `system.nameChangeLimitReached` - "You have reached your name change limit..."
- `system.nameChangeCoinsNeeded` - "You need {cost} coins for the name change..."
- `system.nameRequired` - "Error: Name Required"
- `system.nameRequiredMessage` - "Please enter a new name."
- `system.nameTooLong` - "Error: Name Too Long"
- `system.nameTooLongMessage` - "Name can be max 15 characters."
- `system.nameUnchanged` - "Info"
- `system.nameUnchangedMessage` - "The new name is the same as the old one..."
- `system.newPlayerName` - "New player name (max 15 characters)"
- `system.noName` - "None yet"
- `system.noPinMessage` - "You haven't set a PIN for your account yet..."
- `system.noPinWarning` - "Without a PIN, your account is only available..."
- `system.pinBenefit1` - "Play on any device (phone, tablet, PC)"
- `system.pinBenefit2` - "Protect your account"
- `system.pinBenefit3` - "Log in anytime with name + PIN"
- `system.pinBenefit4` - "Never lose your progress"
- `system.pinChanged` - "Your PIN has been successfully changed."
- `system.pinChangeError` - "Could not change PIN."
- `system.pinCreated` - "Your PIN has been successfully created..."
- `system.pinError` - "Could not create PIN."
- `system.pinProtectTitle` - "Enable PIN Protection!"
- `system.pinRequired` - "PIN required"
- `system.pinRequiredMessage` - "Please enter a 4-digit PIN."
- `system.pinVerifyError` - "Could not verify PIN."
- `system.remainingChanges` - "You have {changes} more name change..."
- `system.reloadPage` - "Reload page"
- `system.safariError` - "Safari blocks the connection to Firebase..."
- `system.success` - "Success!"
- `system.switchAccount` - "Switch Account"
- `system.switchAccountDesc` - "Log out and switch to another account..."
- `system.welcomeBack` - "Welcome back!"
- `system.wrongPin` - "Wrong PIN"
- `system.wrongPinForName` - "The entered PIN is incorrect for this name."
- `system.yesSwitchAccount` - "Yes, switch account"

### Account Messages (`account.*`)
- `account.createDescription` - "Create new account:"
- `account.createPinPrompt` - "Create a 4-digit PIN:"
- `account.createTitle` - "Create Account"
- `account.enterPinPrompt` - "Enter your PIN:"
- `account.loginDescription` - "Login with existing account:"
- `account.loginTitle` - "Login"
- `account.nameInputPlaceholder` - "Player name (max 15 characters)"
- `account.newPin` - "New PIN:"
- `account.pinBenefits.crossDevice` - "Play on multiple devices with the same account"

### PIN Messages (`pin.*`)
- `pin.message` - "Enter your current PIN:"
- **`pin.delete`** - ⚠️ **MISSING TRANSLATION**

### Menu Messages (`menu.*`)
- `menu.changeAccountButton` - "Switch Account"
- `menu.changePinButton` - "Change PIN"
- `menu.createAccountButton` - "Create Account"
- `menu.guest` - "Guest"
- `menu.namePrompt` - "What would you like to be called?"
- `menu.welcome` - "Welcome"

### Button Labels (`buttons.*`)
- `buttons.cancel` - "Cancel"
- `buttons.confirm` - "Confirm"
- `buttons.continue` - "Continue"
- `buttons.ok` - "OK"

### Error Messages (`errors.*`)
- `errors.authError` - "Authentication error"
- `errors.invalidPin` - "Invalid PIN"
- `errors.loadingFailed` - "Loading failed"

### Modal Messages (`modal.*`)
- `modal.createPin` - "Create PIN"

## Missing Translations

1. **`pin.delete`** - Used for the delete button in the PIN input interface. This key is referenced in the code but missing from all translation files.

## Hardcoded Strings

The following strings are hardcoded in the canvas rendering and should potentially be translated:

1. **Game Title Elements:**
   - `'CAR'` - Part of the game title animation
   - `'DESTROYER'` - Part of the game title animation

2. **Environment Labels:**
   - `'MAIL'` - Mailbox label
   - `'NEWS'` - News stand label
   - `'DESERT'` - Desert sign text
   - `'AHEAD'` - Desert sign text
   - `'CITY'` - Terminal label
   - `'NET'` - Terminal label
   - `'CARGO'` - Blimp label
   - `'MARK'` - Car marking
   - `'FUEL'`, `'OIL'`, `'CHEM'` - Tank labels
   - `'$2.50'` - Parking meter price
   - `'~'` - Desert sign decoration
   - `'!'` - Warning sign

## Recommendations

1. **Add Missing Translation:**
   - Add `"delete": "Delete"` to the `pin` section in all translation files

2. **Consider Translating Environment Labels:**
   - These hardcoded strings could be moved to a new translation section like `environment.*` or `labels.*`
   - Example:
     ```json
     "labels": {
       "mail": "MAIL",
       "news": "NEWS",
       "desert": "DESERT",
       "ahead": "AHEAD",
       "city": "CITY",
       "net": "NET",
       "cargo": "CARGO",
       "mark": "MARK",
       "fuel": "FUEL",
       "oil": "OIL",
       "chem": "CHEM"
     }
     ```

3. **Review Usage:**
   - All authentication and account management flows properly use translation keys
   - No hardcoded error messages or UI text found in these flows
   - The implementation follows good i18n practices for user-facing text

## Validation Results

✅ All error messages use translation keys
✅ All success messages use translation keys
✅ All UI labels and prompts use translation keys
✅ Dynamic content (names, counts) properly uses interpolation
❌ One missing translation key: `pin.delete`
⚠️ Several environment/game labels are hardcoded but may be intentionally left in English