# Firebase Development Environment

This project is configured to use Firebase's native development tools for the best local development experience.

## Available Commands

### Firebase Development
- `npm run serve` - Build and serve with Firebase Hosting emulator
- `npm run serve:dev` - Build with watch mode + Firebase Hosting emulator  
- `npm run firebase:hosting` - Start Firebase Hosting emulator only
- `npm run firebase:emulators` - Start full Firebase emulator suite (requires Java)

### Traditional Development
- `npm run dev` - Vite development server (may have connectivity issues)
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Firebase Emulator URLs

When running Firebase emulators:
- **Hosting**: http://127.0.0.1:5002
- **Emulator UI**: http://127.0.0.1:4000 (when full suite is running)
- **Firestore**: http://127.0.0.1:8080 (requires Java)
- **Auth**: http://127.0.0.1:9099 (requires Java)

## Recommended Development Workflow

1. **For general development**: 
   ```bash
   npm run serve:dev
   ```
   This builds your code with watch mode and serves it through Firebase Hosting emulator.

2. **For testing production builds**:
   ```bash
   npm run serve
   ```
   This builds once and serves through Firebase Hosting emulator.

3. **For full Firebase testing** (requires Java):
   ```bash
   npm run firebase:emulators
   ```
   This starts Hosting, Firestore, and Auth emulators with the Firebase UI.

## Advantages of Firebase Development Environment

✅ **Exact production parity** - Same routing, headers, and behavior as production
✅ **CORS handling** - Proper CORS configuration out of the box  
✅ **Firebase integration** - Test Firestore and Auth locally
✅ **Hot reload** - With `serve:dev` command
✅ **Firebase UI** - Visual interface for debugging Firebase services
✅ **Multiple projects** - Easy switching between Firebase projects
✅ **Production testing** - Test exactly how your app will behave in production

## Troubleshooting

- If emulators fail to start, ensure no other processes are using the ports
- For Firestore emulator, install Java: https://www.java.com
- Check `firebase.json` for port configurations
- Use `firebase emulators:kill` to stop all running emulators