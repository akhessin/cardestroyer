import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../i18n/TranslationContext';

const IntroAnimation = ({ onComplete }) => {
  const { t } = useTranslation();
  const canvasRef = useRef(null);
  const animationFrameIdRef = useRef(null);
  
  // Use refs for all animation-related state to ensure instance-safety
  const animationState = useRef({
    isAnimationRunning: false,
    hasCompleted: false,
    startTime: null,
    minAnimationTime: 3000,
  }).current;

  // Store props in refs to prevent useEffect dependencies
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  const tRef = useRef(t);
  useEffect(() => { tRef.current = t; }, [t]);


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || animationState.isAnimationRunning) {
      return;
    }

    animationState.isAnimationRunning = true;
    animationState.startTime = Date.now();

    const dpr = window.devicePixelRatio || 1;
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    
    if (cssWidth === 0 || cssHeight === 0) {
      console.error("IntroAnimation canvas has zero dimensions. Aborting.");
      onCompleteRef.current();
      return;
    }

    canvas.width = cssWidth * dpr;
    canvas.height = cssHeight * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.error("Failed to get canvas context.");
      onCompleteRef.current();
      return;
    }
    ctx.scale(dpr, dpr);
    
    // Force an immediate draw of the first frame to prevent blank screen
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, cssHeight);
    bgGrad.addColorStop(0, '#0F0F0F');
    bgGrad.addColorStop(0.5, '#1A1C2E');
    bgGrad.addColorStop(1, '#2C2E3E');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssWidth, cssHeight);
    
    let carX = -300, carW = 220, carH = 100;
    const totalDistance = cssWidth + 330 + 300;
    const minFrames = 180;
    let carS = Math.min(totalDistance / minFrames, cssWidth / 250);
    
    const particles = Array.from({ length: 100 }, () => ({
      x: Math.random() * cssWidth,
      y: Math.random() * cssHeight,
      size: Math.random() * 3 + 1,
      speedX: Math.random() * 2 - 1,
      speedY: Math.random() * 2 - 1,
      opacity: Math.random() * 0.5 + 0.3,
      color: Math.random() > 0.5 ? '#FF4757' : '#FFD93D',
    }));

    const speedLines = Array.from({ length: 20 }, () => ({
      x: cssWidth + Math.random() * 200,
      y: Math.random() * cssHeight,
      length: Math.random() * 100 + 50,
      speed: Math.random() * 10 + 5,
      opacity: Math.random() * 0.3 + 0.1,
    }));

    let animR = true;
    
    const completeAnimation = () => {
      if (animationState.hasCompleted) return;
      animationState.hasCompleted = true;
      animationState.isAnimationRunning = false;
      animR = false;
      if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
      onCompleteRef.current();
    };

    const handleSkip = () => {
      const elapsedTime = Date.now() - animationState.startTime;
      if (elapsedTime >= animationState.minAnimationTime) {
        completeAnimation();
      }
    };
    
    canvas.addEventListener('click', handleSkip);
    window.addEventListener('keydown', handleSkip);
    window.addEventListener('touchstart', handleSkip);

    const anim = (timestamp) => {
      if (!animR) return;

      carX += carS;

      if (carX >= cssWidth + carW * 1.5) {
        const elapsedTime = Date.now() - animationState.startTime;
        if (elapsedTime >= animationState.minAnimationTime) {
          completeAnimation();
          return;
        }
      }
      
      // Drawing logic remains the same
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      particles.forEach(p => {
          p.x += p.speedX; p.y += p.speedY;
          if (p.x < 0) p.x = cssWidth; if (p.x > cssWidth) p.x = 0;
          if (p.y < 0) p.y = cssHeight; if (p.y > cssHeight) p.y = 0;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
      });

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
        ctx.beginPath(); ctx.moveTo(line.x, line.y); ctx.lineTo(line.x + line.length, line.y); ctx.stroke();
        ctx.restore();
      });

      const rY = cssHeight * 0.65, rH = cssHeight * 0.15;
      const roadGrad = ctx.createLinearGradient(0, rY, 0, rY + rH);
      roadGrad.addColorStop(0, '#2D2D2D'); roadGrad.addColorStop(0.5, '#404040'); roadGrad.addColorStop(1, '#2D2D2D');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, rY, cssWidth, rH);
      
      ctx.beginPath();
      ctx.setLineDash([cssWidth * 0.03, cssWidth * 0.02]);
      ctx.moveTo(0, rY + rH / 2);
      ctx.lineTo(cssWidth, rY + rH / 2);
      ctx.strokeStyle = '#FFD93D';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.setLineDash([]);
      
      ctx.save();
      ctx.shadowColor = '#FF4757';
      ctx.shadowBlur = 30;
      // Simplified draw call for car
      ctx.fillStyle = '#FF0000';
      ctx.fillRect(carX, rY - carH * 0.7, carW, carH);
      ctx.restore();

      if (carX > cssWidth * 0.5) {
          const gTitO = Math.min(1, (carX - cssWidth * 0.5) / (cssWidth * 0.2));
          ctx.save(); 
          ctx.globalAlpha = gTitO;
          ctx.font = `700 ${Math.min(120, cssWidth / 8)}px Bungee, cursive`; 
          ctx.textAlign = 'center'; 
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowColor = "#FF4757"; 
          ctx.shadowBlur = 20; 
          ctx.fillText('CAR', cssWidth/2, cssHeight * 0.35); 
          ctx.fillText('DESTROYER', cssWidth/2, cssHeight * 0.45); 
          ctx.restore();
      }

      animationFrameIdRef.current = requestAnimationFrame(anim);
    };

    animationFrameIdRef.current = requestAnimationFrame(anim);

    return () => {
      animR = false;
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      canvas.removeEventListener('click', handleSkip);
      window.removeEventListener('keydown', handleSkip);
      window.removeEventListener('touchstart', handleSkip);
    };
  }, []);

  return (
    <div className="w-full h-screen bg-black flex items-center justify-center cursor-pointer relative overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full"></canvas>
    </div>
  );
};

export default IntroAnimation;