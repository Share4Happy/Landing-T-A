/**
 * Optimized Preloader System
 * - Only shows when necessary
 * - Fast disappearance
 * - Performance monitoring
 */

(function() {
    'use strict';

    class OptimizedPreloader {
        constructor() {
            this.preloader = document.querySelector('.preloader');
            this.minShowTime = 150; // Minimum time to show preloader (avoid flashing)
            this.maxShowTime = 3000; // Maximum time before force hide
            this.startTime = Date.now();
            this.criticalResourcesLoaded = false;
            this.isHidden = false;
            this.checkInterval = null;
            this.maxTimeout = null;
            this.init();
        }

        init() {
            if (!this.preloader) return;

            // Set initial state
            this.preloader.style.transition = 'opacity 0.3s ease-out';

            // Monitor critical resources
            this.monitorCriticalResources();

            // Set maximum timeout
            this.maxTimeout = setTimeout(() => {
                if (!this.criticalResourcesLoaded) {
                    this.clearTimers();
                    this.hidePreloader();
                }
            }, this.maxShowTime);

            // Monitor page performance
            this.monitorPerformance();
        }

        clearTimers() {
            if (this.checkInterval) {
                clearInterval(this.checkInterval);
                this.checkInterval = null;
            }
            if (this.maxTimeout) {
                clearTimeout(this.maxTimeout);
                this.maxTimeout = null;
            }
        }

        monitorCriticalResources() {
            const criticalResources = [
                'assets/css/bootstrap.4.5.2.min.css',
                'assets/css/style.css',
                'assets/js/vendor/jquery-1.12.4.min.js'
            ];

            let loadedCount = 0;
            const totalCount = criticalResources.length;

            // Check if resources are already loaded
            criticalResources.forEach(resource => {
                if (this.isResourceLoaded(resource)) {
                    loadedCount++;
                }
            });

            // If all critical resources are loaded, hide immediately
            if (loadedCount === totalCount) {
                this.onCriticalResourcesLoaded();
                return;
            }

            // Monitor resource loading
            this.checkInterval = setInterval(() => {
                loadedCount = 0;
                criticalResources.forEach(resource => {
                    if (this.isResourceLoaded(resource)) {
                        loadedCount++;
                    }
                });

                if (loadedCount === totalCount || document.readyState === 'complete') {
                    this.onCriticalResourcesLoaded();
                }
            }, 100);
        }

        isResourceLoaded(resourceUrl) {
            // Check CSS
            const stylesheets = Array.from(document.styleSheets);
            for (let sheet of stylesheets) {
                try {
                    if (sheet.href && sheet.href.includes(resourceUrl)) {
                        return sheet.cssRules && sheet.cssRules.length > 0;
                    }
                } catch (e) {
                    // Cross-origin stylesheets might throw errors
                    if (sheet.href && sheet.href.includes(resourceUrl)) {
                        return true; // Assume loaded if we can't check
                    }
                }
            }

            // Check JS
            const scripts = Array.from(document.scripts);
            for (let script of scripts) {
                if (script.src && script.src.includes(resourceUrl)) {
                    return document.readyState === 'complete' ||
                        script.readyState === 'complete' ||
                        script.readyState === 'loaded';
                }
            }

            return false;
        }

        onCriticalResourcesLoaded() {
            if (this.criticalResourcesLoaded) return;
            this.criticalResourcesLoaded = true;
            this.clearTimers();

            const elapsedTime = Date.now() - this.startTime;

            if (elapsedTime < this.minShowTime) {
                // Wait for minimum show time to avoid flashing
                setTimeout(() => {
                    this.hidePreloader();
                }, this.minShowTime - elapsedTime);
            } else {
                this.hidePreloader();
            }
        }

        hidePreloader() {
            if (!this.preloader || this.isHidden) return;
            this.isHidden = true;
            this.clearTimers();

            // Fade out
            this.preloader.style.opacity = '0';

            // Remove from DOM after animation
            setTimeout(() => {
                if (this.preloader && this.preloader.parentNode) {
                    this.preloader.parentNode.removeChild(this.preloader);
                }

                // Trigger custom event for other scripts
                document.dispatchEvent(new CustomEvent('preloaderHidden'));
            }, 300);
        }

        monitorPerformance() {
            // Use Performance Observer if available
            if ('PerformanceObserver' in window) {
                try {
                    const observer = new PerformanceObserver((list) => {
                        const entries = list.getEntries();
                        entries.forEach(entry => {
                            if (entry.entryType === 'navigation') {
                                // DOM Content Loaded
                                if (entry.domContentLoadedEventEnd > 0) {
                                    const dclTime = entry.domContentLoadedEventEnd - entry.domContentLoadedEventStart;
                                    if (dclTime > 2000) { // If DCL takes too long
                                        console.warn('Slow DOM Content Loaded detected');
                                    }
                                }
                            }
                        });
                    });
                    
                    observer.observe({ entryTypes: ['navigation'] });
                } catch (e) {
                    console.warn('Performance Observer not supported');
                }
            }

            // Fallback: Monitor DOM ready state
            if (document.readyState === 'complete') {
                this.onCriticalResourcesLoaded();
            } else {
                document.addEventListener('readystatechange', () => {
                    if (document.readyState === 'complete') {
                        this.onCriticalResourcesLoaded();
                    }
                });
            }
        }
    }

    // Non-conflicting compositing hint (layout/spinner defined in assets/css/style.css)
    const preloaderCSS = `
        <style>
        .preloader {
            will-change: opacity;
            backface-visibility: hidden;
        }
        </style>
    `;

    // Add optimized CSS
    document.head.insertAdjacentHTML('beforeend', preloaderCSS);

    // Initialize preloader optimization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            new OptimizedPreloader();
        });
    } else {
        new OptimizedPreloader();
    }

})();




