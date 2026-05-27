/**
 * DOM Manipulation Optimization
 * - Batch DOM operations
 * - Reduce reflows and repaints
 * - Efficient element caching
 */

(function() {
    'use strict';

    class DOMOptimizer {
        constructor() {
            this.elementCache = new Map();
            this.pendingOperations = [];
            this.isProcessing = false;
            this.init();
        }

        init() {
            // Pre-cache frequently used elements
            this.cacheCommonElements();
            
            // Set up batch processing
            this.setupBatchProcessing();
        }

        cacheCommonElements() {
            const commonSelectors = [
                '.header_navbar',
                '.back-to-top', 
                '.preloader',
                '.page-scroll',
                '#nav',
                '#nav-2',
                '.navbar-nav',
                '.navbar-toggler',
                '.navbar-collapse'
            ];

            commonSelectors.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                this.elementCache.set(selector, elements.length === 1 ? elements[0] : elements);
            });
        }

        // Get cached element or query and cache it
        getElement(selector) {
            if (this.elementCache.has(selector)) {
                return this.elementCache.get(selector);
            }

            const elements = document.querySelectorAll(selector);
            const result = elements.length === 1 ? elements[0] : elements;
            this.elementCache.set(selector, result);
            return result;
        }

        // Batch DOM operations to reduce reflows
        batchOperation(operation) {
            this.pendingOperations.push(operation);
            
            if (!this.isProcessing) {
                this.isProcessing = true;
                requestAnimationFrame(() => this.processBatch());
            }
        }

        processBatch() {
            // Group operations by type to minimize reflows
            const reads = [];
            const writes = [];

            this.pendingOperations.forEach(op => {
                if (op.type === 'read') {
                    reads.push(op);
                } else {
                    writes.push(op);
                }
            });

            // Process all reads first
            reads.forEach(op => op.execute());
            
            // Then process all writes
            writes.forEach(op => op.execute());

            // Clear pending operations
            this.pendingOperations = [];
            this.isProcessing = false;
        }

        // Optimized class manipulation
        optimizeClassOperations(element, operations) {
            if (!element || !operations.length) return;

            const classesToAdd = [];
            const classesToRemove = [];

            operations.forEach(op => {
                if (op.action === 'add') {
                    classesToAdd.push(...op.classes);
                } else if (op.action === 'remove') {
                    classesToRemove.push(...op.classes);
                }
            });

            // Batch class operations
            if (classesToRemove.length) {
                element.classList.remove(...classesToRemove);
            }
            if (classesToAdd.length) {
                element.classList.add(...classesToAdd);
            }
        }

        // Optimized style manipulation
        optimizeStyleOperations(element, styles) {
            if (!element || !styles) return;

            // Use cssText for multiple style changes
            const currentStyle = element.style.cssText;
            const newStyles = Object.entries(styles)
                .map(([prop, value]) => `${prop}: ${value}`)
                .join('; ');
            
            element.style.cssText = currentStyle + '; ' + newStyles;
        }

        // Fragment-based DOM insertion
        createDocumentFragment(htmlString) {
            const template = document.createElement('template');
            template.innerHTML = htmlString.trim();
            return document.importNode(template.content, true);
        }

        // Optimized innerHTML replacement
        replaceContent(element, content) {
            if (!element) return;

            // Use DocumentFragment for better performance
            if (typeof content === 'string') {
                const fragment = this.createDocumentFragment(content);
                element.innerHTML = '';
                element.appendChild(fragment);
            } else {
                element.innerHTML = '';
                element.appendChild(content);
            }
        }

        // Measure performance impact
        measureOperation(name, operation) {
            const start = performance.now();
            const result = operation();
            const end = performance.now();
            
            if (end - start > 16) { // More than one frame
                console.warn(`Slow DOM operation "${name}": ${(end - start).toFixed(2)}ms`);
            }
            
            return result;
        }
    }

    // Enhanced jQuery optimizations
    class jQueryOptimizer {
        constructor() {
            this.cachedSelectors = new Map();
            this.init();
        }

        init() {
            if (typeof $ !== 'undefined') {
                this.optimizeCommonPatterns();
            }
        }

        optimizeCommonPatterns() {
            // Cache frequently used jQuery objects
            const commonSelectors = [
                '.navbar-nav a',
                '.navbar-toggler',
                '.navbar-collapse',
                '.back-to-top',
                '.page-scroll'
            ];

            commonSelectors.forEach(selector => {
                this.cachedSelectors.set(selector, $(selector));
            });
        }

        getCached(selector) {
            if (this.cachedSelectors.has(selector)) {
                return this.cachedSelectors.get(selector);
            }
            
            const $element = $(selector);
            this.cachedSelectors.set(selector, $element);
            return $element;
        }

        // Optimized event delegation
        setupEventDelegation() {
            // Use event delegation for dynamic content
            $(document).on('click', '.navbar-nav a', function() {
                $('.navbar-collapse').removeClass('show');
            });

            $(document).on('click', '.navbar-toggler', function() {
                $(this).toggleClass('active');
            });

            // Optimized back to top
            $(document).on('click', '.back-to-top', function(e) {
                e.preventDefault();
                $('html, body').animate({ scrollTop: 0 }, 1500);
            });
        }
    }

    // Content loading optimization
    class ContentLoadOptimizer {
        constructor() {
            this.loadQueue = [];
            this.isLoading = false;
            this.maxConcurrent = 3;
            this.currentLoading = 0;
        }

        queueContentLoad(loadFunction) {
            this.loadQueue.push(loadFunction);
            this.processQueue();
        }

        async processQueue() {
            if (this.isLoading || this.loadQueue.length === 0) return;
            
            this.isLoading = true;
            
            while (this.loadQueue.length > 0 && this.currentLoading < this.maxConcurrent) {
                const loadFunction = this.loadQueue.shift();
                this.currentLoading++;
                
                try {
                    await loadFunction();
                } catch (error) {
                    console.error('Content load error:', error);
                } finally {
                    this.currentLoading--;
                }
            }
            
            this.isLoading = false;
            
            // Process remaining queue
            if (this.loadQueue.length > 0) {
                setTimeout(() => this.processQueue(), 100);
            }
        }
    }

    // Initialize optimizers
    let domOptimizer;
    let jqueryOptimizer;
    let contentOptimizer;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            domOptimizer = new DOMOptimizer();
            jqueryOptimizer = new jQueryOptimizer();
            contentOptimizer = new ContentLoadOptimizer();
        });
    } else {
        domOptimizer = new DOMOptimizer();
        jqueryOptimizer = new jQueryOptimizer();
        contentOptimizer = new ContentLoadOptimizer();
    }

    // Export utilities for other scripts
    window.DOMOptimizer = {
        getElement: (selector) => domOptimizer ? domOptimizer.getElement(selector) : document.querySelector(selector),
        batchOperation: (operation) => domOptimizer ? domOptimizer.batchOperation(operation) : operation.execute(),
        replaceContent: (element, content) => domOptimizer ? domOptimizer.replaceContent(element, content) : (element.innerHTML = content),
        measureOperation: (name, operation) => domOptimizer ? domOptimizer.measureOperation(name, operation) : operation(),
        queueContentLoad: (loadFunction) => contentOptimizer ? contentOptimizer.queueContentLoad(loadFunction) : loadFunction(),
        getCachedJQuery: (selector) => jqueryOptimizer ? jqueryOptimizer.getCached(selector) : $(selector)
    };

    // Performance monitoring
    if ('PerformanceObserver' in window) {
        try {
            const observer = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach(entry => {
                    if (entry.entryType === 'measure' && entry.duration > 16) {
                        console.warn(`Long task detected: ${entry.name} took ${entry.duration.toFixed(2)}ms`);
                    }
                });
            });
            
            observer.observe({ entryTypes: ['measure', 'navigation'] });
        } catch (e) {
            console.warn('Performance Observer not fully supported');
        }
    }

})();




