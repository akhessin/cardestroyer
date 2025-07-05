# Car Destroyer 🚗💥

A fast-paced arcade game where you destroy cars while avoiding bicycles! Built with React, Firebase, and deployed on Firebase Hosting.

## 🎮 Play Now

Live game: [https://cardestroyer-a61d1.web.app](https://cardestroyer-a61d1.web.app)

## 🚀 Features

- **13 Unique Destroyers**: Each with special abilities and super skills
- **35 Challenging Levels**: Progressive difficulty across different environments
- **Weekly Leaderboards**: Compete globally for the top spot
- **10 Language Support**: Play in your preferred language
- **Glass Morphism UI**: Modern, sleek interface design
- **Mobile Optimized**: Touch controls for phones and tablets
- **Offline Support**: Play without internet connection

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4
- **Backend**: Firebase (Firestore, Auth, Hosting)
- **Languages**: JavaScript (ES6+)
- **Styling**: Tailwind CSS with custom animations
- **Build Tool**: Vite 6.3

## 📦 Installation

1. Clone the repository:
```bash
git clone https://github.com/akhessin/cardestroyer.git
cd cardestroyer
```

2. Install dependencies:
```bash
npm install
```

3. Run development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

## 🔄 Version Control

This project uses semantic versioning (MAJOR.MINOR.PATCH):
- **MAJOR**: Breaking changes
- **MINOR**: New features
- **PATCH**: Bug fixes

### Deployment Commands

```bash
# Deploy to both Firebase and GitHub (recommended)
npm run deploy:all

# Quick deploy (auto-commit with generic message)
npm run deploy:quick

# Deploy patch version (bug fixes)
npm run deploy:patch

# Deploy minor version (new features)
npm run deploy:minor

# Deploy major version (breaking changes)
npm run deploy:major
```

### Rollback to Previous Version

```bash
# List all versions
git tag -l

# Checkout specific version
git checkout v1.2.49

# Build and deploy
npm run build
firebase deploy --only hosting
```

## 📝 Development

### Project Structure

```
car-destroyer-hosting/
├── src/
│   ├── components/     # React components
│   ├── locales/       # Translation files
│   ├── utils/         # Utility functions
│   ├── App.jsx        # Main application
│   └── version.js     # Version management
├── dist/              # Build output (git ignored)
├── public/            # Static assets
├── package.json       # Dependencies
└── vite.config.js     # Vite configuration
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run deploy` - Deploy to Firebase
- `npm run i18n:check` - Validate translations

## 🌍 Internationalization

The game supports 10 languages:
- English (en)
- German (de)
- Spanish (es)
- French (fr)
- Italian (it)
- Portuguese (pt)
- Greek (el)
- Romanian (ro)
- Chinese (zh)
- Japanese (ja)

Translation files are located in `src/locales/`.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Message Format

We follow conventional commits:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes
- `refactor:` Code refactoring
- `test:` Test additions/changes
- `chore:` Maintenance tasks

## 📄 License

This project is proprietary software. All rights reserved.

## 👤 Author

**Mark Khessin**

## 🙏 Acknowledgments

- Built with Claude Code assistance
- Inspired by classic arcade games
- Special thanks to all beta testers