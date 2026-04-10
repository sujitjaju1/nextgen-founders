import { useRef, useEffect, useState, useCallback } from 'react';
import { gsap } from 'gsap';

/**
 * ==========================================
 * CONFIGURATIONS & CONSTANTS
 * ==========================================
 */
const DEFAULT_PARTICLE_COUNT = 15;
const DEFAULT_SPOTLIGHT_RADIUS = 350;
const MOBILE_BREAKPOINT = 768;

/**
 * ==========================================
 * UTILITY FUNCTIONS (HEX/RGB/MATH)
 * ==========================================
 */

// Helper to ensure colors are in 0,0,0 format for RGBA strings
const formatToRgbNumbers = (color) => {
  if (!color) return "124, 58, 237"; // Default Purple
  
  // If already in rgb/rgba format, extract numbers
  if (color.includes('rgb')) {
    const matches = color.match(/\d+/g);
    return matches ? matches.slice(0, 3).join(', ') : "124, 58, 237";
  }
  
  // If in Hex format, convert to RGB numbers
  if (color.startsWith('#')) {
    let hex = color.replace('#', '');
    if (hex.length === 3) {
      hex = hex.split('').map(s => s + s).join('');
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  
  return color; 
};

/**
 * Creates a raw DOM element for particles to be managed by GSAP
 */
const createParticleElement = (x, y, color) => {
  const el = document.createElement('div');
  el.className = 'magic-particle';
  el.style.cssText = `
    position: absolute;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: rgba(${color}, 1);
    box-shadow: 0 0 10px rgba(${color}, 0.8), 0 0 20px rgba(${color}, 0.4);
    pointer-events: none;
    z-index: 50;
    left: ${x}px;
    top: ${y}px;
    opacity: 0;
  `;
  return el;
};

/**
 * Calculates proximity and fade distances for the global spotlight logic
 */
const calculateSpotlightValues = (radius) => {
  return {
    proximity: radius * 0.4,
    fadeDistance: radius * 0.85
  };
};

/**
 * Manually updates CSS variables on a specific card element for hover effects
 */
const updateCardGlowProperties = (card, mouseX, mouseY, glow, radius) => {
  const rect = card.getBoundingClientRect();
  const relativeX = ((mouseX - rect.left) / rect.width) * 100;
  const relativeY = ((mouseY - rect.top) / rect.height) * 100;

  card.style.setProperty('--glow-x', `${relativeX}%`);
  card.style.setProperty('--glow-y', `${relativeY}%`);
  card.style.setProperty('--glow-intensity', glow.toString());
  card.style.setProperty('--glow-radius', `${radius}px`);
};

/**
 * ==========================================
 * PARTICLE CARD COMPONENT
 * ==========================================
 */
const ParticleCard = ({
  children,
  className = '',
  disableAnimations = false,
  style,
  particleCount = DEFAULT_PARTICLE_COUNT,
  glowColor,
  enableTilt = true,
  clickEffect = true,
  enableMagnetism = true
}) => {
  const cardRef = useRef(null);
  const particlesRef = useRef([]);
  const timeoutsRef = useRef([]);
  const isHoveredRef = useRef(false);
  const memoizedParticles = useRef([]);
  const particlesInitialized = useRef(false);
  const magnetismAnimationRef = useRef(null);

  /**
   * Initializes particle templates once the card dimensions are available
   */
  const initializeParticles = useCallback(() => {
    if (particlesInitialized.current || !cardRef.current) return;

    const { width, height } = cardRef.current.getBoundingClientRect();
    memoizedParticles.current = Array.from({ length: particleCount }, () =>
      createParticleElement(Math.random() * width, Math.random() * height, glowColor)
    );
    particlesInitialized.current = true;
  }, [particleCount, glowColor]);

  /**
   * Cleans up all active particles and animations
   */
  const clearAllParticles = useCallback(() => {
    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
    if (magnetismAnimationRef.current) magnetismAnimationRef.current.kill();

    particlesRef.current.forEach(particle => {
      gsap.to(particle, {
        scale: 0,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.in',
        onComplete: () => {
          if (particle.parentNode) particle.parentNode.removeChild(particle);
        }
      });
    });
    particlesRef.current = [];
  }, []);

  /**
   * Triggers the entry and continuous animation of particles
   */
  const animateParticles = useCallback(() => {
    if (!cardRef.current || !isHoveredRef.current) return;

    if (!particlesInitialized.current) {
      initializeParticles();
    }

    memoizedParticles.current.forEach((particle, index) => {
      const timeoutId = setTimeout(() => {
        if (!isHoveredRef.current || !cardRef.current) return;

        const clone = particle.cloneNode(true);
        cardRef.current.appendChild(clone);
        particlesRef.current.push(clone);

        // Entry Animation
        gsap.fromTo(clone, 
          { scale: 0, opacity: 0 }, 
          { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(2)' }
        );

        // Continuous Floating Motion
        gsap.to(clone, {
          x: (Math.random() - 0.5) * 150,
          y: (Math.random() - 0.5) * 150,
          rotation: Math.random() * 360,
          duration: 4 + Math.random() * 4,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true
        });

        // Pulsing Opacity
        gsap.to(clone, {
          opacity: 0.1,
          duration: 1.5 + Math.random(),
          ease: 'power1.inOut',
          repeat: -1,
          yoyo: true
        });
      }, index * 150);

      timeoutsRef.current.push(timeoutId);
    });
  }, [initializeParticles]);

  /**
   * Mouse Event Listeners & GSAP Logic
   */
  useEffect(() => {
    if (disableAnimations || !cardRef.current) return;

    const element = cardRef.current;

    const handleMouseEnter = () => {
      isHoveredRef.current = true;
      animateParticles();
    };

    const handleMouseLeave = () => {
      isHoveredRef.current = false;
      clearAllParticles();

      // Reset card transform
      gsap.to(element, {
        rotateX: 0,
        rotateY: 0,
        x: 0,
        y: 0,
        duration: 0.8,
        ease: 'elastic.out(1.2, 0.4)'
      });
    };

    const handleMouseMove = e => {
      const rect = element.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      if (enableTilt) {
        const tiltX = ((y - centerY) / centerY) * -15; // Increased sensitivity
        const tiltY = ((x - centerX) / centerX) * 15;

        gsap.to(element, {
          rotateX: tiltX,
          rotateY: tiltY,
          duration: 0.3,
          ease: 'power2.out',
          transformPerspective: 1200
        });
      }

      if (enableMagnetism) {
        const magX = (x - centerX) * 0.2;
        const magY = (y - centerY) * 0.2;

        magnetismAnimationRef.current = gsap.to(element, {
          x: magX,
          y: magY,
          duration: 0.5,
          ease: 'power3.out'
        });
      }
    };

    const handleClick = e => {
      if (!clickEffect) return;

      const rect = element.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const maxDistance = Math.max(
        Math.hypot(x, y),
        Math.hypot(x - rect.width, y),
        Math.hypot(x, y - rect.height),
        Math.hypot(x - rect.width, y - rect.height)
      );

      const ripple = document.createElement('div');
      ripple.className = 'card-click-ripple';
      ripple.style.cssText = `
        position: absolute;
        width: ${maxDistance * 2.5}px;
        height: ${maxDistance * 2.5}px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(${glowColor}, 0.6) 0%, rgba(${glowColor}, 0) 75%);
        left: ${x - maxDistance * 1.25}px;
        top: ${y - maxDistance * 1.25}px;
        pointer-events: none;
        z-index: 1000;
        mix-blend-mode: plus-lighter;
      `;

      element.appendChild(ripple);

      gsap.fromTo(ripple,
        { scale: 0, opacity: 1 },
        {
          scale: 1,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          onComplete: () => ripple.remove()
        }
      );
    };

    element.addEventListener('mouseenter', handleMouseEnter);
    element.addEventListener('mouseleave', handleMouseLeave);
    element.addEventListener('mousemove', handleMouseMove);
    element.addEventListener('click', handleClick);

    return () => {
      isHoveredRef.current = false;
      element.removeEventListener('mouseenter', handleMouseEnter);
      element.removeEventListener('mouseleave', handleMouseLeave);
      element.removeEventListener('mousemove', handleMouseMove);
      element.removeEventListener('click', handleClick);
      clearAllParticles();
    };
  }, [animateParticles, clearAllParticles, disableAnimations, enableTilt, enableMagnetism, clickEffect, glowColor]);

  return (
    <div
      ref={cardRef}
      className={`particle-card-container ${className}`}
      style={{ ...style, position: 'relative' }}
    >
      {children}
    </div>
  );
};

/**
 * ==========================================
 * GLOBAL SPOTLIGHT COMPONENT
 * ==========================================
 */
const GlobalSpotlight = ({
  gridRef,
  disableAnimations = false,
  enabled = true,
  spotlightRadius = DEFAULT_SPOTLIGHT_RADIUS,
  glowColor
}) => {
  const spotlightRef = useRef(null);

  useEffect(() => {
    if (disableAnimations || !gridRef?.current || !enabled) return;

    const spotlight = document.createElement('div');
    spotlight.className = 'bento-global-spotlight';
    spotlight.style.cssText = `
      position: fixed;
      width: ${spotlightRadius * 2.5}px;
      height: ${spotlightRadius * 2.5}px;
      border-radius: 50%;
      pointer-events: none;
      background: radial-gradient(circle,
        rgba(${glowColor}, 0.2) 0%,
        rgba(${glowColor}, 0.08) 30%,
        rgba(${glowColor}, 0.01) 60%,
        transparent 80%
      );
      z-index: 9999;
      opacity: 0;
      transform: translate(-50%, -50%);
      mix-blend-mode: screen;
      filter: blur(30px);
    `;
    document.body.appendChild(spotlight);
    spotlightRef.current = spotlight;

    const handleMouseMove = e => {
      if (!spotlightRef.current || !gridRef.current) return;

      const section = gridRef.current.closest('.bento-section');
      const rect = section?.getBoundingClientRect();
      const mouseInside =
        rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;

      const cards = gridRef.current.querySelectorAll('.card');

      if (!mouseInside) {
        gsap.to(spotlightRef.current, { opacity: 0, duration: 0.5 });
        cards.forEach(card => card.style.setProperty('--glow-intensity', '0'));
        return;
      }

      const { proximity, fadeDistance } = calculateSpotlightValues(spotlightRadius);
      let minDistance = Infinity;

      cards.forEach(card => {
        const cardRect = card.getBoundingClientRect();
        const centerX = cardRect.left + cardRect.width / 2;
        const centerY = cardRect.top + cardRect.height / 2;
        const distance = Math.hypot(e.clientX - centerX, e.clientY - centerY) - Math.max(cardRect.width, cardRect.height) / 2;
        const effectiveDistance = Math.max(0, distance);

        minDistance = Math.min(minDistance, effectiveDistance);

        let glowIntensity = 0;
        if (effectiveDistance <= proximity) {
          glowIntensity = 1;
        } else if (effectiveDistance <= fadeDistance) {
          glowIntensity = (fadeDistance - effectiveDistance) / (fadeDistance - proximity);
        }

        updateCardGlowProperties(card, e.clientX, e.clientY, glowIntensity, spotlightRadius);
      });

      gsap.to(spotlightRef.current, {
        left: e.clientX,
        top: e.clientY,
        opacity: minDistance <= fadeDistance ? 1 : 0,
        duration: 0.2,
        ease: 'power1.out'
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (spotlightRef.current?.parentNode) {
        spotlightRef.current.parentNode.removeChild(spotlightRef.current);
      }
    };
  }, [gridRef, disableAnimations, enabled, spotlightRadius, glowColor]);

  return null;
};

/**
 * ==========================================
 * MAIN COMPONENT: MAGIC BENTO
 * ==========================================
 */
const MagicBento = ({
  cardData = [],
  textAutoHide = true,
  enableStars = true,
  enableSpotlight = true,
  enableBorderGlow = true,
  disableAnimations = false,
  spotlightRadius = DEFAULT_SPOTLIGHT_RADIUS,
  particleCount = DEFAULT_PARTICLE_COUNT,
  enableTilt = true,
  clickEffect = true,
  enableMagnetism = true,
  alignment = 'horizontal', // 'horizontal' for Grid, 'vertical' for Timeline
  renderCard, // Optional custom render prop
  cols = 4, 
}) => {
  const gridRef = useRef(null);
  const isMobile = useMobileDetection();
  const shouldDisableAnimations = disableAnimations || isMobile;

  const [colors, setColors] = useState({
    glow: '124, 58, 237',
    border: 'rgba(255, 255, 255, 0.1)',
    bgSecondary: '#060010',
    accent: '#7c3aed'
  });

  /**
   * Syncs theme variables from document root
   */
  useEffect(() => {
    const syncTheme = () => {
      const rootStyle = getComputedStyle(document.documentElement);
      const accentValue = rootStyle.getPropertyValue('--text-accent').trim() || '#7c3aed';
      
      setColors({
        glow: formatToRgbNumbers(accentValue),
        border: rootStyle.getPropertyValue('--border').trim() || 'rgba(255, 255, 255, 0.1)',
        bgSecondary: rootStyle.getPropertyValue('--background-secondary').trim() || '#060010',
        accent: accentValue
      });
    };

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    
    return () => observer.disconnect();
  }, []);

  /**
   * Layout Logic based on Alignment prop
   */
  const sectionClasses = alignment === 'vertical' 
    ? 'flex flex-col space-y-4 max-w-[600px]' 
    : `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${cols} gap-6 max-w-7xl`;

  return (
    <>
      <style>
        {`
          .bento-section {
            --glow-x: 50%;
            --glow-y: 50%;
            --glow-intensity: 0;
            --glow-radius: ${spotlightRadius}px;
            --glow-color: ${colors.glow};
            --card-bg: ${colors.bgSecondary};
            margin-left: auto;
            margin-right: auto;
          }

          .card {
            background: var(--card-bg);
            border: 1px solid ${colors.border};
            border-radius: 32px;
            position: relative;
            z-index: 10;
            transition: background 0.4s cubic-bezier(0.23, 1, 0.32, 1), border-color 0.4s ease;
            box-shadow: 0 10px 30px -15px rgba(0,0,0,0.5);
          }

          .card--border-glow::after {
            content: '';
            position: absolute;
            inset: -1.5px;
            padding: 2.5px;
            background: radial-gradient(
              var(--glow-radius) circle at var(--glow-x) var(--glow-y),
              rgba(var(--glow-color), calc(var(--glow-intensity) * 1)) 0%,
              rgba(var(--glow-color), calc(var(--glow-intensity) * 0.4)) 35%,
              transparent 70%
            );
            border-radius: inherit;
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: xor;
            mask-composite: exclude;
            pointer-events: none;
            z-index: 20;
            opacity: 1;
          }

          .card:hover {
             background: radial-gradient(
              circle at var(--glow-x) var(--glow-y),
              rgba(var(--glow-color), 0.12),
              transparent 80%
            ), var(--card-bg);
            border-color: rgba(var(--glow-color), 0.4);
          }

          .card-content-wrapper {
            position: relative;
            z-index: 30;
            height: 100%;
            display: flex;
            flex-direction: column;
          }

          .magic-particle {
             filter: blur(1px);
             will-change: transform, opacity;
          }

          .text-clamp-1 { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; }
          .text-clamp-2 { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

          /* Custom Scrollbar for Bento Areas if needed */
          .bento-section::-webkit-scrollbar { width: 4px; }
          .bento-section::-webkit-scrollbar-track { background: transparent; }
          .bento-section::-webkit-scrollbar-thumb { background: rgba(var(--glow-color), 0.2); border-radius: 10px; }
          
          @media (max-width: 640px) {
            .bento-section { grid-template-columns: 1fr !important; gap: 1rem; }
            .card { border-radius: 20px; }
          }
        `}
      </style>

      {enableSpotlight && (
        <GlobalSpotlight
          gridRef={gridRef}
          disableAnimations={shouldDisableAnimations}
          enabled={enableSpotlight}
          spotlightRadius={spotlightRadius}
          glowColor={colors.glow}
        />
      )}

      <div className={`bento-section p-4 ${sectionClasses}`} ref={gridRef}>
        {cardData.map((card, index) => {
          
          // Determine layout style for internal card content
          const isVerticalLayout = alignment === 'vertical';

          const cardProps = {
            key: index,
            className: `card group ${enableBorderGlow ? 'card--border-glow' : ''} ${isVerticalLayout ? 'min-h-[100px] p-6' : 'min-h-[220px] p-8'}`,
            disableAnimations: shouldDisableAnimations,
            particleCount,
            glowColor: colors.glow,
            enableTilt,
            clickEffect,
            enableMagnetism
          };

          // If a custom render function is provided, use it
          if (renderCard) {
            return (
              <ParticleCard {...cardProps}>
                <div className="card-content-wrapper">
                  {renderCard(card)}
                </div>
              </ParticleCard>
            );
          }

          // Default internal layout logic
          return (
            <ParticleCard {...cardProps}>
              <div className="card-content-wrapper">
                <div className={`card__header ${isVerticalLayout ? 'flex justify-between items-center' : 'mb-6'}`}>
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/5 bg-white/5 text-white/50 group-hover:text-white/80 transition-colors">
                    {card.label || 'Feature'}
                  </span>
                  {isVerticalLayout && card.time && (
                    <span className="text-[10px] font-medium opacity-30 italic">{card.time}</span>
                  )}
                </div>

                <div className={`card__main ${isVerticalLayout ? 'mt-2' : 'mt-auto'}`}>
                  <h3 className={`text-xl font-bold text-white mb-2 group-hover:text-[var(--text-accent)] transition-colors ${textAutoHide ? 'text-clamp-1' : ''}`}>
                    {card.title}
                  </h3>
                  <p className={`text-sm text-white/50 leading-relaxed group-hover:text-white/70 transition-colors ${textAutoHide ? 'text-clamp-2' : ''}`}>
                    {card.description}
                  </p>
                </div>
              </div>
            </ParticleCard>
          );
        })}
      </div>
    </>
  );
};

/**
 * Custom Hook for window resize monitoring
 */
const useMobileDetection = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  return isMobile;
};

export default MagicBento;