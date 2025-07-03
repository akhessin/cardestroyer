import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { OptimizationUtils } from '../utils/performance.js';

/**
 * Lazy Loading Components and Optimization Wrappers
 * Improves performance by loading components only when needed
 */

// Loading fallback component
const LoadingFallback = ({ type = 'default', size = 'medium' }) => {
  const sizeClasses = {
    small: 'w-8 h-8',
    medium: 'w-12 h-12',
    large: 'w-16 h-16'
  };

  const typeStyles = {
    default: 'border-blue-500',
    audio: 'border-purple-500',
    game: 'border-green-500',
    ui: 'border-yellow-500'
  };

  return (
    <div className="flex items-center justify-center p-4">
      <div 
        className={`
          ${sizeClasses[size]} 
          animate-spin rounded-full border-4 border-gray-300 
          ${typeStyles[type]} border-t-transparent
        `}
      />
    </div>
  );
};

// Lazy load components with error boundaries
const LazyAudioManager = lazy(() => 
  import('../audio/AudioManager.js').catch(err => {
    console.warn('Failed to load AudioManager:', err);
    return { default: () => null };
  })
);

const LazyUIComponents = lazy(() => 
  import('./UIComponents.jsx').catch(err => {
    console.warn('Failed to load UIComponents:', err);
    return { default: () => null };
  })
);

// Intersection Observer Hook for lazy loading
export const useIntersectionObserver = (options = {}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        setIsVisible(visible);
        
        if (visible && !hasBeenVisible) {
          setHasBeenVisible(true);
        }
      },
      {
        threshold: 0.1,
        rootMargin: '50px',
        ...options
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [hasBeenVisible, options]);

  return { ref, isVisible, hasBeenVisible };
};

// Lazy component wrapper with intersection observer
export const LazyWrapper = ({ 
  children, 
  fallback = <LoadingFallback />, 
  triggerOnce = true,
  className = '',
  minHeight = '200px'
}) => {
  const { ref, isVisible, hasBeenVisible } = useIntersectionObserver();
  const shouldRender = triggerOnce ? hasBeenVisible : isVisible;

  return (
    <div 
      ref={ref} 
      className={className}
      style={{ minHeight: shouldRender ? 'auto' : minHeight }}
    >
      {shouldRender ? children : fallback}
    </div>
  );
};

