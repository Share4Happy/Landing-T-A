/**
 * Scroll & Resize Events Optimization
 * - Debounce/Throttle implementation
 * - Performance monitoring
 * - Reduced DOM queries
 */

(function() {
    'use strict';

    // Utility functions for debounce and throttle
    function debounce(func, wait, immediate) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                timeout = null;
                if (!immediate) func.apply(this, args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func.apply(this, args);
        };
    }

    function throttle(func, limit) {
        let inThrottle;
        return function executedFunction(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // Optimized Scroll Handler
    class ScrollOptimizer {
        constructor() {
            this.scrollHandlers = new Map();
            this.resizeHandlers = new Map();
            this.isScrolling = false;
            this.scrollDirection = 'down';
            this.lastScrollTop = 0;
            this.init();
        }

        init() {
            // Cache DOM elements
            this.cacheElements();
            
            // Set up optimized event listeners
            this.setupScrollListener();
            this.setupResizeListener();
            
            // Initial calls
            this.handleScroll();
            this.handleResize();
        }

        cacheElements() {
            this.elements = {
                navbar: document.querySelector('.header_navbar'),
                backToTop: document.querySelector('.back-to-top'),
                scrollLinks: document.querySelectorAll('.page-scroll'),
                body: document.body,
                window: window
            };
        }

        setupScrollListener() {
            // Use passive listeners for better performance
            const optimizedScrollHandler = throttle(() => {
                this.handleScroll();
            }, 16); // ~60fps

            window.addEventListener('scroll', optimizedScrollHandler, { passive: true });

            // Debounced scroll end handler
            const scrollEndHandler = debounce(() => {
                this.isScrolling = false;
                this.onScrollEnd();
            }, 150);

            window.addEventListener('scroll', scrollEndHandler, { passive: true });
        }

        setupResizeListener() {
            const optimizedResizeHandler = debounce(() => {
                this.handleResize();
            }, 250);

            window.addEventListener('resize', optimizedResizeHandler, { passive: true });
        }

        handleScroll() {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            
            // Determine scroll direction
            this.scrollDirection = scrollTop > this.lastScrollTop ? 'down' : 'up';
            this.lastScrollTop = scrollTop;
            this.isScrolling = true;

            // Batch DOM operations
            requestAnimationFrame(() => {
                this.updateNavbar(scrollTop);
                this.updateBackToTop(scrollTop);
                this.updateActiveSection(scrollTop);
            });
        }

        updateNavbar(scrollTop) {
            if (!this.elements.navbar) return;

            const shouldBeSticky = scrollTop > 20;
            const isSticky = this.elements.navbar.classList.contains('sticky');

            if (shouldBeSticky && !isSticky) {
                this.elements.navbar.classList.add('sticky');
            } else if (!shouldBeSticky && isSticky) {
                this.elements.navbar.classList.remove('sticky');
            }
        }

        updateBackToTop(scrollTop) {
            if (!this.elements.backToTop) return;

            const shouldShow = scrollTop > 600;
            const isVisible = this.elements.backToTop.classList.contains('show');

            if (shouldShow && !isVisible) {
                this.elements.backToTop.style.opacity = '1';
                this.elements.backToTop.style.visibility = 'visible';
                this.elements.backToTop.classList.add('show');
            } else if (!shouldShow && isVisible) {
                this.elements.backToTop.style.opacity = '0';
                this.elements.backToTop.style.visibility = 'hidden';
                this.elements.backToTop.classList.remove('show');
            }
        }

        updateActiveSection(scrollTop) {
            if (!this.elements.scrollLinks.length) return;

            // Use a more efficient approach
            let activeFound = false;
            
            this.elements.scrollLinks.forEach(link => {
                if (activeFound) return;
                
                try {
                    const target = document.querySelector(link.hash);
                    if (!target) return;

                    const sectionTop = target.offsetTop - 73;
                    const sectionBottom = sectionTop + target.offsetHeight;

                    if (scrollTop >= sectionTop && scrollTop < sectionBottom) {
                        // Remove active from all
                        this.elements.scrollLinks.forEach(l => {
                            l.parentElement.classList.remove('active');
                        });
                        
                        // Add active to current
                        link.parentElement.classList.add('active');
                        activeFound = true;
                    }
                } catch (error) {
                    // Handle invalid selectors gracefully
                }
            });
        }

        handleResize() {
            // Cache new dimensions
            this.windowWidth = window.innerWidth;
            this.windowHeight = window.innerHeight;

            // Trigger resize-specific optimizations
            this.optimizeForViewport();
        }

        optimizeForViewport() {
            // Mobile optimizations
            if (this.windowWidth < 768) {
                document.body.classList.add('mobile-viewport');
            } else {
                document.body.classList.remove('mobile-viewport');
            }

            // Tablet optimizations
            if (this.windowWidth >= 768 && this.windowWidth < 1024) {
                document.body.classList.add('tablet-viewport');
            } else {
                document.body.classList.remove('tablet-viewport');
            }
        }

        onScrollEnd() {
            // Perform cleanup or final operations when scrolling stops
            console.log('Scroll ended');
        }

        // Public API for other scripts to register handlers
        addScrollHandler(name, handler, options = {}) {
            const { throttleMs = 16, debounceMs = 0 } = options;
            
            let optimizedHandler = handler;
            
            if (debounceMs > 0) {
                optimizedHandler = debounce(handler, debounceMs);
            } else if (throttleMs > 0) {
                optimizedHandler = throttle(handler, throttleMs);
            }

            this.scrollHandlers.set(name, optimizedHandler);
            window.addEventListener('scroll', optimizedHandler, { passive: true });
        }

        removeScrollHandler(name) {
            const handler = this.scrollHandlers.get(name);
            if (handler) {
                window.removeEventListener('scroll', handler);
                this.scrollHandlers.delete(name);
            }
        }
    }

    // Performance monitoring
    class ScrollPerformanceMonitor {
        constructor() {
            this.frameCount = 0;
            this.lastTime = performance.now();
            this.fps = 60;
            this.init();
        }

        init() {
            if (window.requestIdleCallback) {
                this.startMonitoring();
            }
        }

        startMonitoring() {
            const monitor = () => {
                this.frameCount++;
                const currentTime = performance.now();
                
                if (currentTime - this.lastTime >= 1000) {
                    this.fps = this.frameCount;
                    this.frameCount = 0;
                    this.lastTime = currentTime;
                    
                    // Warn if FPS drops significantly during scrolling
                    if (this.fps < 30) {
                        console.warn(`Low FPS detected during scroll: ${this.fps}`);
                    }
                }
                
                requestAnimationFrame(monitor);
            };
            
            requestAnimationFrame(monitor);
        }
    }

    // Initialize optimization
    let scrollOptimizer;
    let performanceMonitor;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            scrollOptimizer = new ScrollOptimizer();
            performanceMonitor = new ScrollPerformanceMonitor();
        });
    } else {
        scrollOptimizer = new ScrollOptimizer();
        performanceMonitor = new ScrollPerformanceMonitor();
    }

    // Export for other scripts
    window.ScrollOptimizer = {
        addHandler: (name, handler, options) => {
            if (scrollOptimizer) {
                scrollOptimizer.addScrollHandler(name, handler, options);
            }
        },
        removeHandler: (name) => {
            if (scrollOptimizer) {
                scrollOptimizer.removeScrollHandler(name);
            }
        },
        debounce,
        throttle
    };

})();




