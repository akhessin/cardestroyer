import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HelpCircle, Info, Lightbulb, ChevronDown, ChevronUp, Star, Trophy, Target, Zap, Heart, Coins, Clock, Eye, EyeOff, Volume2, VolumeX, ArrowUp, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';
import { Button3D, GlassCard } from './UIComponents';

/**
 * Enhanced Polish Components
 * Advanced tooltips, help system, and user experience improvements
 */

// Enhanced Tooltip with rich content support
export const EnhancedTooltip = ({ 
  children, 
  content, 
  title,
  description,
  shortcuts,
  position = 'top',
  delay = 500,
  interactive = false,
  maxWidth = 300,
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [actualPosition, setActualPosition] = useState(position);
  const timeoutRef = useRef();
  const tooltipRef = useRef();
  const triggerRef = useRef();

  const showTooltip = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
      
      // Calculate optimal position
      if (tooltipRef.current && triggerRef.current) {
        const triggerRect = triggerRef.current.getBoundingClientRect();
        const tooltipRect = tooltipRef.current.getBoundingClientRect();
        const viewport = {
          width: window.innerWidth,
          height: window.innerHeight
        };

        let optimalPosition = position;
        
        // Check if tooltip fits in the preferred position
        switch (position) {
          case 'top':
            if (triggerRect.top - tooltipRect.height < 10) {
              optimalPosition = 'bottom';
            }
            break;
          case 'bottom':
            if (triggerRect.bottom + tooltipRect.height > viewport.height - 10) {
              optimalPosition = 'top';
            }
            break;
          case 'left':
            if (triggerRect.left - tooltipRect.width < 10) {
              optimalPosition = 'right';
            }
            break;
          case 'right':
            if (triggerRect.right + tooltipRect.width > viewport.width - 10) {
              optimalPosition = 'left';
            }
            break;
        }
        
        setActualPosition(optimalPosition);
      }
    }, delay);
  }, [delay, position]);

  const hideTooltip = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (!interactive) {
      setIsVisible(false);
    }
  }, [interactive]);

  const handleMouseEnter = useCallback(() => {
    showTooltip();
  }, [showTooltip]);

  const handleMouseLeave = useCallback(() => {
    hideTooltip();
  }, [hideTooltip]);

  const handleFocus = useCallback(() => {
    showTooltip();
  }, [showTooltip]);

  const handleBlur = useCallback(() => {
    hideTooltip();
  }, [hideTooltip]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const getTooltipClasses = () => {
    const base = `
      absolute z-[9999] px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg shadow-2xl
      transition-all duration-200 ease-out backdrop-blur-sm
      ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}
    `;

    const positions = {
      top: 'bottom-full mb-2 left-1/2 transform -translate-x-1/2',
      bottom: 'top-full mt-2 left-1/2 transform -translate-x-1/2',
      left: 'right-full mr-2 top-1/2 transform -translate-y-1/2',
      right: 'left-full ml-2 top-1/2 transform -translate-y-1/2'
    };

    return `${base} ${positions[actualPosition]}`;
  };

  const getArrowClasses = () => {
    const base = 'absolute w-0 h-0 border-solid';
    
    switch (actualPosition) {
      case 'top':
        return `${base} top-full left-1/2 transform -translate-x-1/2 border-t-gray-900 border-l-transparent border-r-transparent border-b-transparent border-t-[6px] border-l-[6px] border-r-[6px]`;
      case 'bottom':
        return `${base} bottom-full left-1/2 transform -translate-x-1/2 border-b-gray-900 border-l-transparent border-r-transparent border-t-transparent border-b-[6px] border-l-[6px] border-r-[6px]`;
      case 'left':
        return `${base} left-full top-1/2 transform -translate-y-1/2 border-l-gray-900 border-t-transparent border-b-transparent border-r-transparent border-l-[6px] border-t-[6px] border-b-[6px]`;
      case 'right':
        return `${base} right-full top-1/2 transform -translate-y-1/2 border-r-gray-900 border-t-transparent border-b-transparent border-l-transparent border-r-[6px] border-t-[6px] border-b-[6px]`;
      default:
        return '';
    }
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <div
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="cursor-help"
      >
        {children}
      </div>
      
      {(content || title || description) && (
        <div
          ref={tooltipRef}
          className={getTooltipClasses()}
          style={{ maxWidth: `${maxWidth}px` }}
          role="tooltip"
          aria-hidden={!isVisible}
        >
          <div className={getArrowClasses()} />
          
          {title && (
            <div className="text-white font-semibold text-sm mb-1">
              {title}
            </div>
          )}
          
          {description && (
            <div className="text-gray-300 text-xs mb-2">
              {description}
            </div>
          )}
          
          {content && (
            <div className="text-gray-200 text-sm">
              {content}
            </div>
          )}
          
          {shortcuts && shortcuts.length > 0 && (
            <div className="mt-2 pt-2 border-t border-gray-700">
              <div className="text-gray-400 text-xs mb-1">Shortcuts:</div>
              {shortcuts.map((shortcut, index) => (
                <div key={index} className="text-xs text-gray-300">
                  <kbd className="px-1 py-0.5 bg-gray-800 rounded text-white">{shortcut.key}</kbd>
                  <span className="ml-1">{shortcut.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Simplified Help System - More intuitive with fewer clicks
export const HelpSystem = ({ isOpen, onClose, t, embedded = false }) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Simple, direct help sections - no expandable complexity
  const helpSections = [
    {
      id: 'mobile-controls',
      title: '📱 ' + (t ? t('instructions.controlsMobile') : 'Mobile Controls'),
      color: 'text-blue-400',
      content: [
        {
          subtitle: t ? t('instructions.title') : 'How to Play',
          items: [
            t ? t('instructions.tapLeft') : '👈 Tap left side to move left',
            t ? t('instructions.tapRight') : '👉 Tap right side to move right',
            t ? t('instructions.tapCenter') : '🎯 Tap center to shoot'
          ]
        }
      ]
    },
    {
      id: 'desktop-controls',
      title: '🖥️ ' + (t ? t('instructions.controlsDesktop') : 'Desktop Controls'),
      color: 'text-blue-400',
      content: [
        {
          subtitle: t ? t('instructions.title') : 'How to Play',
          items: [
            t ? t('instructions.arrowKeyLeft') : '⬅️ Left Arrow: Move left',
            t ? t('instructions.arrowKeyRight') : '➡️ Right Arrow: Move right',
            t ? t('instructions.spacebar') : '⚡ Spacebar: Shoot'
          ]
        }
      ]
    },
    {
      id: 'gameplay',
      title: '🎯 ' + (t ? t('help.gameRules') : 'Game Rules'),
      color: 'text-green-400',
      content: [
        {
          subtitle: t ? t('help.objective') : 'Objective',
          items: [
            '🚗 ' + (t ? t('instructions.destroyCars') : 'Destroy the target number of cars to complete levels'),
            '🚲 ' + (t ? t('instructions.avoidBicycles') : 'Avoid hitting bicycles - they give negative points'),
            '⭐ ' + (t ? t('help.tips.comboMultiplier') : 'Combo hits increase multiplier')
          ]
        },
        {
          subtitle: t ? t('help.scoring') : 'Scoring',
          items: [
            '✅ ' + (t ? t('help.tips.carsPositive') : 'Cars give positive points'),
            '❌ ' + (t ? t('help.tips.bicyclesNegative') : 'Bicycles give negative points'),
            '🏆 ' + (t ? t('help.tips.weeklyCompetition') : 'Weekly points compete in leaderboard')
          ]
        }
      ]
    },
    {
      id: 'destroyers',
      title: '🚀 ' + (t ? t('help.destroyers.title') : 'Destroyers & Weapons'),
      color: 'text-purple-400',
      content: [
        {
          subtitle: t ? t('help.destroyerStats') : 'Destroyer Stats',
          items: [
            '💨 ' + (t ? t('help.tips.fireRateDesc') : 'Fire Rate: How fast the weapon shoots'),
            '💥 ' + (t ? t('help.tips.damageDesc') : 'Damage: How much damage each shot deals'),
            '⚡ ' + (t ? t('help.tips.specialDesc') : 'Special: Unique abilities like piercing or area damage')
          ]
        },
        {
          subtitle: '✨ ' + (t ? t('help.destroyers.superSkills') : 'Super Skills'),
          items: [
            '🎯 ' + (t ? t('help.tips.chargeSuper') : 'Hit 10 cars to charge your super skill'),
            '🔥 ' + (t ? t('help.tips.uniqueSuper') : 'Each destroyer has a unique super skill'),
            '💫 ' + (t ? t('help.tips.superPower') : 'Super skills can clear entire screens')
          ]
        }
      ]
    },
    {
      id: 'progression',
      title: '💰 ' + (t ? t('help.progressShop') : 'Progress & Shop'),
      color: 'text-yellow-400',
      content: [
        {
          subtitle: t ? t('help.strategy.progression') : 'Progression',
          items: [
            '🔓 ' + (t ? t('help.tips.completeLevels') : 'Complete levels to unlock new ones'),
            '💰 ' + (t ? t('help.tips.earnCoins') : 'Earn coins to buy new destroyers'),
            '🛒 ' + (t ? t('help.tips.purchaseSkills') : 'Purchase super skills for destroyers')
          ]
        },
        {
          subtitle: '🏆 ' + (t ? t('leaderboard.title') : 'Leaderboard'),
          items: [
            '📅 ' + (t ? t('instructions.leaderboardWeekly') : 'Leaderboard shows current week scores'),
            '🥇 ' + (t ? t('help.tips.weeklyLeaderboards') : 'Compete on weekly leaderboards')
          ]
        }
      ]
    }
  ];

  const filteredSections = searchQuery 
    ? helpSections.filter(section => 
        section.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        section.content.some(contentItem => 
          contentItem.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
          contentItem.items.some(item => item.toLowerCase().includes(searchQuery.toLowerCase()))
        )
      )
    : helpSections;

  if (!isOpen) return null;

  const helpContent = (
    <div className={embedded ? "bg-gray-800 rounded-xl w-full overflow-hidden" : "bg-gray-800 rounded-xl w-full max-w-5xl max-h-[90vh] overflow-hidden"}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center space-x-3">
            <HelpCircle className="w-6 h-6 text-blue-400" />
            <h2 className="text-2xl font-bold text-white">
              {t ? t('menu.instructionsButton') : 'Spielhilfe'}
            </h2>
          </div>
          {!embedded && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700"
              aria-label="Close help"
            >
              ×
            </button>
          )}
        </div>

        <div className={embedded ? "p-4 sm:p-6 h-[70vh] overflow-y-auto overflow-x-hidden" : "p-4 sm:p-6 h-[calc(90vh-120px)] overflow-y-auto overflow-x-hidden"}>
          {/* Search */}
          <div className="mb-6 max-w-full">
            <input
              type="text"
              placeholder={t ? t('help.search') : 'Search help topics...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              style={{ maxWidth: '100%' }}
            />
          </div>

          {/* Direct Content Display - No sidebar, no complexity */}
          <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2">
            {filteredSections.map((section) => (
              <GlassCard key={section.id} className="p-4 sm:p-6 overflow-hidden">
                <h3 className={`text-lg sm:text-xl font-bold mb-4 ${section.color} break-words`}>
                  {section.title}
                </h3>
                
                <div className="space-y-4">
                  {section.content.map((contentItem, index) => (
                    <div key={index}>
                      <h4 className="text-base sm:text-lg font-semibold text-white mb-2 break-words">
                        {contentItem.subtitle}
                      </h4>
                      <ul className="space-y-1">
                        {contentItem.items.map((item, itemIndex) => (
                          <li key={itemIndex} className="text-gray-300 text-sm leading-relaxed break-words">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </GlassCard>
            ))}
          </div>
          
          {filteredSections.length === 0 && searchQuery && (
            <div className="text-center py-12">
              <HelpCircle className="w-12 h-12 text-gray-500 mx-auto mb-4" />
              <p className="text-gray-400 text-lg">
                {t ? t('help.noResults') : 'No help topics found for your search.'}
              </p>
              <button
                onClick={() => setSearchQuery('')}
                className="mt-2 text-blue-400 hover:text-blue-300 transition-colors"
              >
                {t ? t('help.clearSearch') : 'Clear search'}
              </button>
            </div>
          )}
        </div>
      </div>
    );

  if (embedded) {
    return helpContent;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[300] p-4">
      {helpContent}
    </div>
  );
};

// Smart Loading States
export const SmartLoadingState = ({ 
  type = 'default', 
  message, 
  progress,
  tips = [],
  className = '' 
}) => {
  const [currentTip, setCurrentTip] = useState(0);

  useEffect(() => {
    if (tips.length > 1) {
      const interval = setInterval(() => {
        setCurrentTip((prev) => (prev + 1) % tips.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [tips.length]);

  const getLoadingAnimation = () => {
    switch (type) {
      case 'game':
        return (
          <div className="flex space-x-2">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="w-4 h-4 bg-blue-500 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
          </div>
        );
      case 'data':
        return (
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-blue-500 rounded-full animate-spin border-t-transparent"></div>
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        );
    }
  };

  return (
    <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
      {getLoadingAnimation()}
      
      {message && (
        <p className="text-white text-lg font-medium mt-4 text-center">
          {message}
        </p>
      )}
      
      {progress !== undefined && (
        <div className="w-full max-w-xs mt-4">
          <div className="bg-gray-700 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-500 h-full transition-all duration-300 ease-out"
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
          </div>
          <p className="text-gray-400 text-sm text-center mt-2">
            {Math.round(progress)}%
          </p>
        </div>
      )}
      
      {tips.length > 0 && (
        <div className="mt-6 p-4 bg-gray-800 rounded-lg max-w-md">
          <div className="flex items-center mb-2">
            <Lightbulb className="w-4 h-4 text-yellow-400 mr-2" />
            <span className="text-yellow-400 text-sm font-medium">Tip:</span>
          </div>
          <p className="text-gray-300 text-sm transition-opacity duration-300">
            {tips[currentTip]}
          </p>
        </div>
      )}
    </div>
  );
};

// Achievement Toast
export const AchievementToast = ({ 
  achievement, 
  isVisible, 
  onClose,
  duration = 4000,
  t = null
}) => {
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  if (!isVisible || !achievement) return null;

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-[9999] animate-slide-in-down">
      <GlassCard className="p-4 bg-gradient-to-r from-yellow-600 to-yellow-500 border-yellow-400 max-w-sm">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <Trophy className="w-8 h-8 text-yellow-200" />
          </div>
          <div className="flex-1">
            <h4 className="text-white font-bold text-sm">
              {t ? t('achievements.title') : 'Achievement Unlocked!'}
            </h4>
            <p className="text-yellow-100 text-xs">
              {achievement.title}
            </p>
            <p className="text-yellow-200 text-xs mt-1">
              {achievement.description}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-yellow-200 hover:text-white transition-colors"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>
      </GlassCard>
    </div>
  );
};

// Quick Actions Floating Menu
export const QuickActions = ({ isVisible, actions = [], position = 'bottom-right' }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const positionClasses = {
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
    'top-right': 'top-6 right-6',
    'top-left': 'top-6 left-6'
  };

  if (!isVisible) return null;

  return (
    <div className={`fixed ${positionClasses[position]} z-[100]`}>
      <div className="relative">
        {/* Action Items */}
        {isExpanded && actions.length > 0 && (
          <div className="absolute bottom-16 right-0 space-y-2 animate-fade-in-scale">
            {actions.map((action, index) => (
              <EnhancedTooltip
                key={index}
                content={action.tooltip}
                position="left"
              >
                <button
                  onClick={action.onClick}
                  className="flex items-center justify-center w-12 h-12 bg-gray-800 hover:bg-gray-700 text-white rounded-full shadow-lg transition-all duration-200 hover:scale-110"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  {action.icon}
                </button>
              </EnhancedTooltip>
            ))}
          </div>
        )}

        {/* Main Action Button */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={`
            flex items-center justify-center w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg transition-all duration-200
            ${isExpanded ? 'rotate-45' : 'hover:scale-110'}
          `}
        >
          {isExpanded ? <XCircle className="w-6 h-6" /> : <HelpCircle className="w-6 h-6" />}
        </button>
      </div>
    </div>
  );
};

// Components are already exported as named exports above 