// Virtualized list component for performance
export const VirtualizedList = ({ 
  items, 
  renderItem, 
  itemHeight = 60,
  containerHeight = 400,
  overscan = 5 
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const scrollElementRef = useRef();

  const handleScroll = OptimizationUtils.throttle((e) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, 16); // ~60fps

  const visibleStart = Math.floor(scrollTop / itemHeight);
  const visibleEnd = Math.min(
    visibleStart + Math.ceil(containerHeight / itemHeight) + overscan,
    items.length
  );

  const visibleItems = items.slice(
    Math.max(0, visibleStart - overscan),
    visibleEnd
  );

  const offsetY = Math.max(0, visibleStart - overscan) * itemHeight;
  const totalHeight = items.length * itemHeight;

  return (
    <div
      ref={scrollElementRef}
      className="overflow-auto"
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
          }}
        >
          {visibleItems.map((item, index) => {
            const actualIndex = Math.max(0, visibleStart - overscan) + index;
            return (
              <div key={actualIndex} style={{ height: itemHeight }}>
                {renderItem(item, actualIndex)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Progressive image loading component
export const ProgressiveImage = ({ 
  src, 
  placeholder, 
  alt = '', 
  className = '',
  onLoad = () => {},
  onError = () => {} 
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(placeholder || '');

  useEffect(() => {
    if (!src) return;

    const img = new Image();
    
    img.onload = () => {
      setCurrentSrc(src);
      setImageLoaded(true);
      onLoad();
    };
    
    img.onerror = () => {
      setImageError(true);
      onError();
    };
    
    img.src = src;
  }, [src, onLoad, onError]);

  if (imageError) {
    return (
      <div className={`bg-gray-200 flex items-center justify-center ${className}`}>
        <span className="text-gray-500 text-sm">Failed to load</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={`
        transition-opacity duration-300
        ${imageLoaded ? 'opacity-100' : 'opacity-70'}
        ${className}
      `}
      loading="lazy"
    />
  );
};

// Debounced input component
export const DebouncedInput = ({ 
  value, 
  onChange, 
  delay = 300, 
  ...props 
}) => {
  const [localValue, setLocalValue] = useState(value);
  const debouncedOnChange = useRef(
    OptimizationUtils.debounce(onChange, delay)
  ).current;

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    debouncedOnChange(newValue);
  };

  return (
    <input
      {...props}
      value={localValue}
      onChange={handleChange}
    />
  );
};

// Memoized component wrapper
export const MemoizedComponent = React.memo(({ 
  children, 
  dependencies = [] 
}) => {
  return children;
}, (prevProps, nextProps) => {
  // Custom comparison logic
  const prevDeps = prevProps.dependencies;
  const nextDeps = nextProps.dependencies;
  
  if (prevDeps.length !== nextDeps.length) return false;
  
  return prevDeps.every((dep, index) => dep === nextDeps[index]);
});

// Code splitting wrapper with retry logic
export const CodeSplitWrapper = ({ 
  loadComponent, 
  fallback = <LoadingFallback />,
  maxRetries = 3 
}) => {
  const [retryCount, setRetryCount] = useState(0);
  const [Component, setComponent] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadComponent()
      .then(module => {
        setComponent(() => module.default || module);
        setError(null);
      })
      .catch(err => {
        console.warn(`Code split loading failed (attempt ${retryCount + 1}):`, err);
        setError(err);
        
        if (retryCount < maxRetries) {
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
          }, 1000 * Math.pow(2, retryCount)); // Exponential backoff
        }
      });
  }, [loadComponent, retryCount, maxRetries]);

  if (error && retryCount >= maxRetries) {
    return (
      <div className="p-4 text-center text-red-500">
        <p>Failed to load component</p>
        <button 
          onClick={() => setRetryCount(0)}
          className="mt-2 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!Component) {
    return fallback;
  }

  return <Component />;
};

// Performance optimized particle system
export const OptimizedParticles = React.memo(({ 
  particleCount = 50, 
  className = '', 
  colors = ['#3b82f6', '#8b5cf6', '#f59e0b'],
  performance = 'auto' // 'low', 'medium', 'high', 'auto'
}) => {
  const containerRef = useRef();
  const animationRef = useRef();
  const particlesRef = useRef([]);
  
  // Adjust particle count based on performance setting
  const getOptimalParticleCount = () => {
    if (performance === 'auto') {
      const settings = OptimizationUtils.getOptimalSettings();
      return settings.particles.count;
    }
    
    const multipliers = { low: 0.3, medium: 0.6, high: 1.0 };
    return Math.floor(particleCount * (multipliers[performance] || 1.0));
  };

  const optimalCount = getOptimalParticleCount();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Initialize particles
    particlesRef.current = Array.from({ length: optimalCount }, (_, i) => ({
      id: i,
      x: Math.random() * container.offsetWidth,
      y: Math.random() * container.offsetHeight,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 4 + 2,
      opacity: Math.random() * 0.8 + 0.2
    }));

    const animate = () => {
      const particles = particlesRef.current;
      const rect = container.getBoundingClientRect();
      
      particles.forEach(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        
        // Bounce off edges
        if (particle.x <= 0 || particle.x >= rect.width) particle.vx *= -1;
        if (particle.y <= 0 || particle.y >= rect.height) particle.vy *= -1;
        
        // Keep within bounds
        particle.x = Math.max(0, Math.min(rect.width, particle.x));
        particle.y = Math.max(0, Math.min(rect.height, particle.y));
      });
      
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [optimalCount, colors]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      {particlesRef.current.map(particle => (
        <div
          key={particle.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: `${particle.x}px`,
            top: `${particle.y}px`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            backgroundColor: particle.color,
            opacity: particle.opacity,
            transform: 'translate(-50%, -50%)'
          }}
        />
      ))}
    </div>
  );
});

// Lazy audio wrapper
export const LazyAudioWrapper = ({ children, enabled = true }) => {
  if (!enabled) return children;

  return (
    <Suspense fallback={<LoadingFallback type="audio" />}>
      <LazyAudioManager>
        {children}
      </LazyAudioManager>
    </Suspense>
  );
};

// Lazy UI wrapper
export const LazyUIWrapper = ({ children }) => {
  return (
    <Suspense fallback={<LoadingFallback type="ui" />}>
      <LazyUIComponents>
        {children}
      </LazyUIComponents>
    </Suspense>
  );
};

export default {
  LazyWrapper,
  VirtualizedList,
  ProgressiveImage,
  DebouncedInput,
  MemoizedComponent,
  CodeSplitWrapper,
  OptimizedParticles,
  LazyAudioWrapper,
  LazyUIWrapper,
  LoadingFallback
}; 