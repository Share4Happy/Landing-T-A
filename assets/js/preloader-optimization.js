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
            this.minShowTime = 500; // Minimum time to show preloader (avoid flashing)
            this.maxShowTime = 3000; // Maximum time before force hide
            this.startTime = Date.now();
            this.criticalResourcesLoaded = false;
            this.init();
        }

        init() {
            if (!this.preloader) return;

            // Set initial state
            this.preloader.style.transition = 'opacity 0.3s ease-out';
            
            // Monitor critical resources
            this.monitorCriticalResources();
            
            // Set maximum timeout
            setTimeout(() => {
                if (!this.criticalResourcesLoaded) {
                    console.warn('Preloader: Force hiding after max time');
                    this.hidePreloader();
                }
            }, this.maxShowTime);

            // Monitor page performance
            this.monitorPerformance();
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
            const checkInterval = setInterval(() => {
                loadedCount = 0;
                criticalResources.forEach(resource => {
                    if (this.isResourceLoaded(resource)) {
                        loadedCount++;
                    }
                });

                if (loadedCount === totalCount) {
                    clearInterval(checkInterval);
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
                    return script.readyState === 'complete' || script.readyState === 'loaded';
                }
            }

            return false;
        }

        onCriticalResourcesLoaded() {
            this.criticalResourcesLoaded = true;
            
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
            if (!this.preloader) return;

            // Fade out
            this.preloader.style.opacity = '0';
            
            // Remove from DOM after animation
            setTimeout(() => {
                if (this.preloader && this.preloader.parentNode) {
                    this.preloader.parentNode.removeChild(this.preloader);
                }
                
                // Trigger custom event for other scripts
                document.dispatchEvent(new CustomEvent('preloaderHidden'));
                
                // Log performance
                const totalTime = Date.now() - this.startTime;
                console.log(`Preloader hidden after ${totalTime}ms`);
                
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

    // Enhanced preloader CSS for better performance
    const preloaderCSS = `
        <style>
        .preloader {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 99999;
            background-color: #fff;
            display: flex;
            align-items: center;
            justify-content: center;
            will-change: opacity;
            backface-visibility: hidden;
        }
        
        .preloader .loader {
            transform: translateZ(0); /* Hardware acceleration */
        }
        
        .ytp-spinner {
            animation: spin 1s linear infinite;
            will-change: transform;
        }
        
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        
        /* Optimize spinner for better performance */
        .ytp-spinner-container,
        .ytp-spinner-rotator,
        .ytp-spinner-left,
        .ytp-spinner-right {
            transform: translateZ(0);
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




