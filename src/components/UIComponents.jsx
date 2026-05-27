import React, { useState, useEffect, useRef } from 'react';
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
  
  // v1.9.0 LIQUID GLASS pass (Apple Aqua design language):
  // - Translucent surfaces — not muddy gradients
  // - Heavy backdrop-blur for the "glass" refraction
  // - Strong inner top-edge highlight (light catching glass)
  // - Subtle bottom-edge shadow (depth)
  // - Color is a soft TINT inside the glass, never a solid fill
  // - Outer ring is hairline white/colored, not heavy
  // User feedback: "buttons look dirty, consider Apple's new Aqua design instead"
  const variants = {
    // Primary = clear glass with a soft Bugatti-blue tint inside, brighter Play
    primary: 'text-white bg-gradient-to-b from-[#3a82d4]/55 via-[#1c4f8a]/55 to-[#0d3b73]/55 backdrop-blur-2xl ring-1 ring-white/40 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(0,0,0,0.35),0_10px_30px_-8px_rgba(8,42,85,0.55),0_2px_6px_rgba(255,255,255,0.10)]',
    // Secondary = neutral glass — light grey tint
    secondary: 'text-white bg-gradient-to-b from-white/18 via-white/10 to-white/6 backdrop-blur-2xl ring-1 ring-white/30 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),inset_0_-1px_0_rgba(0,0,0,0.3),0_8px_24px_-6px_rgba(0,0,0,0.45)]',
    // Accent = warm champagne-tinted glass
    accent: 'text-zinc-900 bg-gradient-to-b from-[#fde9b4]/85 via-[#e5c477]/75 to-[#c9a96a]/65 backdrop-blur-2xl ring-1 ring-white/55 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(120,90,30,0.4),0_8px_24px_-6px_rgba(138,106,42,0.45)]',
    // Success = aqua green glass (Apple-style mint hint)
    success: 'text-white bg-gradient-to-b from-[#4ade80]/35 via-[#22a55a]/35 to-[#0f6e3a]/35 backdrop-blur-2xl ring-1 ring-white/35 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),inset_0_-1px_0_rgba(0,0,0,0.3),0_8px_24px_-6px_rgba(15,110,58,0.4)]',
    // Danger = rosé glass (deep claret with translucent finish)
    danger: 'text-white bg-gradient-to-b from-[#ff5d7a]/45 via-[#a3193a]/45 to-[#601420]/45 backdrop-blur-2xl ring-1 ring-white/30 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),inset_0_-1px_0_rgba(0,0,0,0.3),0_8px_24px_-6px_rgba(96,20,32,0.45)]',
    // Gray = smoke glass (neutral carbon hint)
    gray: 'text-white bg-gradient-to-b from-white/12 via-white/6 to-black/15 backdrop-blur-2xl ring-1 ring-white/25 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.4),inset_0_-1px_0_rgba(0,0,0,0.3),0_8px_24px_-6px_rgba(0,0,0,0.45)]',
    // Purple = lilac glass (special-skill)
    purple: 'text-white bg-gradient-to-b from-[#b48dff]/40 via-[#7a4ed1]/40 to-[#3f238a]/40 backdrop-blur-2xl ring-1 ring-white/30 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),0_8px_24px_-6px_rgba(63,35,138,0.45)]',
    // Green = emerald glass
    green: 'text-white bg-gradient-to-b from-[#4ade80]/40 via-[#22a55a]/40 to-[#0f6e3a]/40 backdrop-blur-2xl ring-1 ring-white/30 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),0_8px_24px_-6px_rgba(15,110,58,0.45)]'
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
        btn-3d btn-glow font-fredoka font-semibold rounded-2xl
        transform transition-all duration-200 ease-out
        relative overflow-hidden whitespace-nowrap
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
        rounded-[28px]
        ${responsive ? 'p-3 sm:p-4 md:p-6 lg:p-8' : 'p-6'}
        transition-all duration-300
        ${hoverable ? 'hover:-translate-y-0.5 hover:shadow-xl cursor-pointer' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      style={{ boxShadow: '0 10px 30px -10px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06)' }}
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
// Kinetic canvas confetti. v1.9.0 rewrite — the previous div-based version
// barely moved. This one runs a real physics loop: gravity, drag, rotation,
// variable shapes/sizes/colors, with a celebratory burst from two side cannons.
export const Confetti = ({ active, particles = 120, duration = 4200 }) => {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const piecesRef = useRef([]);
  const startedAtRef = useRef(0);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Premium palette — bold + jewel tones, no muddy mid-saturation
    const COLORS = [
      '#FF3D5A', '#FF7A39', '#FFC857', '#FFEE5A',
      '#4ADE80', '#22D3EE', '#5B8DEF', '#9D4EDD',
      '#FF4FD8', '#FFFFFF',
    ];

    const SHAPES = ['rect', 'rect', 'ribbon', 'circle']; // ribbons + rects more common

    const W = window.innerWidth;
    const H = window.innerHeight;

    // Two-cannon burst from bottom-left and bottom-right, plus a soft "rain"
    // overlay from the top — gives that satisfying "explosion + fall" feel.
    const cannonSpawn = (originX, originY, baseAngle, count) => {
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 0.7; // ~±40°
        const angle = baseAngle + spread;
        const speed = 9 + Math.random() * 9; // 9-18 px/frame at 60fps
        piecesRef.current.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.4,
          size: 6 + Math.random() * 10,
          color: COLORS[(Math.random() * COLORS.length) | 0],
          shape: SHAPES[(Math.random() * SHAPES.length) | 0],
          flutter: Math.random() * Math.PI * 2,
          alpha: 1,
        });
      }
    };

    // Cannons (angle pointing roughly up-and-inward)
    cannonSpawn(W * 0.08, H * 0.92, -Math.PI / 2 - 0.55, Math.floor(particles * 0.42));
    cannonSpawn(W * 0.92, H * 0.92, -Math.PI / 2 + 0.55, Math.floor(particles * 0.42));
    // Top rain
    const rainCount = Math.max(particles - piecesRef.current.length, 0);
    for (let i = 0; i < rainCount; i++) {
      piecesRef.current.push({
        x: Math.random() * W,
        y: -20 - Math.random() * H * 0.4,
        vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 3,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        size: 5 + Math.random() * 9,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        shape: SHAPES[(Math.random() * SHAPES.length) | 0],
        flutter: Math.random() * Math.PI * 2,
        alpha: 1,
      });
    }

    startedAtRef.current = performance.now();

    const GRAVITY = 0.32;
    const DRAG = 0.992;

    const draw = (now) => {
      const elapsed = now - startedAtRef.current;
      const fadeStart = duration - 900;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      for (const p of piecesRef.current) {
        // physics
        p.vy += GRAVITY;
        p.vx *= DRAG;
        p.vy *= DRAG;
        p.flutter += 0.16;
        // gentle side-to-side flutter for ribbons gives the paper-like swing
        const flutterX = Math.sin(p.flutter) * (p.shape === 'ribbon' ? 1.4 : 0.4);
        p.x += p.vx + flutterX;
        p.y += p.vy;
        p.rot += p.vrot;

        if (elapsed > fadeStart) {
          p.alpha = Math.max(0, 1 - (elapsed - fadeStart) / 900);
        }
        if (p.alpha <= 0 || p.y > h + 40) continue;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
        } else if (p.shape === 'ribbon') {
          // skewed ribbon — looks like a streamer in mid-air
          ctx.beginPath();
          ctx.moveTo(-p.size, -p.size * 0.18);
          ctx.lineTo(p.size, -p.size * 0.12);
          ctx.lineTo(p.size * 0.9, p.size * 0.18);
          ctx.lineTo(-p.size * 0.95, p.size * 0.14);
          ctx.closePath();
          ctx.fill();
        } else {
          // circle
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < duration) {
        rafRef.current = requestAnimationFrame(draw);
      } else {
        piecesRef.current = [];
        ctx.clearRect(0, 0, w, h);
      }
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      piecesRef.current = [];
    };
  }, [active, particles, duration]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[200]"
      aria-hidden="true"
    />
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
        rounded-[28px] p-6
        transition-all duration-300
        hover:-translate-y-0.5
        ${className}
      `}
      style={{ boxShadow: '0 12px 36px -10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08)' }}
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

// ===========================================================================
// Wordmark — the single source of truth for the "CAR DESTROYER" brand mark.
// v2.2.16. Before this, the wordmark was hand-coded in at least 4 places
// (intro animation phase, intro final frame, main menu, onboarding screen),
// each with a different visual treatment. Real user complaint (Arthur,
// 2026-05-27): "when you open the game there name 'Car Destroyer' appears
// with a red border around it, after a few seconds another version and
// then another in the game menu it again looks different. can you align
// on a consistent design."
//
// Visual identity (v1.9.0+ Bugatti luxury direction):
//   CAR        chrome gradient (white → silver → graphite)
//   DESTROYER  gold gradient (cream → amber → dark gold), 85% scale
// Soft amber drop-shadow replaces the old red shadow.
//
// Sizes — controls the responsive font ramp:
//   "sm"  → text-2xl sm:text-3xl   (modal-header scale)
//   "md"  → text-4xl sm:text-5xl   (onboarding scale)
//   "lg"  → text-5xl sm:text-6xl md:text-7xl lg:text-8xl  (main menu scale)
//
// The main menu (App.jsx) still has its own kinetic-3D version because it
// also runs the rotateX(-10deg) titleKinetic animation; Wordmark is the
// static-but-identical-color version for screens that don't need motion.
// ===========================================================================
export const Wordmark = ({ size = 'md', className = '', layoutId, kinetic = false }) => {
  const ramps = {
    sm: { car: 'text-2xl sm:text-3xl', dest: 'text-xl sm:text-2xl', gap: '-mt-1' },
    md: { car: 'text-4xl sm:text-5xl', dest: 'text-3xl sm:text-4xl', gap: '-mt-1.5' },
    lg: { car: 'text-5xl sm:text-6xl md:text-7xl lg:text-8xl', dest: 'text-4xl sm:text-5xl md:text-6xl lg:text-7xl', gap: '-mt-2 md:-mt-3' },
  };
  const ramp = ramps[size] || ramps.md;
  // v2.2.17 — when used as a shared element across the intro→menu transition,
  // pass layoutId. Framer Motion morphs position/scale between mounts.
  // Optional kinetic prop adds the menu's signature rotateX(-10deg) perspective
  // and titleKinetic CSS animation (defined in index.css/Tailwind).
  const carTransform = kinetic ? 'perspective(800px) rotateX(-10deg)' : undefined;
  const destTransform = kinetic ? 'perspective(800px) rotateX(-10deg) scaleY(1.05)' : undefined;
  const carAnimation = kinetic ? 'titleKinetic 6s ease-in-out infinite' : undefined;
  const destAnimation = kinetic ? 'titleKineticFire 6s ease-in-out infinite' : undefined;
  return (
    <div
      className={`relative inline-block text-center leading-none ${className}`}
      style={kinetic ? { transformStyle: 'preserve-3d' } : undefined}
    >
      {/* Soft amber ambient glow */}
      <div className="absolute inset-0 -inset-x-8 -inset-y-4 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 md:w-64 md:h-64 bg-gradient-to-r from-yellow-500/15 via-amber-500/10 to-yellow-500/15 rounded-full blur-3xl opacity-40"></div>
      </div>

      {/* CAR — chrome.
          IMPORTANT property order: the `background:` shorthand MUST come
          BEFORE backgroundClip/WebkitBackgroundClip, otherwise the shorthand
          resets clip back to its default `border-box`, and the gradient
          fills the whole span box instead of being clipped to the text
          glyphs. (Caught in preview, v2.2.17.) */}
      <span
        className={`relative block ${ramp.car} font-bold leading-none`}
        style={{
          fontFamily: "'Bungee', system-ui, sans-serif",
          fontWeight: 700,
          background: 'linear-gradient(180deg, #ffffff 0%, #f5f5f5 20%, #e8e8e8 50%, #c8c8c8 80%, #a8a8a8 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.55)) drop-shadow(0 0 18px rgba(255,196,80,0.20))',
          ...(carTransform ? { transform: carTransform, transformStyle: 'preserve-3d' } : {}),
          ...(carAnimation ? { animation: carAnimation } : {}),
        }}
      >
        CAR
      </span>

      {/* DESTROYER — gold (same property-order discipline) */}
      <span
        className={`relative block ${ramp.dest} ${ramp.gap} font-bold tracking-wide leading-none`}
        style={{
          fontFamily: "'Bungee', system-ui, sans-serif",
          fontWeight: 700,
          background: 'linear-gradient(180deg, #fff6c2 0%, #ffd86b 25%, #f0b234 55%, #c98a16 80%, #8a5d0e 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '0.02em',
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6)) drop-shadow(0 0 22px rgba(255,196,80,0.30))',
          ...(destTransform ? { transform: destTransform, transformStyle: 'preserve-3d' } : {}),
          ...(destAnimation ? { animation: destAnimation } : {}),
        }}
      >
        DESTROYER
      </span>
    </div>
  );
};

export default {
  Wordmark,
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
  PremiumScreenWrapper
}; 
