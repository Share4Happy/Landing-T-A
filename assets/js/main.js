$(function() {
    
    "use strict";
    
    //===== Preloader - Now handled by preloader-optimization.js
    // Removed old preloader logic for better performance
     
    //===== Section Menu Active - Now handled by scroll-optimization.js
    // Removed old scroll logic for better performance
    
    //===== Optimized navbar interactions with event delegation
    
    // Cache selectors for better performance
    const $navbarCollapse = $('.navbar-collapse');
    const $navbarToggler = $('.navbar-toggler');
    
    // Use event delegation for better performance
    $(document).on('click', '.navbar-nav a', function() {
        $navbarCollapse.removeClass('show');
        $navbarToggler.removeClass('active').attr('aria-expanded', 'false');
    });
    
    $navbarToggler.on('click', function() {
        const $toggler = $(this);
        $toggler.toggleClass('active');
        $toggler.attr('aria-expanded', $toggler.hasClass('active') ? 'true' : 'false');
    });

    $navbarCollapse.on('shown.bs.collapse', function() {
        $navbarToggler.addClass('active').attr('aria-expanded', 'true');
    });

    $navbarCollapse.on('hidden.bs.collapse', function() {
        $navbarToggler.removeClass('active').attr('aria-expanded', 'false');
    });
    
    
    //===== Optimized Magnific Popup with cached selectors
    
    // Cache selectors
    const $videoPopup = $('.video-popup');
    const $imagePopup = $('.image-popup');
    
    if ($videoPopup.length) {
        $videoPopup.magnificPopup({
            type: 'iframe',
            preloader: true,
            fixedContentPos: true
        });
    }
    
    if ($imagePopup.length) {
        $imagePopup.magnificPopup({
            type: 'image',
            gallery: {
                enabled: true,
                navigateByImgClick: true,
                preload: [0, 1]
            },
            image: {
                titleSrc: 'alt'
            }
        });
    }
    
    //===== Back to top
    
    //===== Optimized Slick sliders with cached selectors
    
    const $testimonialAuthor = $('.testimonial_author_active');
    const $testimonialContent = $('.testimonial_content_active');
    const hasVisibleTestimonial =
        $testimonialAuthor.length &&
        $testimonialContent.length &&
        !$testimonialAuthor.closest('[hidden]').length &&
        !$testimonialContent.closest('[hidden]').length;
    
    if (hasVisibleTestimonial) {
        $testimonialAuthor.slick({
            slidesToShow: 1,
            slidesToScroll: 1,
            arrows: false,
            dots: false,
            fade: true,
            asNavFor: '.testimonial_content_active',
            lazyLoad: 'ondemand'
        });
    
        $testimonialContent.slick({
            slidesToShow: 1,
            slidesToScroll: 1,
            asNavFor: '.testimonial_author_active',
            dots: false,
            arrows: true,
            pauseOnHover: false,
            prevArrow: '<span class="prev"><i class="lni lni-arrow-left"></i></span>',
            nextArrow: '<span class="next"><i class="lni lni-arrow-right"></i></span>',
            lazyLoad: 'ondemand'
        });
    }
    
    
    //===== Back to top - Now handled by scroll-optimization.js
    // Removed old scroll logic for better performance
    
    
    //===== Optimized back to top with cached selector
    const $backToTop = $('.back-to-top');
    const $htmlBody = $('html, body');
    
    $backToTop.on('click', function(event) {
        event.preventDefault();
        $htmlBody.animate({ scrollTop: 0 }, 1200, 'easeInOutQuart');
    });
    
    
    //===== Optimized WOW initialization
    
    if (typeof WOW !== 'undefined') {
        const wow = new WOW({
            boxClass: 'wow',
            animateClass: 'animated',
            offset: 100,
            mobile: false,
            live: true,
            scrollContainer: null
        });
        wow.init();
    }
    
    
    //===== 
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
});
