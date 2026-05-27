/**
 * Image Optimization System
 * - Lazy Loading
 * - WebP Support Detection
 * - Responsive Images
 */

(function() {
    'use strict';

    // WebP Support Detection
    function supportsWebP() {
        return new Promise(resolve => {
            const webP = new Image();
            webP.onload = webP.onerror = () => resolve(webP.height === 2);
            webP.src = 'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA';
        });
    }

    // Lazy Loading Implementation
    class LazyLoader {
        constructor() {
            this.images = [];
            this.imageObserver = null;
            this.supportsWebP = false;
            this.init();
        }

        async init() {
            this.supportsWebP = await supportsWebP();
            this.setupIntersectionObserver();
            this.findImages();
        }

        setupIntersectionObserver() {
            if ('IntersectionObserver' in window) {
                this.imageObserver = new IntersectionObserver((entries, observer) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            this.loadImage(entry.target);
                            observer.unobserve(entry.target);
                        }
                    });
                }, {
                    rootMargin: '50px 0px',
                    threshold: 0.01
                });
            }
        }

        findImages() {
            // Find all images that need lazy loading
            const lazyImages = document.querySelectorAll('img[data-src], img[data-lazy]');
            lazyImages.forEach(img => this.observeImage(img));

            // Also handle dynamically loaded images
            this.setupMutationObserver();
        }

        observeImage(img) {
            if (this.imageObserver) {
                this.imageObserver.observe(img);
            } else {
                // Fallback for browsers without IntersectionObserver
                this.loadImage(img);
            }
        }

        loadImage(img) {
            const src = img.dataset.src || img.dataset.lazy;
            if (!src) return;

            // Create new image to preload
            const imageLoader = new Image();
            
            imageLoader.onload = () => {
                img.src = src;
                img.classList.remove('lazy-loading');
                img.classList.add('lazy-loaded');
                
                // Remove data attributes
                delete img.dataset.src;
                delete img.dataset.lazy;
            };

            imageLoader.onerror = () => {
                img.classList.add('lazy-error');
            };

            // Add loading class
            img.classList.add('lazy-loading');
            
            // Start loading
            imageLoader.src = src;
        }

        setupMutationObserver() {
            if ('MutationObserver' in window) {
                const mutationObserver = new MutationObserver(mutations => {
                    mutations.forEach(mutation => {
                        mutation.addedNodes.forEach(node => {
                            if (node.nodeType === 1) { // Element node
                                const lazyImages = node.querySelectorAll ? 
                                    node.querySelectorAll('img[data-src], img[data-lazy]') : [];
                                lazyImages.forEach(img => this.observeImage(img));
                                
                                // Check if the node itself is a lazy image
                                if (node.tagName === 'IMG' && (node.dataset.src || node.dataset.lazy)) {
                                    this.observeImage(node);
                                }
                            }
                        });
                    });
                });

                mutationObserver.observe(document.body, {
                    childList: true,
                    subtree: true
                });
            }
        }
    }

    // Image Dimension Helper
    function addImageDimensions() {
        const imageDimensions = {
            'about.png': { width: 500, height: 400 },
            'author-1.jpg': { width: 100, height: 100 },
            'author-2.jpg': { width: 100, height: 100 },
            'author-3.jpg': { width: 100, height: 100 },
            'header_app.png': { width: 400, height: 600 },
            'logo.png': { width: 120, height: 40 },
            'logo-2.png': { width: 120, height: 40 }
        };

        document.querySelectorAll('img').forEach(img => {
            const src = img.src || img.dataset.src || img.dataset.lazy;
            if (src) {
                const filename = src.split('/').pop();
                if (imageDimensions[filename]) {
                    const dims = imageDimensions[filename];
                    if (!img.width) img.width = dims.width;
                    if (!img.height) img.height = dims.height;
                }
            }
        });
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            new LazyLoader();
            addImageDimensions();
        });
    } else {
        new LazyLoader();
        addImageDimensions();
    }

    // CSS for lazy loading states
    const lazyLoadingCSS = `
        <style>
        .lazy-loading {
            background: #f0f0f0 url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f0f0f0"/><text x="50" y="50" font-family="Arial" font-size="14" text-anchor="middle" dy=".3em" fill="%23999">Loading...</text></svg>') center/cover;
            min-height: 100px;
            transition: opacity 0.3s ease;
        }
        
        .lazy-loaded {
            animation: fadeIn 0.3s ease;
        }
        
        .lazy-error {
            background: #f8f8f8 url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f8f8f8"/><text x="50" y="50" font-family="Arial" font-size="12" text-anchor="middle" dy=".3em" fill="%23999">Image Error</text></svg>') center/cover;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        /* Responsive images */
        img {
            height: auto;
            max-width: 100%;
        }
        
        /* Prevent layout shift */
        img[width][height] {
            height: auto;
        }
        </style>
    `;
    
    document.head.insertAdjacentHTML('beforeend', lazyLoadingCSS);

})();




