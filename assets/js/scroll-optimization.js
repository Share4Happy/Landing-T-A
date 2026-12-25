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
        let inThrottle = false;
        let lastArgs = null;
        let lastContext = null;

        const runTrailing = () => {
            if (lastArgs !== null) {
                const argsToRun = lastArgs;
                const ctxToRun = lastContext;
                lastArgs = null;
                lastContext = null;
                func.apply(ctxToRun, argsToRun);
                setTimeout(runTrailing, limit);
            } else {
                inThrottle = false;
            }
        };

        return function executedFunction(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(runTrailing, limit);
            } else {
                lastArgs = args;
                lastContext = this;
            }
        };
    }

    // Optimized Scroll Handler
    class ScrollOptimizer {
        constructor() {
            this.scrollHandlers = new Map();
            this.resizeHandlers = new Map();
            this.sectionTargets = [];
            this.isScrolling = false;
            this.rafPending = false;
            this.scrollDirection = 'down';
            this.lastScrollTop = 0;
            this.init();
        }

        init() {
            // Cache DOM elements and section positions
            this.cacheElements();
            this.refreshSectionCache();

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

        refreshSectionCache() {
            this.elements.scrollLinks = document.querySelectorAll('.page-scroll');
            this.sectionTargets = [];

            this.elements.scrollLinks.forEach(link => {
                if (!link.hash || link.hash === '#' || link.pathname !== location.pathname) return;

                try {
                    const target = document.querySelector(link.hash);
                    if (!target) return;

                    const top = target.offsetTop - 73;
                    this.sectionTargets.push({
                        link,
                        top,
                        bottom: top + target.offsetHeight
                    });
                } catch (error) {
                    // Ignore invalid selectors
                }
            });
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

            // Coalesce DOM updates into a single animation frame
            if (!this.rafPending) {
                this.rafPending = true;
                requestAnimationFrame(() => {
                    this.rafPending = false;
                    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop;
                    this.updateNavbar(currentScrollTop);
                    this.updateBackToTop(currentScrollTop);
                    this.updateActiveSection(currentScrollTop);
                });
            }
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
            this.elements.backToTop.classList.toggle('show', shouldShow);
            this.elements.backToTop.style.opacity = shouldShow ? '1' : '0';
            this.elements.backToTop.style.visibility = shouldShow ? 'visible' : 'hidden';
        }

        updateActiveSection(scrollTop) {
            if (!this.sectionTargets.length) return;

            let activeLink = null;
            for (let i = 0; i < this.sectionTargets.length; i++) {
                const section = this.sectionTargets[i];
                if (scrollTop >= section.top && scrollTop < section.bottom) {
                    activeLink = section.link;
                    break;
                }
            }

            if (!activeLink) return;

            this.elements.scrollLinks.forEach(link => {
                if (link.parentElement) {
                    link.parentElement.classList.toggle('active', link === activeLink);
                }
            });
        }

        handleResize() {
            // Cache new dimensions
            this.windowWidth = window.innerWidth;
            this.windowHeight = window.innerHeight;

            // Refresh cached section offsets after viewport changes
            this.refreshSectionCache();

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
            // Refresh section offsets lazily when layout has settled if needed
            if (this.sectionTargets.length === 0 && this.elements.scrollLinks.length > 0) {
                this.refreshSectionCache();
            }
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

    // Initialize optimization
    let scrollOptimizer;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            scrollOptimizer = new ScrollOptimizer();
        });
    } else {
        scrollOptimizer = new ScrollOptimizer();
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
        refresh: () => {
            if (scrollOptimizer) {
                scrollOptimizer.refreshSectionCache();
            }
        },
        debounce,
        throttle
    };

})();




