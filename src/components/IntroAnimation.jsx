import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../i18n/TranslationContext';

// Track if the intro animation is currently running to prevent restarts
let introAnimationInstance = null;
let animationStartTime = null;
let isAnimationRunning = false;
let hasAnimationCompleted = false;

const IntroAnimation = ({ onComplete }) => {
  const { t } = useTranslation();
  const canvasRef = useRef(null);
  const animationFrameIdRef = useRef(null);
  const instanceIdRef = useRef(Math.random());
  const [hasCompleted, setHasCompleted] = useState(false);
  const mountCountRef = useRef(0);
  const unmountCountRef = useRef(0);
  const animationStartTimeRef = useRef(null);
  const tRef = useRef(t); // Store translation function in ref
  const onCompleteRef = useRef(onComplete); // Store onComplete in ref
  const hasInitializedRef = useRef(false); // Track if animation has been initialized
  const MIN_ANIMATION_TIME = 3000; // Minimum 3 seconds for animation
  
  // Update refs when props change
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  
  // Log component mount
  useEffect(() => {
    mountCountRef.current++;
    console.log(`🎮 IntroAnimation MOUNTED - Mount #${mountCountRef.current}, Instance: ${instanceIdRef.current}`);
    animationStartTimeRef.current = Date.now();
    
    return () => {
      unmountCountRef.current++;
      console.log(`🎮 IntroAnimation UNMOUNTING - Unmount #${unmountCountRef.current}, Instance: ${instanceIdRef.current}`);
    };
  }, []);
  
  // Safari detection
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  
  console.log('🔍 DEBUG - IntroAnimation Browser Detection:', {
    isSafari,
    isIOS,
    isMobileSafari: isSafari && isIOS,
    userAgent: navigator.userAgent
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      console.log('🎮 IntroAnimation - No canvas ref');
      return;
    }
    
    // Only initialize once per component mount
    if (hasInitializedRef.current) {
      console.log('🎮 IntroAnimation - Already initialized, skipping');
      return;
    }
    hasInitializedRef.current = true;
    
    console.log('🎮 IntroAnimation - useEffect triggered, canvas:', canvas);
    const currentTime = Date.now();
    
    // Check if animation was started very recently (within 500ms)
    if (animationStartTime && (currentTime - animationStartTime) < 500) {
      console.log('🎮 IntroAnimation - Animation started very recently, skipping duplicate');
      return;
    }
    
    // Check if another instance is already running
    if (introAnimationInstance && introAnimationInstance !== instanceIdRef.current) {
      console.log('🎮 IntroAnimation - Another instance is running, skipping this one');
      return;
    }
    
    // Claim this instance and record start time
    introAnimationInstance = instanceIdRef.current;
    animationStartTime = currentTime;
    isAnimationRunning = true;
    console.log('🎮 IntroAnimation - Starting animation instance:', instanceIdRef.current);
    
    let mounted = true;
    let animationRequestTime = 0;
    let kdL = null, tsL = null;
    let initStarted = false;
    let failsafeTimer = null;
    
    const clnL = () => { 
      if(kdL) window.removeEventListener('keydown', kdL); 
      if(tsL) window.removeEventListener('touchstart', tsL); 
      kdL = null; 
      tsL = null; 
    };

    const initializeCanvas = () => {
      if (initStarted || !mounted) {
        console.log('🎮 IntroAnimation - Init already started or unmounted, skipping');
        return;
      }
      initStarted = true;
      
      // Detailed debug logging
      const parentElement = canvas.parentElement;
      const parentRect = parentElement ? parentElement.getBoundingClientRect() : null;
      const canvasRect = canvas.getBoundingClientRect();
      
      console.log('🔍 DEBUG - Canvas Parent Info:', {
        parentExists: !!parentElement,
        parentDimensions: parentRect ? { width: parentRect.width, height: parentRect.height } : null,
        parentStyles: parentElement ? {
          position: window.getComputedStyle(parentElement).position,
          overflow: window.getComputedStyle(parentElement).overflow,
          display: window.getComputedStyle(parentElement).display
        } : null
      });
      
      const dpr = window.devicePixelRatio || 1;
      const cssWidth = canvas.clientWidth || window.innerWidth;
      const cssHeight = canvas.clientHeight || window.innerHeight;
      
      console.log('🔍 DEBUG - Canvas Dimensions:', {
        clientDimensions: { width: canvas.clientWidth, height: canvas.clientHeight },
        cssCalculated: { width: cssWidth, height: cssHeight },
        windowDimensions: { width: window.innerWidth, height: window.innerHeight },
        canvasBoundingRect: { width: canvasRect.width, height: canvasRect.height },
        devicePixelRatio: dpr,
        finalCanvasSize: { width: cssWidth * dpr, height: cssHeight * dpr }
      });

      canvas.width = cssWidth * dpr;
      canvas.height = cssHeight * dpr;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        console.log('🎮 IntroAnimation - Failed to get canvas context');
        onComplete();
        return;
      }
      ctx.scale(dpr, dpr);
      
      console.log('🎮 IntroAnimation - Canvas initialized:', cssWidth, 'x', cssHeight);
      
      // Initial fill to prevent black screen
      const bgGrad = ctx.createLinearGradient(0, 0, 0, cssHeight);
      bgGrad.addColorStop(0, '#0F0F0F');
      bgGrad.addColorStop(0.5, '#1A1C2E');
      bgGrad.addColorStop(1, '#2C2E3E');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssWidth, cssHeight);
      
      console.log('🔍 DEBUG - Initial canvas fill completed:', {
        gradientApplied: true,
        fillRectCalled: true,
        contextValid: !!ctx,
        canvasInDOM: document.body.contains(canvas)
      });

      let carX = -300, carW = 220, carH = 100;
      // Calculate speed to ensure minimum animation time
      // Total distance: from -300 to (cssWidth + carW * 1.5) = cssWidth + 330
      // At 60fps, 3 seconds = 180 frames minimum
      const totalDistance = cssWidth + 330 + 300;
      const minFrames = 180; // 3 seconds at 60fps
      let carS = Math.min(totalDistance / minFrames, cssWidth / 250); // Cap speed to prevent too slow
      let mTxtO = 0, mTxtY = 20, gTitS = 0.5, gTitO = 0;
      let sT = null, animR = true;
      const markFontSize = Math.max(24, Math.min(48, cssWidth / 20));
      
      // Set failsafe timer to complete animation after 10 seconds
      failsafeTimer = setTimeout(() => {
        console.log('🎮 IntroAnimation - Failsafe timer triggered');
        if (!hasCompleted && mounted) {
          setHasCompleted(true);
          hasAnimationCompleted = true;
          isAnimationRunning = false;
          animR = false;
          if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
          onCompleteRef.current();
        }
      }, 10000);
      
      // Particle system for enhanced visuals
      const particles = [];
      const maxParticles = 100;
      
      // Initialize particles
      for (let i = 0; i < maxParticles; i++) {
        particles.push({
          x: Math.random() * cssWidth,
          y: Math.random() * cssHeight,
          size: Math.random() * 3 + 1,
          speedX: Math.random() * 2 - 1,
          speedY: Math.random() * 2 - 1,
          opacity: Math.random() * 0.5 + 0.3,
          color: Math.random() > 0.5 ? '#FF4757' : '#FFD93D',
          type: Math.random() > 0.7 ? 'star' : 'dot'
        });
      }
      
      // Speed lines for motion effect
      const speedLines = [];
      for (let i = 0; i < 20; i++) {
        speedLines.push({
          x: cssWidth + Math.random() * 200,
          y: Math.random() * cssHeight,
          length: Math.random() * 100 + 50,
          speed: Math.random() * 10 + 5,
          opacity: Math.random() * 0.3 + 0.1
        });
      }

      const drwC = (c, x, y) => { 
        // Ferrari-inspired sports car design - RED EDITION
        
        // Wheel rotation based on movement
        const wheelRotation = (carX / 20) % (Math.PI * 2);
        
        // Main body - sleek, low profile with curves
        const bodyGrad = c.createLinearGradient(x, y+carH*0.2, x, y+carH*0.8);
        bodyGrad.addColorStop(0, '#FF0000'); // Bright red
        bodyGrad.addColorStop(0.3, '#DC143C'); // Crimson
        bodyGrad.addColorStop(0.7, '#B22222'); // Fire brick
        bodyGrad.addColorStop(1, '#8B0000'); // Dark red
        c.fillStyle = bodyGrad;
        
        // Lower body - aerodynamic sports car shape with front facing right
        c.beginPath();
        c.moveTo(x+carW*0.95, y+carH*0.6);
        // Front bumper - on the right side, lower and more aggressive
        c.bezierCurveTo(x+carW, y+carH*0.55, x+carW, y+carH*0.45, x+carW*0.9, y+carH*0.4);
        c.lineTo(x+carW*0.85, y+carH*0.35);
        // Front to middle transition
        c.bezierCurveTo(x+carW*0.7, y+carH*0.32, x+carW*0.6, y+carH*0.3, x+carW*0.5, y+carH*0.3);
        // Middle to rear transition
        c.bezierCurveTo(x+carW*0.3, y+carH*0.3, x+carW*0.2, y+carH*0.32, x+carW*0.15, y+carH*0.35);
        // Rear section - on the left side, higher than front
        c.lineTo(x+carW*0.08, y+carH*0.42);
        c.bezierCurveTo(x+carW*0.02, y+carH*0.48, x, y+carH*0.58, x+carW*0.02, y+carH*0.65);
        // Bottom line
        c.lineTo(x+carW*0.05, y+carH*0.82);
        c.lineTo(x+carW*0.95, y+carH*0.82);
        c.closePath();
        c.fill();
        
        // Upper body - Ferrari-style low profile cabin (flipped)
        c.beginPath();
        c.moveTo(x+carW*0.85, y+carH*0.35);
        // Hood - long and low on the right
        c.bezierCurveTo(x+carW*0.75, y+carH*0.25, x+carW*0.65, y+carH*0.15, x+carW*0.55, y+carH*0.1);
        // Windshield - raked back aggressively
        c.bezierCurveTo(x+carW*0.5, y+carH*0.05, x+carW*0.45, y+carH*0.05, x+carW*0.4, y+carH*0.08);
        // Roof - low and short
        c.bezierCurveTo(x+carW*0.35, y+carH*0.1, x+carW*0.3, y+carH*0.12, x+carW*0.25, y+carH*0.18);
        // Rear window and deck on the left
        c.bezierCurveTo(x+carW*0.2, y+carH*0.25, x+carW*0.15, y+carH*0.3, x+carW*0.15, y+carH*0.35);
        c.closePath();
        c.fill();
        
        // Chrome accent line
        const chromeGrad = c.createLinearGradient(x, y+carH*0.4, x+carW, y+carH*0.4);
        chromeGrad.addColorStop(0, '#9CA3AF');
        chromeGrad.addColorStop(0.5, '#F3F4F6');
        chromeGrad.addColorStop(1, '#9CA3AF');
        c.strokeStyle = chromeGrad;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x+carW*0.02, y+carH*0.5);
        c.lineTo(x+carW*0.98, y+carH*0.5);
        c.stroke();
        
        // Windshield - wraparound style
        const glassGrad = c.createLinearGradient(x+carW*0.3, y, x+carW*0.7, y+carH*0.3);
        glassGrad.addColorStop(0, 'rgba(135,206,235,0.7)');
        glassGrad.addColorStop(0.5, 'rgba(173,216,230,0.9)');
        glassGrad.addColorStop(1, 'rgba(135,206,235,0.7)');
        c.fillStyle = glassGrad;
        c.beginPath();
        c.moveTo(x+carW*0.25, y+carH*0.25);
        c.bezierCurveTo(x+carW*0.3, y+carH*0.05, x+carW*0.4, y, x+carW*0.5, y);
        c.bezierCurveTo(x+carW*0.6, y, x+carW*0.7, y+carH*0.05, x+carW*0.75, y+carH*0.25);
        c.lineTo(x+carW*0.7, y+carH*0.3);
        c.lineTo(x+carW*0.3, y+carH*0.3);
        c.closePath();
        c.fill();
        
        // Side windows
        c.fillStyle = 'rgba(135,206,235,0.6)';
        c.beginPath();
        c.moveTo(x+carW*0.22, y+carH*0.28);
        c.lineTo(x+carW*0.28, y+carH*0.15);
        c.lineTo(x+carW*0.35, y+carH*0.15);
        c.lineTo(x+carW*0.32, y+carH*0.32);
        c.closePath();
        c.fill();
        
        c.beginPath();
        c.moveTo(x+carW*0.78, y+carH*0.28);
        c.lineTo(x+carW*0.72, y+carH*0.15);
        c.lineTo(x+carW*0.65, y+carH*0.15);
        c.lineTo(x+carW*0.68, y+carH*0.32);
        c.closePath();
        c.fill();
        
        // Ferrari-style front grille (on the right)
        c.fillStyle = '#1F2937';
        c.fillRect(x+carW*0.77, y+carH*0.52, carW*0.15, carH*0.15);
        // Grille mesh
        c.strokeStyle = '#4A4A4A';
        c.lineWidth = 1;
        for(let i = 0; i < 6; i++) {
          c.beginPath();
          c.moveTo(x+carW*0.77 + i*carW*0.025, y+carH*0.52);
          c.lineTo(x+carW*0.77 + i*carW*0.025, y+carH*0.67);
          c.stroke();
        }
        
        // Sports car headlights - on the front (right side)
        c.fillStyle = '#FFFFFF';
        c.shadowColor = '#FFFFFF';
        c.shadowBlur = 15;
        // Front headlight
        c.beginPath();
        c.moveTo(x+carW*0.95, y+carH*0.45);
        c.lineTo(x+carW*0.85, y+carH*0.42);
        c.lineTo(x+carW*0.85, y+carH*0.52);
        c.lineTo(x+carW*0.95, y+carH*0.5);
        c.closePath();
        c.fill();
        c.shadowBlur = 0;
        
        // Wheels - large with chrome rims
        const whR = carH*0.25;
        
        // Wheel shadows
        c.fillStyle = 'rgba(0,0,0,0.3)';
        c.beginPath();
        c.ellipse(x+carW*0.2, y+carH*0.85, whR*1.2, whR*0.3, 0, 0, Math.PI*2);
        c.fill();
        c.beginPath();
        c.ellipse(x+carW*0.8, y+carH*0.85, whR*1.2, whR*0.3, 0, 0, Math.PI*2);
        c.fill();
        
        // Tires
        c.fillStyle = '#111827';
        c.beginPath();
        c.arc(x+carW*0.2, y+carH*0.75, whR, 0, Math.PI*2);
        c.fill();
        c.beginPath();
        c.arc(x+carW*0.8, y+carH*0.75, whR, 0, Math.PI*2);
        c.fill();
        
        // Chrome rims
        const rimGrad = c.createRadialGradient(x+carW*0.2, y+carH*0.75, 0, x+carW*0.2, y+carH*0.75, whR*0.7);
        rimGrad.addColorStop(0, '#E5E7EB');
        rimGrad.addColorStop(0.5, '#9CA3AF');
        rimGrad.addColorStop(1, '#6B7280');
        c.fillStyle = rimGrad;
        c.beginPath();
        c.arc(x+carW*0.2, y+carH*0.75, whR*0.7, 0, Math.PI*2);
        c.fill();
        c.beginPath();
        c.arc(x+carW*0.8, y+carH*0.75, whR*0.7, 0, Math.PI*2);
        c.fill();
        
        // Spinning rim details
        c.strokeStyle = '#374151';
        c.lineWidth = 3;
        for(let i = 0; i < 5; i++) {
          const angle = (Math.PI * 2 / 5) * i + wheelRotation;
          // Front wheel
          c.beginPath();
          c.moveTo(x+carW*0.2, y+carH*0.75);
          c.lineTo(x+carW*0.2 + Math.cos(angle)*whR*0.6, y+carH*0.75 + Math.sin(angle)*whR*0.6);
          c.stroke();
          // Rear wheel
          c.beginPath();
          c.moveTo(x+carW*0.8, y+carH*0.75);
          c.lineTo(x+carW*0.8 + Math.cos(angle)*whR*0.6, y+carH*0.75 + Math.sin(angle)*whR*0.6);
          c.stroke();
        }
        
        // Brake discs visible through rims
        c.fillStyle = '#C0C0C0';
        c.beginPath();
        c.arc(x+carW*0.2, y+carH*0.75, whR*0.3, 0, Math.PI*2);
        c.fill();
        c.beginPath();
        c.arc(x+carW*0.8, y+carH*0.75, whR*0.3, 0, Math.PI*2);
        c.fill();
        
        // Rear lights - on the left side
        c.fillStyle = '#FF0000';
        c.shadowColor = '#FF0000';
        c.shadowBlur = 8;
        c.beginPath();
        c.moveTo(x+carW*0.05, y+carH*0.45);
        c.lineTo(x+carW*0.12, y+carH*0.43);
        c.lineTo(x+carW*0.12, y+carH*0.53);
        c.lineTo(x+carW*0.05, y+carH*0.55);
        c.closePath();
        c.fill();
        c.shadowBlur = 0;
        
        // Rear spoiler - on the rear (left side)
        c.fillStyle = '#2F2F2F';
        c.fillRect(x+carW*0.1, y+carH*0.05, carW*0.15, carH*0.03);
        // Spoiler supports
        c.fillRect(x+carW*0.13, y+carH*0.08, carW*0.02, carH*0.1);
        c.fillRect(x+carW*0.20, y+carH*0.08, carW*0.02, carH*0.1);
        
        // Side mirrors
        c.fillStyle = bodyGrad;
        c.fillRect(x+carW*0.65, y+carH*0.22, carW*0.04, carH*0.06);
        
        // Ferrari prancing horse logo position (simplified)
        c.fillStyle = '#FFD700';
        c.fillRect(x+carW*0.5, y+carH*0.45, carW*0.08, carH*0.08);
      };

      let frameCount = 0;
      const anim = (timestamp) => {
        frameCount++;
        if (!animR || !mounted) {
          console.log('🎮 Animation STOPPED - animR:', animR, 'mounted:', mounted, 'frameCount:', frameCount, 'instance:', instanceIdRef.current);
          return;
        }
        if (!sT) sT = timestamp;
        const p = timestamp - sT;
        
        // Log first frame
        if (p < 100) {
          console.log('🎮 Animation running - time:', p);
        }
        
        // Check for Safari and reduce effects when car is near the end
        const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
        const carProgress = carX / cssWidth;
        const reduceEffects = isSafari && carProgress > 0.7; // Start reducing effects earlier
        const disableAllEffects = isSafari && carProgress > 0.85; // Completely disable effects near end
        
        // Safari performance monitoring
        if (isSafari && (p < 100 || carProgress > 0.8)) {
          console.log('🎮 Safari Animation Debug - time:', p, 'carProgress:', carProgress.toFixed(2), 'reduceEffects:', reduceEffects, 'disableAllEffects:', disableAllEffects);
        }
        
        // Clear and set gradient background
        ctx.clearRect(0, 0, cssWidth, cssHeight);
        const bgGrad = ctx.createLinearGradient(0, 0, 0, cssHeight);
        bgGrad.addColorStop(0, '#0F0F0F');
        bgGrad.addColorStop(0.5, '#1A1C2E');
        bgGrad.addColorStop(1, '#2C2E3E');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cssWidth, cssHeight);
        
        // Update and draw particles (skip more on Safari when car is near end)
        const particleSkip = disableAllEffects ? 10 : (reduceEffects ? 4 : 1);
        particles.forEach((particle, index) => {
          if (disableAllEffects && index % particleSkip !== 0) return;
          if (reduceEffects && index % particleSkip !== 0) return;
          
          particle.x += particle.speedX;
          particle.y += particle.speedY;
          
          // Wrap around screen
          if (particle.x < 0) particle.x = cssWidth;
          if (particle.x > cssWidth) particle.x = 0;
          if (particle.y < 0) particle.y = cssHeight;
          if (particle.y > cssHeight) particle.y = 0;
          
          ctx.save();
          ctx.globalAlpha = particle.opacity;
          
          if (particle.type === 'star') {
            // Draw star shape
            ctx.fillStyle = particle.color;
            ctx.translate(particle.x, particle.y);
            ctx.rotate((timestamp / 1000) * particle.speedX);
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
              ctx.lineTo(Math.cos((i * 4 * Math.PI) / 5) * particle.size,
                        Math.sin((i * 4 * Math.PI) / 5) * particle.size);
              ctx.lineTo(Math.cos(((i * 4 + 2) * Math.PI) / 5) * (particle.size / 2),
                        Math.sin(((i * 4 + 2) * Math.PI) / 5) * (particle.size / 2));
            }
            ctx.closePath();
            ctx.fill();
          } else {
            // Draw dot with reduced glow on Safari
            ctx.fillStyle = particle.color;
            if (!disableAllEffects && !reduceEffects) {
              ctx.shadowColor = particle.color;
              ctx.shadowBlur = particle.size * 2;
            }
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
        
        // Update and draw speed lines
        speedLines.forEach(line => {
          line.x -= line.speed;
          if (line.x + line.length < 0) {
            line.x = cssWidth + Math.random() * 200;
            line.y = Math.random() * cssHeight;
          }
          
          ctx.save();
          ctx.globalAlpha = line.opacity;
          const grad = ctx.createLinearGradient(line.x, line.y, line.x + line.length, line.y);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(line.x, line.y);
          ctx.lineTo(line.x + line.length, line.y);
          ctx.stroke();
          ctx.restore();
        });
        
        // Draw road with better styling
        const rY = cssHeight * 0.65, rH = cssHeight * 0.15;
        const roadGrad = ctx.createLinearGradient(0, rY, 0, rY + rH);
        roadGrad.addColorStop(0, '#2D2D2D');
        roadGrad.addColorStop(0.5, '#404040');
        roadGrad.addColorStop(1, '#2D2D2D');
        ctx.fillStyle = roadGrad;
        ctx.fillRect(0, rY, cssWidth, rH);
        
        // Road lines
        ctx.beginPath();
        ctx.setLineDash([cssWidth * 0.03, cssWidth * 0.02]);
        ctx.moveTo(0, rY + rH / 2);
        ctx.lineTo(cssWidth, rY + rH / 2);
        ctx.strokeStyle = '#FFD93D';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Car movement with glow effect
        if (carX < cssWidth + carW * 1.5) {
          carX += carS;
        } else if (!hasCompleted) {
          // Check if minimum animation time has passed
          const elapsedTime = Date.now() - animationStartTimeRef.current;
          if (elapsedTime < MIN_ANIMATION_TIME) {
            // Keep car at end position but continue animation
            carX = cssWidth + carW * 1.5;
          } else {
            // Ensure animation completes when car is off screen and minimum time has passed
            console.log('🎮 IntroAnimation - Car reached end, rendering final frame');
            setHasCompleted(true);
            hasAnimationCompleted = true;
            isAnimationRunning = false;
            animR = false;
          
          // Render one more frame to ensure canvas shows final state
          ctx.clearRect(0, 0, cssWidth, cssHeight);
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, cssWidth, cssHeight);
          
          // v2.2.16 — final frame uses the same chrome+gold treatment as
          // the animation phase and the main menu wordmark. See animation
          // phase block above for the rationale.
          ctx.save();
          ctx.translate(cssWidth / 2, cssHeight / 2.5);
          const finalTitleSize = Math.min(120, cssWidth / 8);
          ctx.font = `700 ${finalTitleSize}px Bungee, cursive`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const fCarY = -cssHeight * 0.05;
          const fCarHalf = finalTitleSize * 0.5;
          const fChrome = ctx.createLinearGradient(0, fCarY - fCarHalf, 0, fCarY + fCarHalf);
          fChrome.addColorStop(0.00, '#ffffff');
          fChrome.addColorStop(0.20, '#f5f5f5');
          fChrome.addColorStop(0.50, '#e8e8e8');
          fChrome.addColorStop(0.80, '#c8c8c8');
          fChrome.addColorStop(1.00, '#a8a8a8');

          const fDestSize = finalTitleSize * 0.85;
          const fDestY = cssHeight * 0.05;
          const fDestHalf = fDestSize * 0.5;
          const fGold = ctx.createLinearGradient(0, fDestY - fDestHalf, 0, fDestY + fDestHalf);
          fGold.addColorStop(0.00, '#fff6c2');
          fGold.addColorStop(0.25, '#ffd86b');
          fGold.addColorStop(0.55, '#f0b234');
          fGold.addColorStop(0.80, '#c98a16');
          fGold.addColorStop(1.00, '#8a5d0e');

          ctx.shadowColor = 'rgba(255, 196, 80, 0.35)';
          ctx.shadowBlur = isSafari ? 6 : 22;

          ctx.fillStyle = fChrome;
          ctx.fillText('CAR', 0, fCarY);

          ctx.font = `700 ${fDestSize}px Bungee, cursive`;
          ctx.fillStyle = fGold;
          ctx.fillText('DESTROYER', 0, fDestY);
          ctx.restore();
          
          // Add fade-out overlay for smooth transition
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ctx.fillRect(0, 0, cssWidth, cssHeight);
          
          if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
          
          // Delay completion to ensure final frame is rendered
          setTimeout(() => {
            console.log('🎮 IntroAnimation - Calling onComplete after delay');
            onCompleteRef.current();
          }, 100);
          return;
          }
        }
        
        // Car glow (reduced on Safari)
        ctx.save();
        if (disableAllEffects) {
          // No shadows at all for Safari in final phase
        } else if (!reduceEffects) {
          ctx.shadowColor = '#FF4757';
          ctx.shadowBlur = 30;
        } else {
          // Minimal shadow for Safari performance
          ctx.shadowColor = '#FF4757';
          ctx.shadowBlur = 5;
        }
        drwC(ctx, carX, rY - carH * 0.7);
        ctx.restore();
        
        const cMP = carX + carW / 2;
        
        // MARK text with better styling
        if (cMP > cssWidth * 0.35 && cMP < cssWidth * 0.65 && p < 4000) { 
          mTxtO = Math.min(1, mTxtO + 0.04); 
          mTxtY = Math.max(0, mTxtY - 0.8); 
        }
        else if (p >= 4000 && mTxtO > 0 && carX < cssWidth * 0.8) { 
          mTxtO = Math.max(0, mTxtO - 0.025); 
        }
        
        if (mTxtO > 0) { 
          ctx.save();
          // Use Arial Black for MARK text with better readability
          ctx.font = `bold ${markFontSize}px 'Arial Black', Gadget, sans-serif`; 
          ctx.fillStyle = `rgba(255,255,255,${mTxtO})`; 
          ctx.textAlign = 'center'; 
          
          // Black shadow for better contrast
          ctx.shadowColor = "rgba(0,0,0,0.8)"; 
          ctx.shadowBlur = 10; 
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
          
          const cRCX = carX + carW * 0.5; 
          const cRY = (rY - carH * 0.7) - carH * 0.1; 
          
          // Additional stroke for better visibility
          ctx.strokeStyle = `rgba(0,0,0,${mTxtO * 0.8})`;
          ctx.lineWidth = 3;
          ctx.strokeText('MARK', cRCX, cRY - 20 - mTxtY);
          
          ctx.fillText('MARK', cRCX, cRY - 20 - mTxtY); 
          ctx.restore();
        }
        
        // Title animation with gradient text
        if (carX > cssWidth * 0.5 && p < 6000) { 
          gTitO = Math.min(1, gTitO + 0.02); 
          gTitS = Math.min(1, gTitS + 0.01); 
        }
        else if (p >= 6000 || carX >= cssWidth + carW) { 
          gTitO = 1; 
          gTitS = 1; 
        }
        
        if (gTitO > 0) {
          ctx.save();
          ctx.translate(cssWidth / 2, cssHeight / 2.5);
          ctx.scale(gTitS, gTitS);

          // v2.2.16 — visual consistency with the main menu wordmark.
          // Previously this drew CAR/DESTROYER in white with chunky red
          // shadow layers (#FF6B6B + #FF4757 offsets), then the menu
          // showed a totally different chrome+gold treatment, then the
          // final intro frame switched again. Three styles in one boot
          // sequence. Real user (Arthur, 2026-05-27): "appears with a red
          // border around it, after a few seconds another version and then
          // another in the game menu it again looks different. can you
          // align on a consistent design."
          //
          // Now mirrors the menu treatment:
          //   CAR       — vertical chrome gradient (white → silver → graphite)
          //   DESTROYER — vertical gold gradient (cream → amber → dark gold)
          // No more red shadow layers. Soft amber glow replaces the harsh
          // red drop-shadow to match the menu's ambient glow.
          const titleFontSize = Math.min(120, cssWidth / 8);
          ctx.font = `700 ${titleFontSize}px Bungee, cursive`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Chrome gradient for CAR (vertical, top-to-bottom)
          // Matches: linear-gradient(180deg, #ffffff 0%, #f5f5f5 20%, #e8e8e8 50%, #c8c8c8 80%, #a8a8a8 100%)
          const carY = -cssHeight * 0.05;
          const carHalf = titleFontSize * 0.5;
          const chromeGrad = ctx.createLinearGradient(0, carY - carHalf, 0, carY + carHalf);
          chromeGrad.addColorStop(0.00, '#ffffff');
          chromeGrad.addColorStop(0.20, '#f5f5f5');
          chromeGrad.addColorStop(0.50, '#e8e8e8');
          chromeGrad.addColorStop(0.80, '#c8c8c8');
          chromeGrad.addColorStop(1.00, '#a8a8a8');

          // Gold gradient for DESTROYER (slightly smaller, tucked under CAR)
          // Matches: linear-gradient(180deg, #fff6c2 0%, #ffd86b 25%, #f0b234 55%, #c98a16 80%, #8a5d0e 100%)
          const destFontSize = titleFontSize * 0.85;
          const destY = cssHeight * 0.05;
          const destHalf = destFontSize * 0.5;
          const goldGrad = ctx.createLinearGradient(0, destY - destHalf, 0, destY + destHalf);
          goldGrad.addColorStop(0.00, '#fff6c2');
          goldGrad.addColorStop(0.25, '#ffd86b');
          goldGrad.addColorStop(0.55, '#f0b234');
          goldGrad.addColorStop(0.80, '#c98a16');
          goldGrad.addColorStop(1.00, '#8a5d0e');

          // Soft amber glow (replaces the old red shadow). Disabled in
          // Safari/reduceEffects mode to preserve frame budget.
          if (!disableAllEffects && !reduceEffects) {
            ctx.shadowColor = 'rgba(255, 196, 80, 0.35)';
            ctx.shadowBlur = 22;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
          } else if (!disableAllEffects) {
            ctx.shadowColor = 'rgba(255, 196, 80, 0.25)';
            ctx.shadowBlur = 6;
          }

          // CAR — chrome
          ctx.fillStyle = chromeGrad;
          ctx.fillText('CAR', 0, carY);

          // DESTROYER — gold, slightly smaller, drawn at its own baseline
          ctx.font = `700 ${destFontSize}px Bungee, cursive`;
          ctx.fillStyle = goldGrad;
          ctx.fillText('DESTROYER', 0, destY);

          ctx.restore();
        }
        
        // Press to start with pulsing effect - show after 2 seconds
        if (gTitO > 0.9 && p > 2000) { 
          const bO = (Math.sin(p / 300) + 1) / 2; 
          
          // Background box for better readability - wider and less dark
          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.fillRect(cssWidth * 0.1, cssHeight * 0.70, cssWidth * 0.8, cssHeight * 0.08);
          
          ctx.font = `bold ${Math.min(28, cssWidth / 30)}px 'Fredoka', sans-serif`; 
          ctx.fillStyle = `rgba(255,255,255,${0.8 + bO * 0.2})`; 
          ctx.textAlign = 'center'; 
          ctx.shadowColor = "#000000";
          ctx.shadowBlur = 5;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
          
          // Safe translation with fallback
          let pressToStartText = 'Press any key to start';
          try {
            if (tRef.current) {
              pressToStartText = tRef.current('intro.pressToStart');
            }
          } catch (e) {
            console.log('🎮 IntroAnimation - Translation error:', e);
          }
          ctx.fillText(pressToStartText, cssWidth / 2, cssHeight * 0.75); 
        }
        
        if (mounted) {
          animationFrameIdRef.current = requestAnimationFrame(anim);
        } else {
          console.log('🎮 Animation NOT continuing - mounted:', mounted, 'frameCount:', frameCount);
        }
      };
      
      console.log('🎮 End of initializeCanvas - about to start animation, mounted:', mounted);
      if (mounted) {
        console.log('🎮 Calling requestAnimationFrame to start animation');
        animationFrameIdRef.current = requestAnimationFrame(anim);
      }
      const skI = () => { 
        if (animR) { 
          // Check if minimum animation time has passed
          const elapsedTime = Date.now() - animationStartTimeRef.current;
          if (elapsedTime < MIN_ANIMATION_TIME) {
            console.log(`🎮 Skip requested but minimum time not met: ${elapsedTime}ms < ${MIN_ANIMATION_TIME}ms`);
            return;
          }
          
          animR = false; 
          if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current); 
          clnL(); 
          if (!hasCompleted) {
            setHasCompleted(true);
            hasAnimationCompleted = true;
            isAnimationRunning = false;
            onCompleteRef.current(); 
          }
        } 
      };
      kdL = skI; tsL = skI;
      window.addEventListener('keydown', kdL); window.addEventListener('touchstart', tsL);
    };
    
    console.log('🎮 About to call initializeCanvas');
    // Call initializeCanvas directly without delay for Safari
    if (mounted) {
      initializeCanvas();
    }
    return () => { 
      mounted = false;
      if (failsafeTimer) clearTimeout(failsafeTimer);
      if (animationRequestTime) cancelAnimationFrame(animationRequestTime); 
      if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current); 
      clnL();
      // Clear the instance if it's ours and enough time has passed
      if (introAnimationInstance === instanceIdRef.current) {
        if (Date.now() - animationStartTime > 1000) {
          introAnimationInstance = null;
          animationStartTime = null;
          isAnimationRunning = false;
        }
      }
    };
  }, []); // No dependencies - run only once on mount
  
  const hSI = () => { 
    // Check if minimum animation time has passed
    const elapsedTime = Date.now() - animationStartTimeRef.current;
    if (elapsedTime < MIN_ANIMATION_TIME) {
      console.log(`🎮 Click skip but minimum time not met: ${elapsedTime}ms < ${MIN_ANIMATION_TIME}ms`);
      return;
    }
    
    if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current); 
    if (!hasCompleted) {
      setHasCompleted(true);
      hasAnimationCompleted = true;
      isAnimationRunning = false;
      onCompleteRef.current(); 
    }
  };
  
  return (
    <div className="w-full h-screen bg-black flex items-center justify-center cursor-pointer relative overflow-hidden" onClick={hSI}>
      <canvas 
        ref={canvasRef} 
        className="block w-full h-full"
        style={{
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
          WebkitBackfaceVisibility: 'hidden'
        }}
      ></canvas>
    </div>
  );
};

export default IntroAnimation;