import React, { useState, useEffect } from 'react';
import { Loader2, Volume2, VolumeX, Music, Zap, X } from 'lucide-react';

// Modern 3D Button Component inspired by Brawl Stars
export const Button3D = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  size = 'md', 
  disabled = false,
  loading = false,
  icon = null,
  fullWidth = false,
  className = '',
  ...props 
}) => {
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState([]);
  
  const variants = {
    primary: 'bg-gradient-primary text-white',
    secondary: 'bg-gradient-secondary text-white',
    accent: 'bg-gradient-accent text-gray-900',
    success: 'bg-gradient-to-r from-green-500 to-green-600 text-white',
    danger: 'bg-gradient-to-r from-red-500 to-red-600 text-white',
    gray: 'bg-gradient-to-r from-gray-600 to-gray-700 text-white'
  };
  
  const sizes = {
    sm: 'px-3 sm:px-4 py-2 text-sm',
    md: 'px-4 sm:px-6 py-3 text-sm sm:text-base',
    lg: 'px-5 sm:px-8 py-4 text-base sm:text-lg',
    xl: 'px-6 sm:px-10 py-5 text-lg sm:text-xl'
  };
  
  const handleClick = (e) => {
    if (disabled || loading) return;
    
    // Create ripple effect
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const ripple = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      id: Date.now()
    };
    
    setRipples(prev => [...prev, ripple]);
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== ripple.id));
    }, 600);
    
    if (onClick) onClick(e);
  };
  
  const handleMouseDown = () => setIsPressed(true);
  const handleMouseUp = () => setIsPressed(false);
  const handleMouseLeave = () => setIsPressed(false);
  
  return (
    <button
      onClick={handleClick}
      disabled={disabled || loading}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleMouseDown}
      onTouchEnd={handleMouseUp}
      className={`
        btn-3d btn-glow font-fredoka font-semibold rounded-xl
        transform transition-all duration-200 ease-out
        relative overflow-hidden
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:brightness-110'}
        ${isPressed && !disabled ? 'scale-95 translate-y-1' : 'hover:-translate-y-1 hover:shadow-xl'}
        ${className}
      `}
      {...props}
    >
      {/* Ripple effects */}
      {ripples.map(ripple => (
        <span
          key={ripple.id}
          className="absolute inline-block w-20 h-20 bg-white/30 rounded-full animate-ripple pointer-events-none"
          style={{
            left: ripple.x - 40,
            top: ripple.y - 40,
          }}
        />
      ))}
      
      {/* Hover shimmer effect */}
      <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer"></div>
      </div>
      
      <span className="relative flex items-center justify-center gap-2">
        {loading ? (
          <Loader2 className="animate-spin" size={20} />
        ) : icon ? (
          <span className={`inline-flex transition-transform duration-200 ${isPressed ? 'scale-75' : 'scale-100'}`}>
            {icon}
          </span>
        ) : null}
        <span className={`transition-all duration-200 ${isPressed ? 'scale-95' : 'scale-100'}`}>
          {children}
        </span>
      </span>
    </button>
  );
};

// Adaptive Glassmorphism Card Component
export const GlassCard = ({ 
  children, 
  className = '', 
  variant = 'light',
  hoverable = false,
  onClick = null,
  responsive = true,
  ...props 
}) => {
  const variants = {
    light: 'glass',
    dark: 'glass-dark'
  };
  
  return (
    <div
      onClick={onClick}
      className={`
        ${variants[variant]}
        rounded-xl
        ${responsive ? 'p-3 sm:p-4 md:p-6 lg:p-8' : 'p-6'}
        transition-all duration-300
        ${hoverable ? 'hover:scale-105 hover:shadow-xl cursor-pointer' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};

// Animated Modal Component
export const AnimatedModal = ({ 
  isOpen, 
  onClose, 
  children, 
  title = '',
  showCloseButton = true,
  className = '' 
}) => {
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
    }
  }, [isOpen]);
  
  if (!isOpen) return null;
  
  return (
    <div 
      className={`
        fixed inset-0 z-50 flex items-center justify-center p-4
        transition-all duration-300 ease-out
        ${isVisible ? 'bg-black/60' : 'bg-black/0'}
      `}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`
          glass-dark rounded-2xl max-w-lg w-full
          transform transition-all duration-300 ease-out
          ${isVisible ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}
          ${className}
        `}
      >
        {title && (
          <div className="border-b border-white/10 p-6 pb-4">
            <h2 className="font-bungee text-2xl text-white">{title}</h2>
          </div>
        )}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

// Progress Bar Component
export const ProgressBar = ({ 
  value = 0, 
  max = 100, 
  variant = 'primary',
  showLabel = false,
  size = 'md',
  animated = true,
  className = '' 
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  
  const variants = {
    primary: 'bg-gradient-primary',
    secondary: 'bg-gradient-secondary',
    accent: 'bg-gradient-accent',
    success: 'bg-gradient-to-r from-green-500 to-green-600',
    danger: 'bg-gradient-to-r from-red-500 to-red-600'
  };
  
  const sizes = {
    sm: 'h-2',
    md: 'h-4',
    lg: 'h-6',
    xl: 'h-8'
  };
  
  return (
    <div className={`relative ${className}`}>
      <div className={`bg-gray-700 rounded-full overflow-hidden ${sizes[size]}`}>
        <div
          className={`
            ${variants[variant]}
            h-full rounded-full
            transition-all duration-500 ease-out
            ${animated ? 'animate-pulse-glow' : ''}
          `}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="absolute inset-0 flex items-center justify-center font-fredoka text-white text-sm">
          {Math.round(percentage)}%
        </span>
      )}
    </div>
  );
};

// Badge Component
export const Badge = ({ 
  children, 
  variant = 'primary',
  size = 'md',
  animated = false,
  className = '' 
}) => {
  const variants = {
    primary: 'bg-gradient-primary text-white',
    secondary: 'bg-gradient-secondary text-white',
    accent: 'bg-gradient-accent text-gray-900',
    success: 'bg-green-500 text-white',
    danger: 'bg-red-500 text-white',
    gray: 'bg-gray-600 text-white'
  };
  
  const sizes = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base'
  };
  
  return (
    <span
      className={`
        inline-flex items-center justify-center
        font-fredoka font-medium rounded-full
        ${variants[variant]}
        ${sizes[size]}
        ${animated ? 'animate-pulse' : ''}
        ${className}
      `}
    >
      {children}
    </span>
  );
};

// Floating Action Button
export const FloatingButton = ({ 
  onClick, 
  icon, 
  variant = 'primary',
  position = 'bottom-right',
  className = '' 
}) => {
  const positions = {
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
    'top-right': 'top-6 right-6',
    'top-left': 'top-6 left-6'
  };
  
  return (
    <button
      onClick={onClick}
      className={`
        fixed ${positions[position]} z-40
        w-14 h-14 rounded-full
        bg-gradient-${variant}
        shadow-xl hover:shadow-2xl
        transform transition-all duration-300
        hover:scale-110 active:scale-95
        flex items-center justify-center
        animate-float
        ${className}
      `}
    >
      {icon}
    </button>
  );
};

// Tooltip Component
export const Tooltip = ({ 
  children, 
  content, 
  position = 'top',
  className = '' 
}) => {
  const [isVisible, setIsVisible] = useState(false);
  
  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2'
  };
  
  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
      >
        {children}
      </div>
      {isVisible && (
        <div
          className={`
            absolute ${positions[position]} z-50
            px-3 py-2 text-sm font-rubik
            bg-gray-900 text-white rounded-lg
            whitespace-nowrap
            transform transition-all duration-200
            ${className}
          `}
        >
          {content}
        </div>
      )}
    </div>
  );
};

// Tab Component
export const Tabs = ({ tabs, activeTab, onChange, className = '' }) => {
  return (
    <div className={`flex space-x-2 p-1 bg-gray-800 rounded-xl ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`
            flex-1 px-4 py-2 rounded-lg
            font-fredoka font-medium
            transition-all duration-200
            ${activeTab === tab.id 
              ? 'bg-gradient-primary text-white shadow-lg' 
              : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }
          `}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

// Skeleton Loader
export const Skeleton = ({ 
  variant = 'text',
  width = '100%',
  height = '1rem',
  className = '' 
}) => {
  const variants = {
    text: 'rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg'
  };
  
  return (
    <div
      className={`
        bg-gray-700 animate-pulse
        ${variants[variant]}
        ${className}
      `}
      style={{ width, height }}
    />
  );
};

// Interactive Toast Notification
export const Toast = ({ 
  message, 
  type = 'info',
  duration = 3000,
  onClose,
  position = 'top-center'
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  
  const types = {
    success: {
      bg: 'bg-gradient-to-r from-green-500 to-green-600',
      icon: '✓',
      animation: 'animate-success-bounce'
    },
    error: {
      bg: 'bg-gradient-to-r from-red-500 to-red-600',
      icon: '✕',
      animation: 'animate-error-shake'
    },
    warning: {
      bg: 'bg-gradient-accent',
      icon: '!',
      animation: 'animate-pulse'
    },
    info: {
      bg: 'bg-gradient-secondary',
      icon: 'i',
      animation: 'animate-slide-up'
    }
  };
  
  const positions = {
    'top-center': 'top-8 left-1/2 -translate-x-1/2',
    'top-right': 'top-8 right-8',
    'bottom-center': 'bottom-8 left-1/2 -translate-x-1/2',
    'bottom-right': 'bottom-8 right-8'
  };
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLeaving(true);
      setTimeout(() => {
        setIsVisible(false);
        if (onClose) onClose();
      }, 300);
    }, duration);
    
    return () => clearTimeout(timer);
  }, [duration, onClose]);
  
  if (!isVisible) return null;
  
  const toastType = types[type];
  
  return (
    <div 
      className={`
        fixed ${positions[position]} z-[100]
        ${toastType.bg} ${toastType.animation}
        text-white font-fredoka
        px-6 py-4 rounded-xl shadow-2xl
        flex items-center gap-3
        transition-all duration-300
        ${isLeaving ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}
      `}
    >
      <span className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center font-bold">
        {toastType.icon}
      </span>
      <span>{message}</span>
    </div>
  );
};

// Animated Counter Component
export const AnimatedCounter = ({ 
  value, 
  duration = 1000,
  prefix = '',
  suffix = '',
  className = '' 
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  
  useEffect(() => {
    setIsAnimating(true);
    const startTime = Date.now();
    const startValue = displayValue;
    const endValue = value;
    const difference = endValue - startValue;
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentValue = startValue + difference * easeOutQuart;
      
      setDisplayValue(Math.floor(currentValue));
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
      }
    };
    
    requestAnimationFrame(animate);
  }, [value]);
  
  return (
    <span className={`
      tabular-nums transition-all duration-300
      ${isAnimating ? 'scale-110 text-accent-start' : 'scale-100'}
      ${className}
    `}>
      {prefix}{displayValue.toLocaleString()}{suffix}
    </span>
  );
};

// Confetti Particle System
export const Confetti = ({ active, particles = 50 }) => {
  if (!active) return null;
  
  return (
    <div className="fixed inset-0 pointer-events-none z-[200]">
      {[...Array(particles)].map((_, i) => (
        <div
          key={i}
          className="absolute w-3 h-3 animate-float"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 2}s`,
            animationDuration: `${2 + Math.random() * 2}s`,
            backgroundColor: `hsl(${Math.random() * 360}, 100%, 65%)`,
            transform: `rotate(${Math.random() * 360}deg)`
          }}
        />
      ))}
    </div>
  );
};

// Responsive Grid System
export const ResponsiveGrid = ({ 
  children, 
  cols = { xs: 1, sm: 2, md: 3, lg: 4 },
  gap = 4,
  className = '' 
}) => {
  const gridCols = `grid-cols-${cols.xs} sm:grid-cols-${cols.sm} md:grid-cols-${cols.md} lg:grid-cols-${cols.lg}`;
  const gridGap = `gap-${gap}`;
  
  return (
    <div className={`grid ${gridCols} ${gridGap} ${className}`}>
      {children}
    </div>
  );
};

// Adaptive Container
export const Container = ({ 
  children, 
  size = 'default',
  className = '',
  ...props 
}) => {
  const sizes = {
    sm: 'max-w-2xl',
    default: 'max-w-4xl',
    lg: 'max-w-6xl',
    xl: 'max-w-7xl',
    full: 'max-w-none'
  };
  
  return (
    <div 
      className={`
        ${sizes[size]} 
        mx-auto 
        px-4 sm:px-6 lg:px-8
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};

// Responsive Text Component
export const ResponsiveText = ({ 
  children, 
  size = 'base',
  weight = 'normal',
  family = 'rubik',
  className = '' 
}) => {
  const sizes = {
    xs: 'text-xs sm:text-sm',
    sm: 'text-sm sm:text-base',
    base: 'text-base sm:text-lg',
    lg: 'text-lg sm:text-xl md:text-2xl',
    xl: 'text-xl sm:text-2xl md:text-3xl',
    '2xl': 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl',
    '3xl': 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl'
  };
  
  const weights = {
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold'
  };
  
  const families = {
    bungee: 'font-bungee',
    fredoka: 'font-fredoka',
    rubik: 'font-rubik',
    lobster: 'font-lobster'
  };
  
  return (
    <span className={`${sizes[size]} ${weights[weight]} ${families[family]} ${className}`}>
      {children}
    </span>
  );
};

// Device-Aware Component
export const DeviceAdaptive = ({ 
  mobile,
  tablet, 
  desktop,
  children 
}) => {
  return (
    <>
      {mobile && <div className="block sm:hidden">{mobile}</div>}
      {tablet && <div className="hidden sm:block lg:hidden">{tablet}</div>}
      {desktop && <div className="hidden lg:block">{desktop}</div>}
      {children && <div className="block">{children}</div>}
    </>
  );
};

// Audio Controls Component
export const AudioControls = ({ 
  isOpen = false, 
  onToggle, 
  audioManager,
  className = '',
  t = null
}) => {
  const [settings, setSettings] = React.useState({
    masterVolume: 0.7,
    sfxVolume: 0.8,
    musicVolume: 0.6,
    muted: false
  });

  React.useEffect(() => {
    if (audioManager) {
      setSettings(audioManager.getSettings());
    }
  }, [audioManager]);

  const handleVolumeChange = (type, value) => {
    const newValue = parseFloat(value);
    
    switch (type) {
      case 'master':
        audioManager?.setMasterVolume(newValue);
        break;
      case 'sfx':
        audioManager?.setSfxVolume(newValue);
        break;
      case 'music':
        audioManager?.setMusicVolume(newValue);
        break;
    }
    
    setSettings(audioManager?.getSettings() || settings);
  };

  const handleMuteToggle = () => {
    audioManager?.toggleMute();
    setSettings(audioManager?.getSettings() || settings);
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className={`
          p-3 rounded-full glass-neon
          hover:scale-110 transition-all duration-300
          animate-glow-pulse
          ${className}
        `}
        title={t ? t('audio.title') : 'Audio Settings'}
      >
        {settings.muted ? (
          <VolumeX className="w-6 h-6 text-red-400" />
        ) : (
          <Volume2 className="w-6 h-6 text-white" />
        )}
      </button>
    );
  }

  return (
    <HolographicCard 
      variant="premium" 
      className={`p-6 min-w-[300px] ${className}`}
    >
      <div className="flex items-center justify-between mb-4">
        <ResponsiveText size="lg" family="fredoka" weight="bold" className="text-white">
          {t ? t('audio.title') : 'Audio Settings'}
        </ResponsiveText>
        <button
          onClick={onToggle}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      <div className="space-y-4">
        {/* Master Volume */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300 flex items-center">
              <Volume2 className="w-4 h-4 mr-2" />
              {t ? t('audio.masterVolume') : 'Master Volume'}
            </label>
            <span className="text-xs text-gray-400">
              {Math.round(settings.masterVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={settings.masterVolume}
            onChange={(e) => handleVolumeChange('master', e.target.value)}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          />
        </div>

        {/* SFX Volume */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300 flex items-center">
              <Zap className="w-4 h-4 mr-2" />
              {t ? t('audio.soundEffects') : 'Sound Effects'}
            </label>
            <span className="text-xs text-gray-400">
              {Math.round(settings.sfxVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={settings.sfxVolume}
            onChange={(e) => handleVolumeChange('sfx', e.target.value)}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          />
        </div>

        {/* Music Volume */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300 flex items-center">
              <Music className="w-4 h-4 mr-2" />
              {t ? t('audio.backgroundMusic') : 'Background Music'}
            </label>
            <span className="text-xs text-gray-400">
              {Math.round(settings.musicVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={settings.musicVolume}
            onChange={(e) => handleVolumeChange('music', e.target.value)}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          />
        </div>

        {/* Mute Toggle */}
        <div className="pt-2 border-t border-gray-600">
          <PremiumButton
            onClick={handleMuteToggle}
            variant={settings.muted ? "accent" : "primary"}
            effect="magnetic"
            className="w-full py-2"
          >
            {settings.muted ? (
              <>
                <VolumeX className="w-4 h-4 mr-2" />
                {t ? t('audio.unmuteAudio') : 'Unmute Audio'}
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 mr-2" />
                Mute Audio
              </>
            )}
          </PremiumButton>
        </div>
      </div>
    </HolographicCard>
  );
};

// Audio-Enhanced Button Component
export const AudioButton = ({ 
  children, 
  onClick, 
  soundEffect = 'buttonClick',
  hoverSound = 'buttonHover',
  audioManager,
  ...props 
}) => {
  const handleClick = (e) => {
    audioManager?.playSound(soundEffect);
    onClick?.(e);
  };

  const handleMouseEnter = () => {
    audioManager?.playSound(hoverSound, { volume: 0.5 });
  };

  return (
    <PremiumButton 
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      {...props}
    >
      {children}
    </PremiumButton>
  );
};

// Phase 5: Advanced Visual Effects Components

// Enhanced Particle System
export const AdvancedParticles = ({ 
  type = 'stars', 
  count = 50, 
  active = true,
  color = 'white',
  size = 'md',
  speed = 'normal'
}) => {
  if (!active) return null;
  
  const sizes = {
    sm: { width: '1px', height: '1px' },
    md: { width: '2px', height: '2px' },
    lg: { width: '3px', height: '3px' }
  };
  
  const speeds = {
    slow: '12s',
    normal: '8s',
    fast: '4s'
  };
  
  return (
    <div className="particle-system fixed inset-0 pointer-events-none z-[100]">
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className={`particle particle-${type} animate-particle-drift`}
          style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 8}s`,
            animationDuration: speeds[speed],
            ...sizes[size],
            background: type === 'energy' ? 
              `radial-gradient(circle, ${color} 0%, transparent 70%)` : 
              color,
            boxShadow: type === 'stars' ? `0 0 6px ${color}` : 'none'
          }}
        />
      ))}
    </div>
  );
};

// Sparkle Effect Component
export const SparkleField = ({ 
  active = true, 
  density = 'medium',
  color = 'rgba(255, 217, 61, 0.8)',
  className = ''
}) => {
  if (!active) return null;
  
  const densities = {
    low: 10,
    medium: 20,
    high: 35
  };
  
  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`}>
      {[...Array(densities[density])].map((_, i) => (
        <div
          key={i}
          className="absolute animate-sparkle"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${1.5 + Math.random() * 2}s`
          }}
        >
          <div
            className="w-1 h-1 rounded-full"
            style={{
              background: color,
              boxShadow: `0 0 4px ${color}`
            }}
          />
        </div>
      ))}
    </div>
  );
};

// Aurora Background Effect
export const AuroraBackground = ({ 
  intensity = 'medium',
  colors = ['#FF4757', '#4ECDC4', '#FFD93D', '#AF52DE'],
  className = ''
}) => {
  const intensities = {
    low: 0.05,
    medium: 0.1,
    high: 0.15
  };
  
  return (
    <div 
      className={`absolute inset-0 pointer-events-none animate-aurora ${className}`}
      style={{
        background: `linear-gradient(45deg, ${colors.map((color, i) => 
          `${color}${Math.floor(intensities[intensity] * 255).toString(16).padStart(2, '0')} ${i * (100 / (colors.length - 1))}%`
        ).join(', ')})`,
        backgroundSize: '400% 400%'
      }}
    />
  );
};

// Enhanced Button with Advanced Effects
export const PremiumButton = ({ 
  children, 
  variant = 'primary',
  effect = 'magnetic',
  className = '',
  onClick,
  ...props 
}) => {
  const variants = {
    primary: 'bg-gradient-primary text-white',
    secondary: 'bg-gradient-secondary text-white',
    accent: 'bg-gradient-accent text-gray-900',
    neon: 'glass-neon text-white',
    holographic: 'glass-holographic text-white'
  };
  
  const effects = {
    magnetic: 'btn-magnetic',
    energy: 'btn-energy',
    glow: 'animate-glow-pulse',
    rainbow: 'animate-pulse-rainbow',
    breathe: 'animate-breathe'
  };
  
  return (
    <button
      onClick={onClick}
      className={`
        btn-3d px-6 py-3 rounded-xl font-semibold
        transition-all duration-300
        ${variants[variant]}
        ${effects[effect]}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

// Holographic Card Component
export const HolographicCard = ({ 
  children,
  variant = 'standard',
  className = '',
  ...props 
}) => {
  const variants = {
    standard: 'glass-holographic',
    premium: 'glass-premium animate-glow-pulse',
    neon: 'glass-neon animate-pulse-rainbow'
  };
  
  return (
    <div
      className={`
        ${variants[variant]}
        rounded-xl p-6
        transition-all duration-300
        hover:scale-105
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};

// Floating Orb Component
export const FloatingOrb = ({ 
  size = 'md',
  color = '#FF4757',
  animation = 'float-gentle',
  className = ''
}) => {
  const sizes = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20'
  };
  
  return (
    <div
      className={`
        ${sizes[size]}
        rounded-full
        animate-${animation}
        ${className}
      `}
      style={{
        background: `radial-gradient(circle at 30% 30%, ${color}aa, ${color}33)`,
        boxShadow: `0 0 20px ${color}66, inset 0 0 20px ${color}44`
      }}
    />
  );
};

// Energy Trail Effect
export const EnergyTrail = ({ 
  active = true,
  color = '#4ECDC4',
  intensity = 'medium'
}) => {
  if (!active) return null;
  
  const intensities = {
    low: 3,
    medium: 5,
    high: 8
  };
  
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(intensities[intensity])].map((_, i) => (
        <div
          key={i}
          className="absolute animate-orbit"
          style={{
            left: '50%',
            top: '50%',
            animationDelay: `${i * 0.5}s`,
            animationDuration: `${4 + i * 0.5}s`
          }}
        >
          <div
            className="w-1 h-1 rounded-full"
            style={{
              background: color,
              boxShadow: `0 0 8px ${color}`
            }}
          />
        </div>
      ))}
    </div>
  );
};

// Loading Shimmer Effect
export const LoadingShimmer = ({ 
  active = true,
  className = '',
  children 
}) => {
  if (!active) return children;
  
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      {children}
    </div>
  );
};

// Premium Screen Wrapper with Effects
export const PremiumScreenWrapper = ({ 
  children,
  title,
  showParticles = true,
  showAurora = false,
  showSparkles = false,
  className = ''
}) => {
  return (
    <div className={`relative min-h-screen bg-gradient-dark overflow-hidden ${className}`}>
      {showAurora && <AuroraBackground />}
      {showParticles && <AdvancedParticles type="stars" count={30} />}
      {showSparkles && <SparkleField />}
      
      <div className="relative z-10 p-4 safe-area-insets">
        {title && (
          <ResponsiveText 
            size="2xl" 
            family="bungee" 
            weight="bold"
            className="text-center mb-6 bg-gradient-primary bg-clip-text text-transparent animate-float-gentle"
          >
            {title}
          </ResponsiveText>
        )}
        {children}
      </div>
    </div>
  );
};

export default {
  Button3D,
  GlassCard,
  AnimatedModal,
  ProgressBar,
  Badge,
  FloatingButton,
  Tooltip,
  Tabs,
  Skeleton,
  Toast,
  AnimatedCounter,
  Confetti,
  ResponsiveGrid,
  Container,
  ResponsiveText,
  DeviceAdaptive,
  AdvancedParticles,
  SparkleField,
  AuroraBackground,
  PremiumButton,
  HolographicCard,
  FloatingOrb,
  EnergyTrail,
  LoadingShimmer,
  PremiumScreenWrapper,
  AudioControls,
  AudioButton
}; 